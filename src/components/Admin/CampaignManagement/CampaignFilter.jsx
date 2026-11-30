//
// Thanh bộ lọc cho màn hình Quản lý Đợt khám sức khỏe
// Hỗ trợ tìm kiếm theo tên/mã/bệnh viện đối tác, lọc theo năm tổ chức, trạng thái và đặt lại bộ lọc
//

import { IconSearch, IconRefreshCw } from '../../SupportAgent/Icons.jsx';
import { CAMPAIGN_STATUSES } from '../../../utils/index.js';

export default function CampaignFilter({
  searchQuery,
  onSearchChange,
  yearFilter,
  onYearChange,
  statusFilter,
  onStatusChange,
  availableYears = [],
  onReset,
}) {
  return (
    <div className="filter-toolbar">
      <div className="search-field">
        <IconSearch size={16} className="search-icon" />
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm kiếm tên đợt khám, mã đợt, bệnh viện đối tác..."
        />
      </div>

      <select
        className="form-select select-year"
        value={yearFilter}
        onChange={(event) => onYearChange(event.target.value)}
        aria-label="Lọc theo năm tổ chức"
      >
        <option value="ALL">Tất cả các năm</option>
        {availableYears.map((yearItem) => (
          <option key={yearItem} value={String(yearItem)}>
            Năm {yearItem}
          </option>
        ))}
      </select>

      <select
        className="form-select"
        value={statusFilter}
        onChange={(event) => onStatusChange(event.target.value)}
        aria-label="Lọc theo trạng thái đợt khám"
      >
        <option value="ALL">Tất cả trạng thái</option>
        {CAMPAIGN_STATUSES.map((statusOption) => (
          <option key={statusOption.value} value={statusOption.value}>
            {statusOption.label}
          </option>
        ))}
      </select>

      <button type="button" className="btn-reset" onClick={onReset}>
        <IconRefreshCw size={13} />
        <span>Đặt lại</span>
      </button>
    </div>
  );
}
