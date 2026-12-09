//
// Tầng dịch vụ (Service) trung gian cho phân hệ Nhật ký chỉnh sửa dữ liệu (Audit Logs)
// Kết nối giữa các component giao diện AuditLogManagement và tầng API auditLogApi.js
//

import { getAuditLogFilterApi, getAuditLogByIdApi } from '../../api/auditLogApi.js';

export const AuditLogService = {
  // Lấy danh sách lịch sử chỉnh sửa dữ liệu theo bộ lọc và phân trang
  getAuditLogs: getAuditLogFilterApi,

  // Xem chi tiết một bản ghi nhật ký chỉnh sửa (kèm JSON dữ liệu trước/sau)
  getAuditLogById: getAuditLogByIdApi,
};
