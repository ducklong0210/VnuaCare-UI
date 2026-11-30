//
// Tầng dịch vụ (Service) quản lý Đợt khám sức khỏe định kỳ cho màn hình Quản trị
// Đóng gói gọi API, lọc tìm kiếm theo từ khóa và phân trang danh sách đợt khám
//

import {
  getCampaignSelectApi,
  getCampaignByIdApi,
  createCampaignApi,
  updateCampaignApi,
  deleteCampaignApi,
} from '../../api/campaignApi.js';

export const CampaignService = {
  // Lấy toàn bộ danh sách đợt khám để trích xuất danh mục năm
  async getAllCampaigns() {
    return await getCampaignSelectApi();
  },

  // Lọc và phân trang danh sách đợt khám theo từ khóa, năm và trạng thái
  async getCampaignList(filterParams = {}) {
    const textSearch = (filterParams.textSearch || '').trim().toLowerCase();
    const year = filterParams.year && filterParams.year !== 'ALL' ? Number(filterParams.year) : null;
    const status = filterParams.status && filterParams.status !== 'ALL' ? filterParams.status : null;
    const pageNumber = Number(filterParams.pageNumber) || 1;
    const pageSize = Number(filterParams.pageSize) || 10;

    const rawList = await getCampaignSelectApi({ year: year, status: status });

    const filteredList = textSearch
      ? rawList.filter((item) => {
          const name = (item.campaignName || '').toLowerCase();
          const code = (item.campaignCode || '').toLowerCase();
          const hospital = (item.hospitalPartner || '').toLowerCase();
          return name.includes(textSearch) || code.includes(textSearch) || hospital.includes(textSearch);
        })
      : rawList;

    const totalCount = filteredList.length;
    const startIndex = (pageNumber - 1) * pageSize;
    const pagedItems = filteredList.slice(startIndex, startIndex + pageSize);

    return {
      items: pagedItems,
      totalCount: totalCount,
      pageNumber: pageNumber,
      pageSize: pageSize,
    };
  },

  getCampaignById: getCampaignByIdApi,
  createCampaign: createCampaignApi,
  updateCampaign: updateCampaignApi,
  deleteCampaign: deleteCampaignApi,
};

export default CampaignService;
