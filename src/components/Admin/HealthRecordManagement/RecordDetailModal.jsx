//
// Modal chi tiết điều phối quy trình khám sức khỏe của một cán bộ
// Hiển thị thông tin nhận diện cán bộ ở đầu cửa sổ và chuyển đổi qua lại giữa các tab khám chuyên môn
//

import { useState } from 'react';
import VitalSignsTab from './tabs/VitalSignsTab.jsx';
import InternalMedicineTab from './tabs/InternalMedicineTab.jsx';
import SpecialistExamsTab from './tabs/SpecialistExamsTab.jsx';
import DiagnosticReportsTab from './tabs/DiagnosticReportsTab.jsx';
import LabTestsTab from './tabs/LabTestsTab.jsx';
import { downloadHealthRecordPdfApi } from '../../../api/recordApi.js';
import { IconClose, IconCheck } from '../../SupportAgent/Icons.jsx';
import './RecordDetailModal.css';
import './tabs/RecordTabs.css';

// Danh sách cấu hình 5 Tab khám chuyên môn (thông tin kết luận chung chỉnh trực tiếp ở form hồ sơ bên ngoài)
const RECORD_TABS = [
  { key: 'VITAL_SIGNS', label: '1. Thể Lực & Chỉ Số Sinh Tồn' },
  { key: 'INTERNAL_MEDICINE', label: '2. Khám Nội Khoa' },
  { key: 'SPECIALIST_EXAMS', label: '3. Chuyên Khoa Lẻ (Mắt, TMH, Răng...)' },
  { key: 'DIAGNOSTIC_REPORTS', label: '4. CĐHA & Thăm Dò Chức Năng' },
  { key: 'LAB_TESTS', label: '5. Xét Nghiệm (Máu, Nước tiểu)' },
];

// Hiển thị cửa sổ chi tiết 5 chuyên môn khám sức khỏe của một cán bộ và nút xuất phiếu PDF
export default function RecordDetailModal({
  record,
  onClose,
  doctorsList = [],
  classifications = [],
}) {
  const [activeTab, setActiveTab] = useState(RECORD_TABS[0].key); // Mã tab chuyên môn đang mở
  const [toast, setToast] = useState(''); // Thông báo nhanh góc trên cửa sổ
  const [exportingPdf, setExportingPdf] = useState(false); // Trạng thái đang xuất file PDF từ Backend

  // Hiển thị thông báo nhanh trong cửa sổ chi tiết và tự ẩn sau 3 giây
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Gọi API Backend xuất đầy đủ cả 5 mục khám thành 1 tệp PDF chuẩn A4
  const handleExportPdf = async () => {
    if (!record?.recordId) return;
    setExportingPdf(true);
    try {
      const fileName = await downloadHealthRecordPdfApi(record.recordId);
      showToast(`Đã xuất tệp ${fileName}`);
    } catch (err) {
      showToast(err.message || 'Lỗi khi xuất tệp PDF hồ sơ khám');
    } finally {
      setExportingPdf(false);
    }
  };

  if (!record) return null;

  const initials = record.staffName
    ? record.staffName
        .split(' ')
        .map((n) => n[0])
        .slice(-2)
        .join('')
        .toUpperCase()
    : 'CB';

  // Render nội dung Tab tương ứng theo key đang chọn
  const renderTabContent = () => {
    switch (activeTab) {
      case 'VITAL_SIGNS':
        return <VitalSignsTab recordId={record.recordId} doctorsList={doctorsList} showToast={showToast} />;
      case 'INTERNAL_MEDICINE':
        return (
          <InternalMedicineTab
            recordId={record.recordId}
            doctorsList={doctorsList}
            classifications={classifications}
            showToast={showToast}
          />
        );
      case 'SPECIALIST_EXAMS':
        return (
          <SpecialistExamsTab
            recordId={record.recordId}
            doctorsList={doctorsList}
            classifications={classifications}
            showToast={showToast}
          />
        );
      case 'DIAGNOSTIC_REPORTS':
        return <DiagnosticReportsTab recordId={record.recordId} doctorsList={doctorsList} showToast={showToast} />;
      case 'LAB_TESTS':
        return <LabTestsTab recordId={record.recordId} showToast={showToast} />;
      default:
        return null;
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card record-detail-modal-card">
        {/* Toast thông báo nhanh trong modal */}
        {toast && (
          <div className="admin-toast">
            <IconCheck size={16} />
            <span>{toast}</span>
          </div>
        )}

        {/* Header thông tin cán bộ & mã tiếp nhận SID */}
        <div className="record-detail-header">
          <div className="patient-info-row">
            <div className="patient-avatar-box">{initials}</div>
            <div className="patient-details">
              <div className="patient-title-line">
                <h3>{record.staffName || 'Hồ sơ khám cán bộ'}</h3>
                {record.sidCode && <span className="patient-sid-tag">SID: {record.sidCode}</span>}
              </div>
              <div className="patient-details-meta">
                <span className="meta-item">
                  Mã CB: <strong>{record.employeeCode || '—'}</strong>
                </span>
                <span className="meta-dot">•</span>
                <span className="meta-item">
                  Khoa/Phòng: <strong>{record.departmentName || '—'}</strong>
                </span>
                <span className="meta-dot">•</span>
                <span className="meta-item meta-campaign" title={record.campaignName || ''}>
                  Đợt: {record.campaignName || '—'}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ height: '32px', fontSize: '12px', padding: '0 12px' }}
              onClick={handleExportPdf}
              disabled={exportingPdf}
              title="Xuất đầy đủ 5 phần khám thành tệp PDF chuẩn A4 từ máy chủ"
            >
              {exportingPdf ? 'Đang xuất PDF...' : 'Xuất phiếu PDF'}
            </button>

            <button type="button" className="modal-x" onClick={onClose} title="Đóng cửa sổ">
              <IconClose size={18} />
            </button>
          </div>
        </div>

        {/* Thanh chọn Tab chuyên môn */}
        <div className="record-tabs-bar">
          {RECORD_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`record-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Nội dung Tab đang chọn */}
        <div className="record-detail-body">{renderTabContent()}</div>
      </div>
    </div>
  );
}
