//
// Modal Thêm mới, Cập nhật và Xác nhận Xóa Đợt khám sức khỏe định kỳ
// Tự động nạp chi tiết đầy đủ từ API khi ở chế độ Sửa và kiểm tra hợp lệ ngày bắt đầu / ngày kết thúc
//

import { useEffect, useState } from 'react';
import { IconClose } from '../../SupportAgent/Icons.jsx';
import { CampaignService } from '../../../services/admin/CampaignService.js';
import { CAMPAIGN_STATUSES, ModelMode } from '../../../utils/index.js';
import { toDateInputValue } from '../../../utils/helpers.js';

// Trả về chuỗi ngày hôm nay theo định dạng YYYY-MM-DD cho ô nhập date
function getTodayDateInput() {
  return toDateInputValue(new Date().toISOString());
}

// Trả về chuỗi ngày sau hiện tại một số ngày nhất định theo định dạng YYYY-MM-DD
function getDateInputAfterDays(days) {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return toDateInputValue(target.toISOString());
}

// Khởi tạo dữ liệu biểu mẫu mặc định cho chế độ Thêm mới hoặc Sửa đợt khám
function createDefaultForm(campaign) {
  const currentYear = new Date().getFullYear();
  if (!campaign) {
    return {
      campaignId: 0,
      campaignName: '',
      campaignCode: '',
      year: String(currentYear),
      startDate: getTodayDateInput(),
      endDate: getDateInputAfterDays(7),
      hospitalPartner: 'Bệnh viện Đa khoa MEDLATEC',
      status: 'PLANNING',
    };
  }

  return {
    campaignId: campaign.campaignId || 0,
    campaignName: campaign.campaignName || '',
    campaignCode: campaign.campaignCode || '',
    year: String(campaign.year || currentYear),
    startDate: toDateInputValue(campaign.startDate) || getTodayDateInput(),
    endDate: toDateInputValue(campaign.endDate) || getDateInputAfterDays(7),
    hospitalPartner: campaign.hospitalPartner || 'Bệnh viện Đa khoa MEDLATEC',
    status: (campaign.status || 'PLANNING').toUpperCase(),
  };
}

// Modal Thêm mới, Cập nhật và Xác nhận xóa một đợt khám sức khỏe định kỳ
export default function CampaignDetail({ mode, selectedCampaign, onClose, onSaved }) {
  const isEditMode = mode === ModelMode.EDIT;
  const isDeleteMode = mode === ModelMode.DELETE;

  const [formData, setFormData] = useState(() => createDefaultForm(isEditMode ? selectedCampaign : null));
  const [loadingDetail, setLoadingDetail] = useState(isEditMode && Boolean(selectedCampaign?.campaignId));
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Khi mở chế độ Sửa, gọi GET /api/v1/campaigns/{id} để lấy đủ ngày bắt đầu, ngày kết thúc và bệnh viện đối tác
  useEffect(() => {
    if (!isEditMode || !selectedCampaign?.campaignId) {
      return;
    }

    let isCancelled = false;
    // Gọi CampaignService tải đầy đủ chi tiết đợt khám để điền vào form Sửa
    const loadCampaignDetail = async () => {
      setLoadingDetail(true);
      setErrorMessage('');
      try {
        const detail = await CampaignService.getCampaignById(selectedCampaign.campaignId);
        if (!isCancelled && detail) {
          setFormData(createDefaultForm(detail));
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Không thể tải thông tin chi tiết đợt khám.');
        }
      } finally {
        if (!isCancelled) {
          setLoadingDetail(false);
        }
      }
    };

    loadCampaignDetail();
    return () => {
      isCancelled = true;
    };
  }, [isEditMode, selectedCampaign?.campaignId]);

  // Cập nhật giá trị từng trường trong biểu mẫu và tự đồng bộ năm khi đổi ngày bắt đầu
  const handleFieldChange = (fieldName, value) => {
    setFormData((currentForm) => {
      const updatedForm = { ...currentForm, [fieldName]: value };

      // Khi thêm mới và đổi ngày bắt đầu, tự đồng bộ Năm tổ chức nếu hợp lệ
      if (!isEditMode && fieldName === 'startDate' && value) {
        const parsedYear = Number(value.slice(0, 4));
        if (parsedYear >= 2000 && parsedYear <= 2100) {
          updatedForm.year = String(parsedYear);
        }
      }

      return updatedForm;
    });
  };

  // Kiểm tra hợp lệ dữ liệu biểu mẫu và gửi yêu cầu Thêm mới / Cập nhật đợt khám
  const handleSubmitForm = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    const trimmedName = formData.campaignName.trim();
    const trimmedCode = formData.campaignCode.trim().toUpperCase();
    const numericYear = Number(formData.year);

    if (!trimmedName) {
      setErrorMessage('Tên đợt khám không được để trống.');
      return;
    }
    if (!trimmedCode) {
      setErrorMessage('Mã đợt khám không được để trống.');
      return;
    }
    if (!numericYear || numericYear < 2000 || numericYear > 2100) {
      setErrorMessage('Năm tổ chức phải nằm trong khoảng 2000 - 2100.');
      return;
    }
    if (!formData.startDate || !formData.endDate) {
      setErrorMessage('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc.');
      return;
    }
    if (formData.startDate > formData.endDate) {
      setErrorMessage('Ngày bắt đầu đợt khám không được lớn hơn ngày kết thúc.');
      return;
    }

    const payload = {
      campaignId: isEditMode ? Number(formData.campaignId) : 0,
      campaignName: trimmedName,
      campaignCode: trimmedCode,
      year: numericYear,
      startDate: `${formData.startDate}T00:00:00`,
      endDate: `${formData.endDate}T00:00:00`,
      hospitalPartner: formData.hospitalPartner.trim() || 'Bệnh viện Đa khoa MEDLATEC',
      status: formData.status || 'PLANNING',
    };

    setSubmitting(true);
    try {
      if (isEditMode) {
        await CampaignService.updateCampaign(payload);
        onSaved('Cập nhật đợt khám sức khỏe thành công!');
      } else {
        await CampaignService.createCampaign(payload);
        onSaved('Thêm mới đợt khám sức khỏe thành công!');
      }
    } catch (error) {
      setErrorMessage(error.message || 'Không thể lưu thông tin đợt khám.');
    } finally {
      setSubmitting(false);
    }
  };

  // Gửi yêu cầu xóa đợt khám đang chọn sau khi người dùng xác nhận
  const handleConfirmDelete = async () => {
    if (!selectedCampaign?.campaignId) {
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      await CampaignService.deleteCampaign(selectedCampaign.campaignId);
      onSaved(`Đã xóa đợt khám "${selectedCampaign.campaignName}" thành công!`);
    } catch (error) {
      setErrorMessage(error.message || 'Không thể xóa đợt khám sức khỏe.');
    } finally {
      setSubmitting(false);
    }
  };

  // Giao diện Modal Xác nhận Xóa
  if (isDeleteMode) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div
          className="modal-card campaign-delete-modal-card"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="modal-head">
            <span className="modal-title-text campaign-delete-title">Xác nhận xóa đợt khám</span>
            <button type="button" className="modal-x" onClick={onClose} aria-label="Đóng">
              <IconClose size={18} />
            </button>
          </div>

          <div className="modal-content">
            {errorMessage && (
              <div className="alert-tag danger campaign-modal-alert">{errorMessage}</div>
            )}
            <p className="campaign-delete-text">
              Bạn có chắc chắn muốn xóa đợt khám{' '}
              <strong>{selectedCampaign?.campaignName}</strong> (mã{' '}
              <span className="code-font">{selectedCampaign?.campaignCode}</span>)?
            </p>
            <p className="campaign-delete-warn">
              Lưu ý: Chỉ xóa được đợt khám khi chưa có hồ sơ khám sức khỏe nào liên kết. Nếu đợt khám đã có dữ liệu khám, vui lòng chuyển trạng thái sang &ldquo;Đã hoàn thành&rdquo;.
            </p>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
              Hủy
            </button>
            <button
              type="button"
              className="btn campaign-delete-confirm-btn"
              onClick={handleConfirmDelete}
              disabled={submitting}
            >
              {submitting ? 'Đang xóa...' : 'Xác nhận xóa'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Giao diện Modal Thêm mới / Chỉnh sửa Đợt khám
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card campaign-modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <span className="modal-title-text">
            {isEditMode ? 'Chỉnh sửa Đợt khám sức khỏe' : 'Thêm Đợt khám sức khỏe mới'}
          </span>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Đóng">
            <IconClose size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmitForm}>
          <div className="modal-content">
            {errorMessage && (
              <div className="alert-tag danger campaign-modal-alert">{errorMessage}</div>
            )}

            {loadingDetail ? (
              <div className="empty-wrap" style={{ padding: '24px 0' }}>
                <span className="empty-title">Đang tải thông tin đợt khám...</span>
              </div>
            ) : (
              <>
                <div className="form-item">
                  <label className="field-label" htmlFor="campaign-name">
                    Tên đợt khám sức khỏe *
                  </label>
                  <input
                    id="campaign-name"
                    type="text"
                    className="text-input"
                    value={formData.campaignName}
                    onChange={(event) => handleFieldChange('campaignName', event.target.value)}
                    placeholder="VD: Khám sức khỏe định kỳ cán bộ VNUA năm 2026"
                    required
                  />
                </div>

                <div className="campaign-form-grid">
                  <div className="form-item">
                    <label className="field-label" htmlFor="campaign-code">
                      Mã đợt khám *
                    </label>
                    <input
                      id="campaign-code"
                      type="text"
                      className="text-input"
                      value={formData.campaignCode}
                      onChange={(event) => handleFieldChange('campaignCode', event.target.value)}
                      placeholder="VD: KSK-2026-D1"
                      required
                    />
                    <span className="campaign-field-hint">Tự động chuẩn hóa chữ in hoa khi lưu.</span>
                  </div>

                  <div className="form-item">
                    <label className="field-label" htmlFor="campaign-year">
                      Năm tổ chức *
                    </label>
                    <input
                      id="campaign-year"
                      type="number"
                      min="2000"
                      max="2100"
                      className="text-input"
                      value={formData.year}
                      onChange={(event) => handleFieldChange('year', event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="campaign-form-grid">
                  <div className="form-item">
                    <label className="field-label" htmlFor="campaign-start-date">
                      Ngày bắt đầu *
                    </label>
                    <input
                      id="campaign-start-date"
                      type="date"
                      className="text-input"
                      value={formData.startDate}
                      onChange={(event) => handleFieldChange('startDate', event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-item">
                    <label className="field-label" htmlFor="campaign-end-date">
                      Ngày kết thúc *
                    </label>
                    <input
                      id="campaign-end-date"
                      type="date"
                      className="text-input"
                      value={formData.endDate}
                      onChange={(event) => handleFieldChange('endDate', event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="campaign-form-grid">
                  <div className="form-item">
                    <label className="field-label" htmlFor="campaign-hospital">
                      Bệnh viện / Đơn vị phối hợp
                    </label>
                    <input
                      id="campaign-hospital"
                      type="text"
                      className="text-input"
                      value={formData.hospitalPartner}
                      onChange={(event) => handleFieldChange('hospitalPartner', event.target.value)}
                      placeholder="Bệnh viện Đa khoa MEDLATEC"
                    />
                  </div>

                  <div className="form-item">
                    <label className="field-label" htmlFor="campaign-status">
                      Trạng thái đợt khám
                    </label>
                    <select
                      id="campaign-status"
                      className="form-select"
                      value={formData.status}
                      onChange={(event) => handleFieldChange('status', event.target.value)}
                    >
                      {CAMPAIGN_STATUSES.map((statusOption) => (
                        <option key={statusOption.value} value={statusOption.value}>
                          {statusOption.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting || loadingDetail}>
              {submitting ? 'Đang lưu...' : isEditMode ? 'Lưu thay đổi' : 'Tạo đợt khám'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
