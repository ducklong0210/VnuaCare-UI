//
// Bảng hiển thị danh sách Nhật ký chỉnh sửa dữ liệu hệ thống (vc_audit_logs) kèm thanh phân trang
// Trình bày mã log, người chỉnh sửa, hành động (Thêm/Sửa/Xóa), bảng dữ liệu, tóm tắt thay đổi, IP và thời gian
//

import { IconEye } from '../../SupportAgent/Icons.jsx';
import { AUDIT_TARGET_TABLES, ROLE_LABELS } from '../../../utils/index.js';
import { formatDate } from '../../../utils/helpers.js';

// Quy đổi mã hành động sang nhãn tiếng Việt và lớp màu badge
function getActionMeta(actionType) {
  const normalized = (actionType || '').trim().toUpperCase();
  if (normalized === 'CREATE') {
    return { label: 'Thêm mới', className: 'is-create' };
  }
  if (normalized === 'UPDATE') {
    return { label: 'Cập nhật', className: 'is-update' };
  }
  if (normalized === 'DELETE') {
    return { label: 'Xóa', className: 'is-delete' };
  }
  return { label: normalized || 'Khác', className: 'is-other' };
}

// Quy đổi tên bảng SQL sang nhãn tiếng Việt dễ hiểu
function getTableLabel(targetTable) {
  if (!targetTable) return '—';
  const matched = AUDIT_TARGET_TABLES.find((t) => t.value === targetTable.toLowerCase());
  return matched ? matched.label : targetTable;
}

// Tạo tóm tắt nhanh số trường đã thay đổi từ JSON oldData / newData
function buildChangeSummary(log) {
  try {
    const oldObj = log.oldData ? JSON.parse(log.oldData) : null;
    const newObj = log.newData ? JSON.parse(log.newData) : null;

    const action = (log.actionType || '').toUpperCase();
    if (action === 'UPDATE' && newObj && typeof newObj === 'object') {
      const keys = Object.keys(newObj);
      if (keys.length === 0) return 'Không có thay đổi trường dữ liệu';
      const preview = keys.slice(0, 3).join(', ');
      return keys.length > 3
        ? `Thay đổi ${keys.length} trường: ${preview}, ...`
        : `Thay đổi: ${preview}`;
    }

    if (action === 'CREATE' && newObj && typeof newObj === 'object') {
      const keys = Object.keys(newObj);
      return `Tạo mới bản ghi (${keys.length} trường dữ liệu)`;
    }

    if (action === 'DELETE' && oldObj && typeof oldObj === 'object') {
      const keys = Object.keys(oldObj);
      return `Đã xóa bản ghi (lưu vết ${keys.length} trường cũ)`;
    }
  } catch {
    return 'Xem chi tiết thay đổi';
  }
  return '—';
}

export default function AuditLogTable({
  auditLogs = [],
  loading = false,
  error = null,
  pageNumber = 1,
  pageSize = 10,
  totalCount = 0,
  totalPages = 1,
  fromRecord = 0,
  toRecord = 0,
  onPageChange,
  onPageSizeChange,
  onViewDetail,
}) {
  return (
    <>
      <div className="table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Người chỉnh sửa</th>
              <th>Hành động</th>
              <th>Đối tượng dữ liệu</th>
              <th>Tóm tắt thay đổi</th>
              <th>Địa chỉ IP</th>
              <th>Thời gian</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="empty-cell">
                  <div className="empty-wrap">
                    <span className="empty-title">Đang tải nhật ký chỉnh sửa hệ thống...</span>
                  </div>
                </td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan={8} className="empty-cell">
                  <div className="empty-wrap">
                    <span className="empty-title text-danger">Đã xảy ra lỗi</span>
                    <p className="empty-desc">{error}</p>
                  </div>
                </td>
              </tr>
            )}

            {!loading && !error && auditLogs.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-cell">
                  <div className="empty-wrap">
                    <span className="empty-title">Chưa có nhật ký chỉnh sửa nào</span>
                    <p className="empty-desc">
                      Mọi thao tác thêm, sửa, xóa dữ liệu trên hệ thống sẽ tự động được ghi nhận tại đây.
                    </p>
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              !error &&
              auditLogs.length > 0 &&
              auditLogs.map((log) => {
                const actionMeta = getActionMeta(log.actionType);
                const roleLabel = log.userRole ? ROLE_LABELS[log.userRole.toUpperCase()] || log.userRole : '';

                return (
                  <tr key={log.logId}>
                    <td>
                      <span className="code-font">#{log.logId}</span>
                    </td>
                    <td>
                      <div className="audit-actor-cell">
                        <strong>{log.userFullName || log.username || 'Hệ thống'}</strong>
                        <span className="audit-actor-sub">
                          {log.username ? `@${log.username}` : 'Tự động'}
                          {roleLabel ? ` • ${roleLabel}` : ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`audit-action-pill ${actionMeta.className}`}>
                        {actionMeta.label}
                      </span>
                    </td>
                    <td>
                      <div className="audit-target-cell">
                        <span className="audit-table-badge">
                          {getTableLabel(log.targetTable)}
                          {log.targetRecordId ? ` #${log.targetRecordId}` : ''}
                        </span>
                        <span className="audit-table-raw">{log.targetTable || '—'}</span>
                      </div>
                    </td>
                    <td className="audit-summary-cell">
                      <span title={buildChangeSummary(log)}>{buildChangeSummary(log)}</span>
                    </td>
                    <td>
                      <span className="code-font">{log.ipAddress || '—'}</span>
                    </td>
                    <td>{formatDate(log.createdAt, true)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-icon"
                        title="Xem chi tiết dữ liệu trước và sau khi chỉnh sửa"
                        onClick={() => onViewDetail(log)}
                      >
                        <IconEye size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Thanh phân trang */}
      <div className="table-pagination">
        <div className="pagination-text">
          Hiển thị <strong>{fromRecord}</strong> – <strong>{toRecord}</strong> trên tổng số <strong>{totalCount}</strong> bản ghi nhật ký
        </div>

        <div className="audit-pagination-wrapper">
          <div className="audit-page-size-selector">
            <span>Hiển thị:</span>
            <select
              className="form-select audit-page-size-select"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10 / trang</option>
              <option value={20}>20 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
          </div>

          <div className="pagination-buttons">
            <button
              type="button"
              className="btn-page"
              disabled={pageNumber <= 1 || loading}
              onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
            >
              Trước
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1)
              .filter((page) => page === 1 || page === totalPages || Math.abs(page - pageNumber) <= 1)
              .map((page, idx, list) => (
                <span key={page}>
                  {idx > 0 && list[idx - 1] !== page - 1 && <span className="audit-pagination-ellipsis">...</span>}
                  <button
                    type="button"
                    className={`btn-page ${page === pageNumber ? 'active' : ''}`}
                    onClick={() => onPageChange(page)}
                    disabled={loading}
                  >
                    {page}
                  </button>
                </span>
              ))}

            <button
              type="button"
              className="btn-page"
              disabled={pageNumber >= totalPages || loading}
              onClick={() => onPageChange(Math.min(totalPages, pageNumber + 1))}
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
