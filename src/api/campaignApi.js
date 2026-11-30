//
// Tầng API quản lý Đợt khám sức khỏe định kỳ (Campaigns)
// Kết nối trực tiếp tới CampaignController trên Backend (/api/v1/campaigns/*)
//

import { campaignRouter } from '../utils/api-router.js';
import { apiRequest, apiGetOptional } from './httpClient.js';
import { METHODS } from '../utils/index.js';

// Lấy danh sách đợt khám sức khỏe (có thể lọc tùy chọn theo năm và trạng thái)
export async function getCampaignSelectApi(params = {}) {
  const queryParts = [];

  if (params.year && Number(params.year) > 0) {
    queryParts.push(`year=${encodeURIComponent(Number(params.year))}`);
  }

  if (params.status && params.status !== 'ALL') {
    queryParts.push(`status=${encodeURIComponent(params.status.trim())}`);
  }

  const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  const data = await apiGetOptional(`${campaignRouter.getSelect}${queryString}`, []);
  return Array.isArray(data) ? data : [];
}

// Lấy thông tin chi tiết 1 đợt khám theo ID
export async function getCampaignByIdApi(campaignId) {
  const result = await apiRequest(campaignRouter.getById(campaignId), {
    method: METHODS.GET,
    defaultError: 'Lỗi khi tải thông tin chi tiết đợt khám',
    checkStatusCode: true,
  });
  return result?.data ?? null;
}

// Tạo mới đợt khám sức khỏe định kỳ
export async function createCampaignApi(payload) {
  const result = await apiRequest(campaignRouter.create, {
    method: METHODS.POST,
    body: payload,
    defaultError: 'Lỗi khi tạo mới đợt khám sức khỏe',
    checkStatusCode: true,
  });
  return result?.data ?? result;
}

// Cập nhật thông tin đợt khám sức khỏe định kỳ
export async function updateCampaignApi(payload) {
  const result = await apiRequest(campaignRouter.update, {
    method: METHODS.PUT,
    body: payload,
    defaultError: 'Lỗi khi cập nhật đợt khám sức khỏe',
    checkStatusCode: true,
  });
  return result?.data ?? result;
}

// Xóa đợt khám sức khỏe (chỉ cho phép khi chưa có hồ sơ khám liên kết)
export async function deleteCampaignApi(campaignId) {
  const result = await apiRequest(campaignRouter.delete(campaignId), {
    method: METHODS.DELETE,
    defaultError: 'Lỗi khi xóa đợt khám sức khỏe',
    checkStatusCode: true,
  });
  return result?.data ?? result;
}
