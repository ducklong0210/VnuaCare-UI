//
// Bảng hiển thị danh sách Đợt khám sức khỏe định kỳ
// Hiển thị mã đợt, tên đợt khám, năm, thời gian tổ chức, bệnh viện đối tác, trạng thái và thao tác Sửa / Xóa
//

import { IconEdit, IconTrash } from '../../SupportAgent/Icons.jsx';
import { formatDate } from '../../../utils/helpers.js';

// Chuyển mã trạng thái đợt khám thành nhãn tiếng Việt và lớp CSS tương ứng
function getCampaignStatusBadge(status) {
  const normalized = (status || '').trim().toUpperCase();
  if (normalized === 'ONGOING' || normalized === 'IN_PROGRESS' || normalized === 'ACTIVE') {
    return { label: 'Đang diễn ra', className: 'is-ongoing' };
  }
  if (normalized === 'COMPLETED') {
    return { label: 'Đã hoàn thành', className: 'is-completed' };
  }
  if (normalized === 'CANCELLED') {
    return { label: 'Đã hủy', className: 'is-cancelled' };
  }
  return { label: 'Lên kế hoạch', className: 'is-planning' };
}

// Định dạng khoảng ngày bắt đầu - ngày kết thúc của đợt khám
function formatDateRange(startDate, endDate) {
  if (!startDate && !endDate) {
    return '—';
  }
  const startLabel = startDate ? formatDate(startDate) : '—';
  const endLabel = endDate ? formatDate(endDate) : '—';
  return `${startLabel} – ${endLabel}`;
}

// Component bảng hiển thị danh sách các đợt khám sức khỏe định kỳ
export default function CampaignTable({ campaigns, loading, onEdit, onDelete }) {
  return (
    <div className="table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th className="campaign-th-code">Mã đợt khám</th>
            <th className="campaign-th-name">Tên đợt khám sức khỏe</th>
            <th className="campaign-th-year">Năm</th>
            <th className="campaign-th-dates">Thời gian tổ chức</th>
            <th className="campaign-th-hospital">Bệnh viện đối tác</th>
            <th className="campaign-th-status">Trạng thái</th>
            <th className="campaign-th-action">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={7} className="empty-cell">
                <div className="empty-wrap">
                  <span className="empty-title">Đang tải danh sách đợt khám...</span>
                </div>
              </td>
            </tr>
          ) : campaigns.length === 0 ? (
            <tr>
              <td colSpan={7} className="empty-cell">
                <div className="empty-wrap">
                  <span className="empty-title">Chưa có đợt khám sức khỏe nào phù hợp</span>
                  <p className="empty-desc">
                    Bấm <strong>Thêm đợt khám mới</strong> ở góc trên để tạo đợt khám định kỳ mới.
                  </p>
                </div>
              </td>
            </tr>
          ) : (
            campaigns.map((campaign) => {
              const statusBadge = getCampaignStatusBadge(campaign.status);
              return (
                <tr key={campaign.campaignId}>
                  <td>
                    <span className="code-font">{campaign.campaignCode || `DK-${campaign.campaignId}`}</span>
                  </td>
                  <td>
                    <div className="cell-staff">
                      <strong>{campaign.campaignName}</strong>
                      <span>ID: #{campaign.campaignId}</span>
                    </div>
                  </td>
                  <td className="campaign-year-cell">{campaign.year || '—'}</td>
                  <td className="campaign-dates-cell">
                    {formatDateRange(campaign.startDate, campaign.endDate)}
                  </td>
                  <td>{campaign.hospitalPartner || '—'}</td>
                  <td>
                    <span className={`campaign-status-pill ${statusBadge.className}`}>
                      {statusBadge.label}
                    </span>
                  </td>
                  <td className="campaign-action-cell">
                    <button
                      type="button"
                      className="btn-icon"
                      title="Chỉnh sửa đợt khám"
                      onClick={() => onEdit(campaign)}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon btn-danger"
                      title="Xóa đợt khám"
                      onClick={() => onDelete(campaign)}
                    >
                      <IconTrash size={15} />
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
