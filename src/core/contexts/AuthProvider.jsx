//
// Provider quản lý trạng thái đăng nhập và phiên làm việc toàn ứng dụng
// Hỗ trợ duy trì đăng nhập bằng localStorage (remember=true) hoặc chỉ trong phiên tab bằng sessionStorage (remember=false)
//

import { useEffect, useState } from 'react';
import { AuthContext } from './authContext.js';
import { logoutRequest } from '../../api/authApi.js';

// Đọc phiên đăng nhập đã lưu từ localStorage hoặc sessionStorage một cách an toàn
function readSavedUser() {
  const rawLocal = localStorage.getItem('user');
  const rawSession = sessionStorage.getItem('user');
  const savedUser = rawLocal || rawSession;
  if (!savedUser) return null;

  try {
    return JSON.parse(savedUser);
  } catch {
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('accessToken');
    return null;
  }
}

// Component Provider bọc quanh toàn bộ app để cung cấp user, login, logout
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser);

  // Tự đồng bộ trạng thái đăng xuất nếu httpClient gặp lỗi 401 (hết phiên JWT)
  useEffect(() => {
    // Xóa state người dùng về null khi nhận tín hiệu hết phiên đăng nhập (401)
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('vnuacare:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('vnuacare:unauthorized', handleUnauthorized);
  }, []);

  // Hàm xử lý khi đăng nhập thành công hoặc cập nhật thông tin tài khoản
  const login = (userData, remember) => {
    setUser(userData);

    // Nếu không truyền remember (ví dụ khi cập nhật hồ sơ ở Settings), giữ nguyên nơi lưu phiên hiện tại
    const keepInSession =
      remember === undefined
        ? Boolean(sessionStorage.getItem('accessToken') && !localStorage.getItem('accessToken'))
        : !remember;

    const targetStorage = keepInSession ? sessionStorage : localStorage;
    const otherStorage = keepInSession ? localStorage : sessionStorage;

    otherStorage.removeItem('user');
    otherStorage.removeItem('accessToken');
    otherStorage.removeItem('refreshToken');

    targetStorage.setItem('user', JSON.stringify(userData));
    if (userData.accessToken) {
      targetStorage.setItem('accessToken', userData.accessToken);
    }
    if (userData.refreshToken) {
      targetStorage.setItem('refreshToken', userData.refreshToken);
    }
  };

  // Hàm xử lý đăng xuất: thu hồi RefreshToken trên Backend và xóa sạch cả localStorage và sessionStorage
  const logout = () => {
    const savedRefreshToken =
      localStorage.getItem('refreshToken') ||
      sessionStorage.getItem('refreshToken') ||
      user?.refreshToken ||
      null;

    if (savedRefreshToken) {
      logoutRequest(savedRefreshToken);
    }

    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('refreshToken');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
  );
}
