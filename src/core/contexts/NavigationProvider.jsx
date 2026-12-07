//
// Provider quản lý màn hình đang mở (activeTab) trong toàn ứng dụng
// Đồng bộ tab hiện tại với History API (/pathname) và cung cấp hàm navigate() chuyển trang mượt không cần reload
//

import { useState, useEffect } from 'react';
import { NavigationContext } from './navigationContext.js';
import { ROLES } from '../../utils/index.js';

// Xác định màn hình mặc định khi mới mở trang dựa trên trạng thái đăng nhập và vai trò hiện tại
function getDefaultTab() {
  const token = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
  if (!token) return 'home';
  try {
    const savedUser = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null');
    if ((savedUser?.role || '').toUpperCase() === ROLES.STAFF) {
      return 'staff-portal';
    }
  } catch {
    // Bỏ qua nếu dữ liệu user bị hỏng
  }
  return 'dashboard';
}

// Provider cung cấp trạng thái tab hiện tại và hàm điều hướng không tải lại trang
export function NavigationProvider({ children }) {
  const [activeTab, setActiveTab] = useState(() => {
    const path = window.location.pathname.replace('/', '').trim();
    return path || getDefaultTab();
  });

  // Chuyển sang tab mới và đồng bộ đường dẫn trên thanh địa chỉ trình duyệt
  const navigate = (tabId) => {
    setActiveTab(tabId);
    window.history.pushState(null, '', `/${tabId}`);
  };

  // Lắng nghe nút Quay lại / Tiến tới của trình duyệt để cập nhật lại tab đang mở
  useEffect(() => {
    // Đồng bộ lại activeTab mỗi khi người dùng bấm nút Back/Forward của trình duyệt
    const handlePopState = () => {
      const path = window.location.pathname.replace('/', '').trim();
      setActiveTab(path || getDefaultTab());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return <NavigationContext.Provider value={{ activeTab, navigate }}>{children}</NavigationContext.Provider>;
}
