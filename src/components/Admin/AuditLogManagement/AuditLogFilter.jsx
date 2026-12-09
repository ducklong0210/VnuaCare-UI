//
// Thanh tìm kiếm và bộ lọc danh sách Nhật ký chỉnh sửa dữ liệu (vc_audit_logs)
// Hỗ trợ tìm theo người thực hiện / mã bản ghi / nội dung, lọc hành động, bảng dữ liệu và khoảng thời gian
//

import { IconSearch, IconRefreshCw } from '../../SupportAgent/Icons.jsx';
import { AUDIT_ACTION_TYPES, AUDIT_TARGET_TABLES } from '../../../utils/index.js';

export default function AuditLogFilter({
  search,
  onSearchChange,
  actionType,
  onActionTypeChange,
  targetTable,
  onTargetTableChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onResetFilter,
}) {
  return (
    <div className="filter-toolbar">
      {/* Ô tìm kiếm tự do theo tên người sửa, bảng, IP, mã bản ghi hoặc giá trị thay đổi */}
      <div className="search-field">
        <IconSearch size={15} className="search-icon" />
        <input
          type="text"
          placeholder="Tìm người sửa, mã bản ghi, IP, nội dung..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      {/* Lọc theo loại hành động */}
      <select className="form-select" value={actionType} onChange={(e) => onActionTypeChange(e.target.value)}>
        <option value="ALL">Tất cả hành động</option>
        {AUDIT_ACTION_TYPES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      {/* Lọc theo bảng dữ liệu bị tác động */}
      <select className="form-select" value={targetTable} onChange={(e) => onTargetTableChange(e.target.value)}>
        <option value="ALL">Tất cả bảng dữ liệu</option>
        {AUDIT_TARGET_TABLES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      {/* Lọc từ ngày */}
      <div className="audit-date-group">
        <span className="audit-date-label">Từ:</span>
        <input
          type="date"
          className="audit-date-input"
          value={fromDate}
          onChange={(e) => onFromDateChange(e.target.value)}
        />
      </div>

      {/* Lọc đến ngày */}
      <div className="audit-date-group">
        <span className="audit-date-label">Đến:</span>
        <input
          type="date"
          className="audit-date-input"
          value={toDate}
          onChange={(e) => onToDateChange(e.target.value)}
        />
      </div>

      {/* Nút đặt lại bộ lọc */}
      <button type="button" className="btn-reset" onClick={onResetFilter} title="Đặt lại toàn bộ bộ lọc">
        <IconRefreshCw size={14} />
        <span>Đặt lại</span>
      </button>
    </div>
  );
}
