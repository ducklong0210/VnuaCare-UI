//
// Màn hình chính Quản lý Đợt khám sức khỏe định kỳ (SearchCampaignList)
// Điều phối thanh lọc, bảng danh sách, phân trang và modal Thêm / Sửa / Xóa đợt khám
//

import { useEffect, useState } from 'react';
import { IconCheck, IconPlus } from '../../SupportAgent/Icons.jsx';
import { CampaignService } from '../../../services/admin/CampaignService.js';
import { ModelMode } from '../../../utils/index.js';
import CampaignFilter from './CampaignFilter.jsx';
import CampaignTable from './CampaignTable.jsx';
import CampaignDetail from './CampaignDetail.jsx';
import './CampaignManagement.css';

// Component màn hình chính quản lý danh sách, lọc và thao tác Đợt khám sức khỏe
export default function SearchCampaignList() {
  const [campaigns, setCampaigns] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [availableYears, setAvailableYears] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [modalMode, setModalMode] = useState(null);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Hiển thị thông báo ngắn góc màn hình và tự ẩn sau 3 giây
  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Tải danh mục các năm có đợt khám cho ô lọc Năm
  useEffect(() => {
    let isCancelled = false;
    // Tải danh sách toàn bộ đợt khám để trích xuất các năm duy nhất cho bộ lọc
    const loadYears = async () => {
      try {
        const allList = await CampaignService.getAllCampaigns();
        if (isCancelled) return;
        const years = [...new Set(allList.map((item) => item.year).filter(Boolean))].sort((a, b) => b - a);
        setAvailableYears(years);
      } catch {
        if (!isCancelled) {
          setAvailableYears([]);
        }
      }
    };

    loadYears();
    return () => {
      isCancelled = true;
    };
  }, [refreshKey]);

  // Tải danh sách đợt khám theo điều kiện lọc và phân trang
  useEffect(() => {
    let isCancelled = false;
    // Tải danh sách đợt khám theo từ khóa, năm, trạng thái và phân trang
    const loadCampaigns = async () => {
      setLoading(true);
      try {
        const result = await CampaignService.getCampaignList({
          textSearch: searchQuery,
          year: yearFilter,
          status: statusFilter,
          pageNumber: pageNumber,
          pageSize: pageSize,
        });
        if (!isCancelled) {
          setCampaigns(result.items);
          setTotalCount(result.totalCount);
        }
      } catch {
        if (!isCancelled) {
          setCampaigns([]);
          setTotalCount(0);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadCampaigns();
    return () => {
      isCancelled = true;
    };
  }, [searchQuery, yearFilter, statusFilter, pageNumber, pageSize, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // Mở hộp thoại Thêm mới đợt khám sức khỏe
  const handleOpenCreate = () => {
    setSelectedCampaign(null);
    setModalMode(ModelMode.CREATE);
  };

  // Mở hộp thoại Cập nhật thông tin đợt khám đang chọn
  const handleOpenEdit = (campaign) => {
    setSelectedCampaign(campaign);
    setModalMode(ModelMode.EDIT);
  };

  // Mở hộp thoại xác nhận Xóa đợt khám đang chọn
  const handleOpenDelete = (campaign) => {
    setSelectedCampaign(campaign);
    setModalMode(ModelMode.DELETE);
  };

  // Đóng modal và đặt lại trạng thái đợt khám đang chọn
  const handleCloseModal = () => {
    setModalMode(null);
    setSelectedCampaign(null);
  };

  // Đóng modal, làm mới danh sách và hiện thông báo sau khi lưu/xóa thành công
  const handleSaved = (successMessage) => {
    handleCloseModal();
    setRefreshKey((currentKey) => currentKey + 1);
    showToast(successMessage);
  };

  // Đặt lại toàn bộ bộ lọc tìm kiếm đợt khám về mặc định
  const handleResetFilter = () => {
    setSearchQuery('');
    setYearFilter('ALL');
    setStatusFilter('ALL');
    setPageNumber(1);
  };

  return (
    <div className="admin-page-container">
      {toastMessage && (
        <div className="admin-toast" role="status">
          <IconCheck size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Tiêu đề trang và nút thêm mới */}
      <div className="page-header-row">
        <div>
          <h2 className="main-title">Quản lý Đợt khám sức khỏe</h2>
          <span className="main-desc">
            Tạo mới và theo dõi kế hoạch các đợt khám sức khỏe định kỳ hằng năm cho cán bộ VNUA
          </span>
        </div>

        <div className="header-btn-group">
          <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
            <IconPlus size={16} />
            <span>Thêm đợt khám mới</span>
          </button>
        </div>
      </div>

      {/* Khối lọc, bảng danh sách và phân trang */}
      <div className="panel-card">
        <CampaignFilter
          searchQuery={searchQuery}
          onSearchChange={(value) => {
            setSearchQuery(value);
            setPageNumber(1);
          }}
          yearFilter={yearFilter}
          onYearChange={(value) => {
            setYearFilter(value);
            setPageNumber(1);
          }}
          statusFilter={statusFilter}
          onStatusChange={(value) => {
            setStatusFilter(value);
            setPageNumber(1);
          }}
          availableYears={availableYears}
          onReset={handleResetFilter}
        />

        <CampaignTable
          campaigns={campaigns}
          loading={loading}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
        />

        {/* Thanh phân trang */}
        <div className="table-pagination">
          <span className="pagination-text">
            Hiển thị <strong>{campaigns.length}</strong> trên tổng số <strong>{totalCount}</strong> đợt khám
          </span>

          <div className="campaign-pagination-wrapper">
            <div className="campaign-page-size-selector">
              <span>Hiển thị:</span>
              <select
                className="form-select campaign-page-size-select"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPageNumber(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            <div className="pagination-buttons">
              <button
                type="button"
                className="btn-page"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((currentPage) => Math.max(1, currentPage - 1))}
              >
                Trước
              </button>
              <span className="btn-page active" aria-current="page">
                {pageNumber} / {totalPages}
              </span>
              <button
                type="button"
                className="btn-page"
                disabled={pageNumber >= totalPages}
                onClick={() => setPageNumber((currentPage) => Math.min(totalPages, currentPage + 1))}
              >
                Sau
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Thêm / Chỉnh sửa / Xóa Đợt khám */}
      {modalMode && (
        <CampaignDetail
          key={`${modalMode}-${selectedCampaign?.campaignId || 'new'}`}
          mode={modalMode}
          selectedCampaign={selectedCampaign}
          onClose={handleCloseModal}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
