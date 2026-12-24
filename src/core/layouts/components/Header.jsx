//
// Thanh công cụ trên cùng (Top Header) của hệ thống quản trị
// Hiển thị nút mở menu mobile, logo VnuaCare, trạng thái kết nối API, thông tin tài khoản và nút đăng xuất
//

import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/useAuth.js';
import { useNavigation } from '../../contexts/useNavigation.js';
import { IconBell, IconLogout } from '../../../components/SupportAgent/Icons.jsx';
import { ROLE_LABELS, ROLES } from '../../../utils/index.js';

export default function Header({ mobileMenuOpen = false, onToggleMobileMenu }) {
  const { user, logout } = useAuth();
  const { navigate } = useNavigation();
  const [showNotifications, setShowNotifications] = useState(false);
  const bellWrapRef = useRef(null);

  // Chữ cái đầu tên user làm avatar và chuẩn hóa vai trò chữ hoa (hỗ trợ cả fullName lẫn fullname từ API)
  const displayName = user?.fullName || user?.fullname || user?.username || 'Cán bộ y tế';
  const userInitial = displayName[0].toUpperCase();
  const normalizedRole = (user?.role || '').toUpperCase();
  const isAdminRole = normalizedRole === ROLES.SUPER_ADMIN || normalizedRole === ROLES.HEALTH_ADMIN;

  // Đóng khung thông báo nhanh khi bấm ra ngoài
  useEffect(() => {
    if (!showNotifications) return;
    const handleOutsideClick = (event) => {
      if (bellWrapRef.current && !bellWrapRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showNotifications]);

  // Chuyển nhanh tới màn hình liên quan từ danh sách thông báo
  const handleQuickNavigate = (tabId) => {
    setShowNotifications(false);
    navigate(tabId);
  };

  return (
    <header className="top-header">
      {/* BÊN TRÁI: NÚT MENU MOBILE + LOGO */}
      <div className="header-left-group">
        <button
          type="button"
          className="header-mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          )}
        </button>

        <button
          type="button"
          className="header-brand"
          onClick={() => navigate('home')}
          title="Về Trang chủ VnuaCare"
        >
          <span className="brand-logo-wrap">
            <img src="/logo.png" alt="Logo VnuaCare" className="brand-logo-img" />
          </span>
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-meta">
            <span className="brand-title">VNUACARE</span>
            <span className="brand-subtitle">Cổng Quản Lý Y Tế VNUA</span>
          </span>
        </button>
      </div>

      {/* BÊN PHẢI: TRẠNG THÁI, THÔNG BÁO, TÀI KHOẢN & ĐĂNG XUẤT */}
      <div className="header-right-tools">
        {/* Nhãn trạng thái kết nối máy chủ */}
        <span className="status-badge">
          <span className="status-dot"></span>
          Đang kết nối: VNUA API
        </span>

        {/* Nút Chuông thông báo y tế kèm bảng lối tắt nhanh */}
        <div className="notification-bell-wrap" ref={bellWrapRef}>
          <button
            type="button"
            className={`notification-bell-btn ${showNotifications ? 'active' : ''}`}
            onClick={() => setShowNotifications((currentOpen) => !currentOpen)}
            title="Thông báo hệ thống y tế"
            aria-label="Thông báo hệ thống y tế"
            aria-expanded={showNotifications}
          >
            <IconBell size={18} />
          </button>

          {showNotifications && (
            <div className="notification-popover" role="dialog" aria-label="Thông báo hệ thống y tế">
              <div className="notification-popover-head">
                <span>Trung tâm thông báo y tế</span>
                <button
                  type="button"
                  className="notification-close-btn"
                  onClick={() => setShowNotifications(false)}
                  aria-label="Đóng thông báo"
                >
                  ×
                </button>
              </div>
              <div className="notification-popover-list">
                <button
                  type="button"
                  className="notification-item-btn"
                  onClick={() => handleQuickNavigate('records')}
                >
                  <strong>Hồ sơ khám sức khỏe cán bộ</strong>
                  <span>Tra cứu, cập nhật 5 chuyên môn và xuất phiếu PDF</span>
                </button>
                {isAdminRole && (
                  <>
                    <button
                      type="button"
                      className="notification-item-btn"
                      onClick={() => handleQuickNavigate('emails')}
                    >
                      <strong>Cảnh báo sức khỏe &amp; Nhật ký Email</strong>
                      <span>Kiểm tra cán bộ suy giảm sức khỏe và lịch sử gửi mail</span>
                    </button>
                    <button
                      type="button"
                      className="notification-item-btn"
                      onClick={() => handleQuickNavigate('audit-logs')}
                    >
                      <strong>Nhật ký chỉnh sửa dữ liệu</strong>
                      <span>Theo dõi lịch sử thêm, sửa, xóa trên toàn hệ thống</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="header-divider" aria-hidden="true"></div>

        {/* Khối thông tin tài khoản đang đăng nhập */}
        <div className="header-user-profile" title={`${displayName} — ${ROLE_LABELS[normalizedRole] || user?.role || 'Quản trị viên'}`}>
          <div className="user-avatar-circle">{userInitial}</div>
          <div className="user-details">
            <span className="user-fullname">{displayName}</span>
            <span className="user-role">{ROLE_LABELS[normalizedRole] || user?.role || 'Quản trị viên'}</span>
          </div>
        </div>

        {/* Nút Đăng xuất ở góc trên cùng */}
        <button
          type="button"
          className="btn-header-logout"
          onClick={() => {
            logout();
            navigate('home');
          }}
          title="Đăng xuất khỏi hệ thống"
          aria-label="Đăng xuất khỏi hệ thống"
        >
          <IconLogout size={16} />
          <span className="btn-logout-label">Đăng xuất</span>
        </button>
      </div>
    </header>
  );
}
