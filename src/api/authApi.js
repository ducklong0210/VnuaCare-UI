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

  // Đọc dữ liệu JSON máy chủ trả về
  const result = await response.json();

  if (!response.ok || (result.statusCode && result.statusCode !== 200)) {
    throw new Error(result.message || 'Tài khoản hoặc mật khẩu không chính xác!');
  }

  // Trả về phần 'data' bên trong (chứa accessToken, fullname, role, staffCode,...)
  return result.data;
}
