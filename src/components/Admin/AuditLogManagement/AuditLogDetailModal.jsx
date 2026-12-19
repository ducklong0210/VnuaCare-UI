//
// Modal xem chi tiết một bản ghi Nhật ký chỉnh sửa dữ liệu (vc_audit_logs)
// Hiển thị thông tin người chỉnh sửa, bảng/ID tác động, bảng so sánh Giá trị cũ -> Giá trị mới và tùy chọn xem JSON gốc
//

import { useEffect, useState } from 'react';
import { AuditLogService } from '../../../services/admin/AuditLogService.js';
import { AUDIT_TARGET_TABLES, ROLE_LABELS } from '../../../utils/index.js';
import { formatDate } from '../../../utils/helpers.js';
import { IconClose } from '../../SupportAgent/Icons.jsx';

// Ánh xạ tên thuộc tính C# / cột CSDL 16 bảng sang nhãn tiếng Việt dễ đọc trong bảng đối chiếu
const FIELD_LABELS = {
  RecordId: 'ID Hồ sơ khám',
  CampaignId: 'ID Đợt khám',
  StaffId: 'ID Cán bộ',
  DoctorId: 'ID Bác sĩ',
  UserId: 'ID Tài khoản',
  VitalSignId: 'ID Sinh hiệu',
  InternalExamId: 'ID Khám nội khoa',
  SpecialistExamId: 'ID Khám chuyên khoa',
  ReportId: 'ID Phiếu CĐHA',
  OrderId: 'ID Phiếu xét nghiệm',
  ResultId: 'ID Kết quả xét nghiệm',
  IndicatorId: 'ID Chỉ số xét nghiệm',
  SidCode: 'Mã tiếp nhận (SID)',
  ExaminationDate: 'Ngày khám dự kiến',
  ActualCheckupDate: 'Ngày khám thực tế',
  HealthClassification: 'Phân loại sức khỏe',
  GeneralConclusion: 'Kết luận chung',
  Recommendations: 'Lời dặn bác sĩ',
  ConcludedByDoctorId: 'Bác sĩ kết luận (ID)',
  ConcludedAt: 'Thời điểm kết luận',
  Status: 'Trạng thái',
  ReportPdfUrl: 'Đường dẫn PDF báo cáo',
  MedicalHistoryPersonal: 'Tiền sử bản thân',
  MedicalHistoryFamily: 'Tiền sử gia đình',
  FullName: 'Họ và tên',
  Username: 'Tên đăng nhập',
  Email: 'Email',
  Role: 'Vai trò',
  IsActive: 'Trạng thái hoạt động',
  Password: 'Mật khẩu',
  EmployeeCode: 'Mã cán bộ',
  DoctorCode: 'Mã bác sĩ',
  LicenseNumber: 'Số chứng chỉ hành nghề',
  HospitalName: 'Bệnh viện công tác',
  DepartmentId: 'Khoa / Phòng ban (ID)',
  DepartmentCode: 'Mã Khoa / Phòng ban',
  DepartmentName: 'Tên Khoa / Phòng ban',
  SpecialtyId: 'Chuyên khoa (ID)',
  SpecialtyName: 'Tên chuyên khoa',
  SpecialtyType: 'Mã chuyên khoa',
  PhoneNumber: 'Số điện thoại',
  Address: 'Địa chỉ',
  AvatarUrl: 'Ảnh đại diện',
  Gender: 'Giới tính',
  DateOfBirth: 'Ngày sinh',
  AcademicTitle: 'Học hàm / Học vị',
  JobTitle: 'Chức vụ',
  HeightCm: 'Chiều cao (cm)',
  WeightKg: 'Cân nặng (kg)',
  Bmi: 'Chỉ số BMI',
  WaistCm: 'Vòng bụng (cm)',
  SystolicBp: 'Huyết áp tâm thu (mmHg)',
  DiastolicBp: 'Huyết áp tâm trương (mmHg)',
  HeartRateBpm: 'Nhịp tim (lần/phút)',
  RespiratoryRate: 'Nhịp thở (lần/phút)',
  Spo2Percent: 'SpO2 (%)',
  MeasuredBy: 'Người đo sinh hiệu (ID)',
  ExaminingDoctorId: 'Bác sĩ khám (ID)',
  Conclusion: 'Kết luận',
  HealthClass: 'Phân loại chuyên khoa',
  CampaignCode: 'Mã đợt khám',
  CampaignName: 'Tên đợt khám',
  Year: 'Năm tổ chức',
  StartDate: 'Ngày bắt đầu',
  EndDate: 'Ngày kết thúc',
  HospitalPartner: 'Bệnh viện đối tác',
  SampleType: 'Loại mẫu xét nghiệm',
  SampleBarcode: 'Mã vạch mẫu xét nghiệm',
  CollectedAt: 'Thời điểm lấy mẫu',
  ReceivedAt: 'Thời điểm nhận mẫu',
  ResultValue: 'Giá trị xét nghiệm',
  NumericValue: 'Giá trị số',
  Flag: 'Cờ đánh giá',
  Note: 'Ghi chú',
  ModalityType: 'Loại kỹ thuật CĐHA',
  ExamTitle: 'Tên kỹ thuật CĐHA',
  TechniqueDescription: 'Mô tả kỹ thuật',
  FindingsData: 'Chi tiết mô tả CĐHA',
  ImageUrls: 'Tệp hình ảnh CĐHA',
  ReadingDoctorId: 'Bác sĩ đọc kết quả (ID)',
  ApprovingDoctorId: 'Bác sĩ duyệt kết quả (ID)',
  PerformedAt: 'Thời gian thực hiện',
};

function parseJsonSafe(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function formatCellValue(value) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  if (typeof value === 'boolean') {
    return value ? 'Có (true)' : 'Không (false)';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

function getActionMeta(actionType) {
  const normalized = (actionType || '').trim().toUpperCase();
  if (normalized === 'CREATE') return { label: 'Thêm mới', className: 'is-create' };
  if (normalized === 'UPDATE') return { label: 'Cập nhật', className: 'is-update' };
  if (normalized === 'DELETE') return { label: 'Xóa', className: 'is-delete' };
  return { label: normalized || 'Khác', className: 'is-other' };
}

function getTableLabel(targetTable) {
  if (!targetTable) return '—';
  const matched = AUDIT_TARGET_TABLES.find((t) => t.value === targetTable.toLowerCase());
  return matched ? `${matched.label} (${targetTable})` : targetTable;
}

export default function AuditLogDetailModal({ auditLog, onClose }) {
  const [detailData, setDetailData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showRawJson, setShowRawJson] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    const loadDetail = async () => {
      if (!auditLog?.logId) return;
      setLoading(true);
      setError('');
      try {
        const data = await AuditLogService.getAuditLogById(auditLog.logId);
        if (!isCancelled) {
          setDetailData(data);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err.message || 'Không thể tải chi tiết nhật ký chỉnh sửa');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadDetail();
    return () => {
      isCancelled = true;
    };
  }, [auditLog]);

  if (!auditLog) return null;

  const activeLog = detailData || auditLog;
  const actionMeta = getActionMeta(activeLog.actionType);
  const roleLabel = activeLog.userRole ? ROLE_LABELS[activeLog.userRole.toUpperCase()] || activeLog.userRole : '';

  const oldObj = parseJsonSafe(activeLog.oldData);
  const newObj = parseJsonSafe(activeLog.newData);

  // Tập hợp danh sách tất cả các trường xuất hiện trong oldData hoặc newData để đối chiếu từng dòng
  const fieldKeys = Array.from(
    new Set([
      ...(oldObj ? Object.keys(oldObj) : []),
      ...(newObj ? Object.keys(newObj) : []),
    ])
  );

  return (
    <div className="modal-backdrop">
      <div className="modal-card audit-detail-modal-card">
        <div className="modal-head">
          <span className="modal-title-text">
            Chi tiết nhật ký chỉnh sửa (#{activeLog.logId})
          </span>
          <button type="button" className="modal-x" onClick={onClose}>
            <IconClose size={16} />
          </button>
        </div>

        <div className="modal-content audit-detail-body">
          {error && <div className="alert-tag danger">{error}</div>}

          {/* Khối thông tin tổng quan */}
          <div className="audit-meta-grid">
            <div className="audit-meta-item">
              <span className="audit-meta-label">Người thực hiện</span>
              <span className="audit-meta-value">
                {activeLog.userFullName || activeLog.username || 'Hệ thống'}
                {activeLog.username ? ` (@${activeLog.username})` : ''}
                {roleLabel ? ` — ${roleLabel}` : ''}
              </span>
            </div>

            <div className="audit-meta-item">
              <span className="audit-meta-label">Loại thao tác</span>
              <div>
                <span className={`audit-action-pill ${actionMeta.className}`}>
                  {actionMeta.label}
                </span>
              </div>
            </div>

            <div className="audit-meta-item">
              <span className="audit-meta-label">Bảng dữ liệu</span>
              <span className="audit-meta-value">{getTableLabel(activeLog.targetTable)}</span>
            </div>

            <div className="audit-meta-item">
              <span className="audit-meta-label">ID bản ghi tác động</span>
              <span className="audit-meta-value code-font">
                {activeLog.targetRecordId ? `#${activeLog.targetRecordId}` : '—'}
              </span>
            </div>

            <div className="audit-meta-item">
              <span className="audit-meta-label">Địa chỉ IP</span>
              <span className="audit-meta-value code-font">{activeLog.ipAddress || '—'}</span>
            </div>

            <div className="audit-meta-item">
              <span className="audit-meta-label">Thời điểm thực hiện</span>
              <span className="audit-meta-value">{formatDate(activeLog.createdAt, true)}</span>
            </div>
          </div>

          {/* Bảng đối chiếu dữ liệu Trước -> Sau */}
          <div className="audit-diff-wrap">
            <div className="audit-diff-header">
              <span>Chi tiết dữ liệu thay đổi ({fieldKeys.length} trường)</span>
              <button
                type="button"
                className="audit-raw-toggle"
                onClick={() => setShowRawJson((prev) => !prev)}
              >
                {showRawJson ? 'Xem dạng bảng so sánh' : 'Xem dữ liệu JSON gốc'}
              </button>
            </div>

            {loading ? (
              <div className="empty-cell">
                <span className="empty-desc">Đang tải chi tiết thay đổi...</span>
              </div>
            ) : showRawJson ? (
              <div className="audit-raw-grid">
                <div className="audit-raw-box">
                  <div className="audit-raw-title">Dữ liệu cũ (old_data)</div>
                  <pre className="audit-json-pre">
                    {oldObj ? JSON.stringify(oldObj, null, 2) : activeLog.oldData || 'null'}
                  </pre>
                </div>
                <div className="audit-raw-box">
                  <div className="audit-raw-title">Dữ liệu mới (new_data)</div>
                  <pre className="audit-json-pre">
                    {newObj ? JSON.stringify(newObj, null, 2) : activeLog.newData || 'null'}
                  </pre>
                </div>
              </div>
            ) : fieldKeys.length === 0 ? (
              <div className="empty-cell">
                <span className="empty-desc">Không có dữ liệu chi tiết lưu trong bản ghi này.</span>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="admin-table audit-diff-table">
                  <thead>
                    <tr>
                      <th style={{ width: '26%' }}>Trường thông tin</th>
                      <th style={{ width: '37%' }}>Giá trị trước khi sửa</th>
                      <th style={{ width: '37%' }}>Giá trị sau khi sửa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fieldKeys.map((key) => {
                      const hasOld = oldObj && Object.prototype.hasOwnProperty.call(oldObj, key);
                      const hasNew = newObj && Object.prototype.hasOwnProperty.call(newObj, key);
                      const oldVal = hasOld ? formatCellValue(oldObj[key]) : '—';
                      const newVal = hasNew ? formatCellValue(newObj[key]) : '—';

                      return (
                        <tr key={key}>
                          <td>
                            <div className="audit-field-name">{FIELD_LABELS[key] || key}</div>
                            {FIELD_LABELS[key] && <div className="audit-field-key">{key}</div>}
                          </td>
                          <td className={hasOld ? 'audit-val-old' : 'audit-val-empty'}>
                            {oldVal}
                          </td>
                          <td className={hasNew ? 'audit-val-new' : 'audit-val-empty'}>
                            {newVal}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
