//
// Tầng API quản trị Bộ nhớ đệm (Cache Service: In-Memory / Redis)
// Dành riêng cho Quản trị viên (SUPER_ADMIN / HEALTH_ADMIN) theo dõi trạng thái và xóa bộ nhớ đệm
//

import { cacheRouter } from '../utils/api-router.js';
import { apiRequest } from './httpClient.js';
import { METHODS } from '../utils/index.js';

// Kiểm tra trạng thái bộ nhớ đệm (In-Memory / Redis, kết nối, độ trễ, số khóa đang lưu)
export async function getCacheStatusApi() {
  const result = await apiRequest(cacheRouter.getStatus, {
    method: METHODS.GET,
    defaultError: 'Không thể tải trạng thái bộ nhớ đệm hệ thống',
    checkStatusCode: true,
  });
  return result?.data ?? null;
}

// Xóa toàn bộ bộ nhớ đệm của hệ thống VnuaCare
export async function cleanAllCacheApi() {
  const result = await apiRequest(cacheRouter.cleanAll, {
    method: METHODS.POST,
    defaultError: 'Lỗi khi xóa toàn bộ bộ nhớ đệm',
    checkStatusCode: true,
  });
  return result?.data ?? null;
}
