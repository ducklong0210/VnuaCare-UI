//
// Container điều phối chính của màn hình Nhật ký chỉnh sửa dữ liệu (chỉ SUPER_ADMIN và HEALTH_ADMIN)
// Gọi AuditLogService tải danh sách nhật ký từ vc_audit_logs, quản lý bộ lọc/phân trang và modal so sánh thay đổi
//

import { useEffect, useState } from 'react';
import { AuditLogService } from '../../../services/admin/AuditLogService.js';
import { IconRefreshCw } from '../../SupportAgent/Icons.jsx';
import AuditLogFilter from './AuditLogFilter.jsx';
import AuditLogTable from './AuditLogTable.jsx';
import AuditLogDetailModal from './AuditLogDetailModal.jsx';

export default function SearchAuditLogList() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Bộ lọc tìm kiếm và phân trang
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [actionType, setActionType] = useState('ALL');
  const [targetTable, setTargetTable] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal xem chi tiết thay đổi trước/sau của 1 bản ghi nhật ký
  const [selectedAuditLog, setSelectedAuditLog] = useState(null);

  // Trễ 300ms khi gõ từ khóa tìm kiếm
  useEffect(() => {
    const trimmed = search.trim();
    const timer = setTimeout(() => setDebouncedSearch(trimmed), trimmed ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search]);

  // Nạp danh sách nhật ký chỉnh sửa mỗi khi bộ lọc, phân trang hoặc refreshKey thay đổi
  useEffect(() => {
    let isCancelled = false;

    const loadAuditLogs = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await AuditLogService.getAuditLogs({
          textSearch: debouncedSearch,
          actionType: actionType,
          targetTable: targetTable,
          fromDate: fromDate,
          toDate: toDate,
          pageNumber: pageNumber,
          pageSize: pageSize,
        });

        if (!isCancelled) {
          setAuditLogs(data.items || []);
          setTotalCount(data.totalCount || 0);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err.message || 'Không thể tải danh sách nhật ký chỉnh sửa');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadAuditLogs();
    return () => {
      isCancelled = true;
    };
  }, [debouncedSearch, actionType, targetTable, fromDate, toDate, pageNumber, pageSize, refreshKey]);

  const handleResetFilter = () => {
    setSearch('');
    setActionType('ALL');
    setTargetTable('ALL');
    setFromDate('');
    setToDate('');
    setPageNumber(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const fromRecord = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const toRecord = Math.min(totalCount, pageNumber * pageSize);

  return (
    <div className="admin-page-container">
      {/* Tiêu đề trang và nút làm mới */}
      <div className="page-header-row">
        <div>
          <h2 className="main-title">Nhật ký chỉnh sửa dữ liệu</h2>
          <span className="main-desc">
            Theo dõi tự động lịch sử thêm, sửa, xóa dữ liệu theo tài khoản người thực hiện trên bảng vc_audit_logs ({totalCount} bản ghi)
          </span>
        </div>

        <div className="header-btn-group">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setRefreshKey((currentKey) => currentKey + 1)}
            disabled={loading}
          >
            <IconRefreshCw size={15} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Khối Bộ lọc và Bảng danh sách */}
      <div className="panel-card">
        <AuditLogFilter
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPageNumber(1);
          }}
          actionType={actionType}
          onActionTypeChange={(value) => {
            setActionType(value);
            setPageNumber(1);
          }}
          targetTable={targetTable}
          onTargetTableChange={(value) => {
            setTargetTable(value);
            setPageNumber(1);
          }}
          fromDate={fromDate}
          onFromDateChange={(value) => {
            setFromDate(value);
            setPageNumber(1);
          }}
          toDate={toDate}
          onToDateChange={(value) => {
            setToDate(value);
            setPageNumber(1);
          }}
          onResetFilter={handleResetFilter}
        />

        <AuditLogTable
          auditLogs={auditLogs}
          loading={loading}
          error={error}
          pageNumber={pageNumber}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          fromRecord={fromRecord}
          toRecord={toRecord}
          onPageChange={setPageNumber}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPageNumber(1);
          }}
          onViewDetail={setSelectedAuditLog}
        />
      </div>

      {/* Modal xem chi tiết dữ liệu trước/sau thay đổi */}
      {selectedAuditLog && (
        <AuditLogDetailModal
          key={selectedAuditLog.logId}
          auditLog={selectedAuditLog}
          onClose={() => setSelectedAuditLog(null)}
        />
      )}
    </div>
  );
}
