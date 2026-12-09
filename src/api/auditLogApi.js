//
// Tầng API riêng cho phân hệ Nhật ký chỉnh sửa dữ liệu hệ thống (Audit Logs - vc_audit_logs)
// Kết nối trực tiếp tới AuditLogController (/api/v1/auditlogs)
//

import { auditLogRouter } from '../utils/api-router.js';
import { apiRequest } from './httpClient.js';
import { METHODS } from '../utils/index.js';

// Lọc và phân trang danh sách nhật ký chỉnh sửa dữ liệu (POST /api/v1/auditlogs/filter)
export async function getAuditLogFilterApi(filters = {}) {
  const textSearch = filters.textSearch || '';
  const actionType = filters.actionType || '';
  const targetTable = filters.targetTable || '';
  const userId = filters.userId || null;
  const targetRecordId = filters.targetRecordId || null;
  const fromDate = filters.fromDate || '';
  const toDate = filters.toDate || '';
  const pageNumber = filters.pageNumber || 1;
  const pageSize = filters.pageSize || 10;

  const bodyData = {
    textSearch: textSearch.trim(),
    pageNumber: pageNumber,
    pageSize: pageSize,
  };

  if (actionType && actionType !== 'ALL') {
    bodyData.actionType = actionType;
  }
  if (targetTable && targetTable !== 'ALL') {
    bodyData.targetTable = targetTable;
  }
  if (userId && Number(userId) > 0) {
    bodyData.userId = Number(userId);
  }
  if (targetRecordId && Number(targetRecordId) > 0) {
    bodyData.targetRecordId = Number(targetRecordId);
  }
  if (fromDate) {
    bodyData.fromDate = `${fromDate}T00:00:00`;
  }
  if (toDate) {
    bodyData.toDate = `${toDate}T23:59:59`;
  }

  const result = await apiRequest(auditLogRouter.getFilter, {
    method: METHODS.POST,
    body: bodyData,
    defaultError: 'Lỗi khi tải danh sách nhật ký chỉnh sửa',
  });

  return {
    items: result?.data?.data || [],
    totalCount: result?.data?.totalCount || 0,
    pageNumber: result?.data?.pageNumber || pageNumber,
    pageSize: result?.data?.pageSize || pageSize,
  };
}

// Xem chi tiết một bản ghi nhật ký chỉnh sửa theo ID (GET /api/v1/auditlogs/{id})
export async function getAuditLogByIdApi(logId) {
  const result = await apiRequest(auditLogRouter.getById(logId), {
    method: METHODS.GET,
    defaultError: 'Lỗi khi tải chi tiết nhật ký chỉnh sửa',
  });

  return result?.data || null;
}
