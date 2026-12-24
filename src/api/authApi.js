//
// Tầng API xử lý đăng nhập và xác thực tài khoản người dùng
// Gửi tên đăng nhập và mật khẩu lên Backend để nhận về JWT accessToken cùng thông tin vai trò
//

import { authorizationRouter } from '../utils/api-router.js';
import { METHODS } from '../utils/index.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

// Gửi thông tin đăng nhập (username/email và mật khẩu) lên Backend để nhận JWT accessToken
export async function loginRequest({ loginIdentifier, password }) {
  // Lấy đường dẫn đăng nhập từ api-router.js
  const endpoint = `${API_BASE_URL}${authorizationRouter.login}`;

  const response = await fetch(endpoint, {
    method: METHODS.POST,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      loginIdentifier: loginIdentifier,
      password: password,
    }),
  });

  // Đọc phản hồi an toàn để tránh SyntaxError khi máy chủ hoặc reverse proxy trả về HTML (502/503)
  let result = null;
  try {
    const rawText = typeof response.text === 'function' ? await response.text() : '';
    result = rawText ? JSON.parse(rawText) : null;
  } catch {
    // Giữ nguyên result = null khi phản hồi không phải JSON hợp lệ
  }

  if (!response.ok || (result?.statusCode && result.statusCode !== 200)) {
    throw new Error(result?.message || 'Không thể kết nối máy chủ hoặc tài khoản/mật khẩu không chính xác!');
  }

  if (!result?.data) {
    throw new Error('Phản hồi đăng nhập từ máy chủ không hợp lệ!');
  }

  // Trả về phần 'data' bên trong (chứa accessToken, refreshToken, fullname, role, staffCode,...)
  return result.data;
}

// Gửi yêu cầu đăng xuất lên Backend để thu hồi Refresh Token lưu trong SQL Server
export async function logoutRequest(refreshToken) {
  if (!refreshToken) {
    return;
  }

  const endpoint = `${API_BASE_URL}${authorizationRouter.logout}`;
  try {
    await fetch(endpoint, {
      method: METHODS.POST,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken: refreshToken }),
    });
  } catch {
    // Bỏ qua lỗi mạng khi đăng xuất để trình duyệt vẫn dọn sạch phiên cục bộ
  }
}
