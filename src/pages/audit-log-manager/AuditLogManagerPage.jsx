//
// Trang Tra cứu Nhật ký chỉnh sửa dữ liệu hệ thống (vc_audit_logs)
// Bọc khung giao diện MainLayout và hiển thị container điều phối SearchAuditLogList
//

import MainLayout from '../../core/layouts/MainLayout.jsx';
import SearchAuditLogList from '../../components/Admin/AuditLogManagement/SearchAuditLogList.jsx';
import '../../components/Admin/AuditLogManagement/AuditLogManagement.css';

export default function AuditLogManagerPage() {
  return (
    <MainLayout activeTab="audit-logs">
      <SearchAuditLogList />
    </MainLayout>
  );
}
