//
// Trang Quản lý Đợt khám sức khỏe định kỳ (dành cho SUPER_ADMIN và HEALTH_ADMIN)
// Nhúng màn hình SearchCampaignList vào khung bố cục chuẩn MainLayout
//

import MainLayout from '../../core/layouts/MainLayout.jsx';
import SearchCampaignList from '../../components/Admin/CampaignManagement/SearchCampaignList.jsx';

export default function CampaignManagerPage() {
  return (
    <MainLayout activeTab="campaigns">
      <SearchCampaignList />
    </MainLayout>
  );
}
