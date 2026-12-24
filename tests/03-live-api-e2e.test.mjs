//
// BỘ TEST 03: Kiểm thử tích hợp End-to-End trực tiếp trên toàn bộ 14 Controller (77 Endpoint) của VnuaCare-API
// Bao phủ: Xác thực, RBAC 4 vai trò, IDOR, Bảo mật leo thang quyền, CRUD vòng đời có dọn sạch, Xuất PDF, EmailLog, AuditLog, Cache
// Chạy bằng: API_BASE_URL=http://127.0.0.1:5049 node --test tests/03-live-api-e2e.test.mjs
//

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';

const API_BASE = (process.env.API_BASE_URL || 'http://127.0.0.1:5049').replace(/\/+$/, '');
const DEMO_PASSWORD = process.env.TEST_PASSWORD || '123456';

const ACCOUNTS = {
  SUPER_ADMIN: process.env.TEST_SUPER_ADMIN || 'admin',
  HEALTH_ADMIN: process.env.TEST_HEALTH_ADMIN || 'bacsi_a',
  DOCTOR: process.env.TEST_DOCTOR || 'lient',
  STAFF: process.env.TEST_STAFF || 'longnd',
};

const tokens = {};
const sessions = {};

async function apiCall(method, path, { token = null, body = undefined, raw = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (raw) {
    const buffer = Buffer.from(await response.arrayBuffer());
    return { status: response.status, ok: response.ok, headers: response.headers, buffer };
  }

  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  return { status: response.status, ok: response.ok, json, text };
}

async function loginAs(identifier, password = DEMO_PASSWORD) {
  const res = await apiCall('POST', '/api/v1/authorization/login', {
    body: { loginIdentifier: identifier, password },
  });
  return res;
}

before(async () => {
  // Kiểm tra máy chủ API đang chạy
  const sw = await fetch(`${API_BASE}/swagger/v1/swagger.json`).catch(() => null);
  assert.ok(sw && sw.ok, `Không kết nối được VnuaCare-API tại ${API_BASE}. Hãy bật Backend trước khi chạy bộ test 03.`);

  // Đăng nhập lần lượt cả 4 vai trò để phục vụ ma trận phân quyền RBAC
  for (const [role, username] of Object.entries(ACCOUNTS)) {
    const res = await loginAs(username);
    assert.equal(res.status, 200, `Đăng nhập thất bại cho vai trò ${role} (${username}): ${res.text}`);
    assert.ok(res.json?.data?.accessToken, `Thiếu accessToken cho ${role}`);
    tokens[role] = res.json.data.accessToken;
    sessions[role] = res.json.data;
  }
});

// ============================================================================
// 1. XÁC THỰC (AuthorizationController) & BẢO MẬT PHIÊN / TOKEN
// ============================================================================
describe('03.1 — AuthorizationController: Đăng nhập, Check-Token, RefreshToken, Logout & Bảo mật', () => {
  it('POST /authorization/login từ chối sai mật khẩu bằng HTTP 400 (không 500)', async () => {
    const res = await loginAs('admin', 'sai-mat-khau-999');
    assert.equal(res.status, 400);
    assert.ok(res.json?.message);
  });

  it('GET /authorization/check-token trả về 401 khi không có token và 200 khi có token hợp lệ', async () => {
    const noAuth = await apiCall('GET', '/api/v1/authorization/check-token');
    assert.equal(noAuth.status, 401);

    const okAuth = await apiCall('GET', '/api/v1/authorization/check-token', { token: tokens.SUPER_ADMIN });
    assert.equal(okAuth.status, 200);
  });

  it('Tất cả nhóm API bảo vệ đều chặn HTTP 401 khi không gửi JWT token', async () => {
    const protectedEndpoints = [
      ['GET', '/api/v1/users/me'],
      ['POST', '/api/v1/users/filter'],
      ['POST', '/api/v1/staffs/filter'],
      ['POST', '/api/v1/doctors/filter'],
      ['GET', '/api/v1/campaigns/select'],
      ['POST', '/api/v1/healthcheckuprecords/filter'],
      ['GET', '/api/v1/labtests/indicators'],
      ['POST', '/api/v1/emaillogs/filter'],
      ['POST', '/api/v1/auditlogs/filter'],
      ['GET', '/api/v1/cache/status'],
    ];

    for (const [method, path] of protectedEndpoints) {
      const res = await apiCall(method, path, { body: method === 'POST' ? {} : undefined });
      assert.equal(res.status, 401, `${method} ${path} không trả về 401 khi chưa đăng nhập (nhận ${res.status})`);
    }
  });

  it('POST /authorization/refreshtoken trả đủ thông tin phiên (username, fullname, refreshTokenExpiryTime) sau khi làm mới', async () => {
    const freshLogin = await loginAs(ACCOUNTS.STAFF);
    assert.equal(freshLogin.status, 200);
    const { accessToken, refreshToken } = freshLogin.json.data;

    const refreshRes = await apiCall('POST', '/api/v1/authorization/refreshtoken', {
      body: { accessToken, refreshToken },
    });
    assert.equal(refreshRes.status, 200, `RefreshToken hợp lệ bị lỗi ${refreshRes.status}: ${refreshRes.text}`);

    // Cập nhật lại token mới cho tài khoản STAFF
    tokens.STAFF = refreshRes.json.data.accessToken;
    sessions.STAFF = refreshRes.json.data;

    const missingFields = [];
    if (!refreshRes.json.data.username) missingFields.push('username');
    if (!refreshRes.json.data.fullname) missingFields.push('fullname');
    if (!refreshRes.json.data.refreshTokenExpiryTime || String(refreshRes.json.data.refreshTokenExpiryTime).startsWith('0001-01-01')) {
      missingFields.push('refreshTokenExpiryTime');
    }
    assert.deepEqual(
      missingFields,
      [],
      `RefreshTokenCommand.cs:65-72 trả về LoginResponseModel thiếu trường [${missingFields.join(', ')}] (bị null / 0001-01-01)`
    );
  });

  it('BẢO MẬT — Sau khi đăng xuất, dùng lại RefreshToken cũ KHÔNG ĐƯỢC phép cấp lại Token mới', async () => {
    const freshLogin = await loginAs(ACCOUNTS.STAFF);
    assert.equal(freshLogin.status, 200);
    const { accessToken, refreshToken } = freshLogin.json.data;

    const logoutRes = await apiCall('POST', '/api/v1/authorization/logout', {
      token: accessToken,
      body: { refreshToken },
    });
    assert.equal(logoutRes.status, 200);

    // Thử dùng lại refreshToken vừa logout -> phải bị từ chối (401/403)
    const reuseRes = await apiCall('POST', '/api/v1/authorization/refreshtoken', {
      body: { accessToken, refreshToken },
    });

    // Đăng nhập lại để khôi phục token cho các test sau
    const relogin = await loginAs(ACCOUNTS.STAFF);
    tokens.STAFF = relogin.json.data.accessToken;
    sessions.STAFF = relogin.json.data;

    assert.ok([400, 401, 403].includes(reuseRes.status), `Dùng lại RefreshToken đã logout phải bị chặn (nhận ${reuseRes.status})`);
  });
});

// ============================================================================
// 2. PHÂN QUYỀN RBAC & LEO THANG ĐẶC QUYỀN (Users, Staffs, Doctors, Campaigns, Cache, AuditLog)
// ============================================================================
describe('03.2 — Ma trận phân quyền RBAC & Chống leo thang đặc quyền (Privilege Escalation / IDOR)', () => {
  it('STAFF bị chặn HTTP 403 trên các API quản trị (Users, Doctors, EmailLogs, AuditLogs, Cache, DeclinedHealth)', async () => {
    const adminOnlyCalls = [
      ['POST', '/api/v1/users/filter', { pageNumber: 1, pageSize: 5 }],
      ['POST', '/api/v1/emaillogs/filter', { pageNumber: 1, pageSize: 5 }],
      ['POST', '/api/v1/auditlogs/filter', { pageNumber: 1, pageSize: 5 }],
      ['GET', '/api/v1/cache/status', undefined],
      ['GET', '/api/v1/healthcheckuprecords/declined-health', undefined],
    ];

    for (const [method, path, body] of adminOnlyCalls) {
      const res = await apiCall(method, path, { token: tokens.STAFF, body });
      assert.equal(res.status, 403, `STAFF phải nhận 403 tại ${method} ${path} (thực tế: ${res.status})`);
    }
  });

  it('DOCTOR được đọc hồ sơ & danh mục nhưng bị chặn 403 khi xem AuditLog / EmailLog / Cache / UserManager', async () => {
    const docRecords = await apiCall('POST', '/api/v1/healthcheckuprecords/filter', {
      token: tokens.DOCTOR,
      body: { pageNumber: 1, pageSize: 5 },
    });
    assert.equal(docRecords.status, 200);

    const blockedForDoctor = [
      ['POST', '/api/v1/users/filter', { pageNumber: 1, pageSize: 5 }],
      ['POST', '/api/v1/auditlogs/filter', { pageNumber: 1, pageSize: 5 }],
      ['POST', '/api/v1/emaillogs/filter', { pageNumber: 1, pageSize: 5 }],
      ['GET', '/api/v1/cache/status', undefined],
    ];
    for (const [method, path, body] of blockedForDoctor) {
      const res = await apiCall(method, path, { token: tokens.DOCTOR, body });
      assert.equal(res.status, 403, `DOCTOR phải nhận 403 tại ${method} ${path} (thực tế: ${res.status})`);
    }
  });

  it('BẢO MẬT — STAFF không được tự sửa hồ sơ cá nhân qua PUT /api/v1/users/profile VÀ PUT /api/v1/staffs/update', async () => {
    // 1. Lấy staffId thật của STAFF đang đăng nhập
    const meRes = await apiCall('GET', '/api/v1/users/me', { token: tokens.STAFF });
    assert.equal(meRes.status, 200);
    const myStaff = meRes.json?.data?.staffProfile;
    assert.ok(myStaff?.staffId, 'Tài khoản STAFF test cần có staffProfile liên kết');

    // 2. Kiểm tra PUT /api/v1/users/profile -> phải trả 403
    const profileRes = await apiCall('PUT', '/api/v1/users/profile', {
      token: tokens.STAFF,
      body: { fullName: myStaff.fullName, email: myStaff.email },
    });
    assert.equal(profileRes.status, 403, `PUT /users/profile phải chặn STAFF với 403 (nhận ${profileRes.status})`);

    // 3. Kiểm tra bypass qua PUT /api/v1/staffs/update (truyền email hợp lệ nhưng trùng admin để qua [EmailAddress] mà không ghi DB nếu lọt qua phân quyền)
    const bypassRes = await apiCall('PUT', '/api/v1/staffs/update', {
      token: tokens.STAFF,
      body: {
        staffId: myStaff.staffId,
        staffCode: myStaff.staffCode,
        fullName: myStaff.fullName,
        gender: myStaff.gender || 'NAM',
        departmentId: myStaff.departmentId,
        email: 'nguyenducsas@gmail.com',
      },
    });
    assert.equal(
      bypassRes.status,
      403,
      `LỖ HỔNG BYPASS (UpdateStaffCommand.cs:61): STAFF vượt qua lớp phân quyền PUT /api/v1/staffs/update và đi tới kiểm tra trùng email (nhận ${bypassRes.status}: ${bypassRes.json?.message})`
    );
  });

  it('BẢO MẬT — HEALTH_ADMIN KHÔNG ĐƯỢC tạo tài khoản SUPER_ADMIN qua POST /api/v1/users/add', async () => {
    const createSuperRes = await apiCall('POST', '/api/v1/users/add', {
      token: tokens.HEALTH_ADMIN,
      body: { username: 'escalate_test', email: 'esc@test.vn', password: '123', role: 'SUPER_ADMIN', fullName: 'Test' },
    });
    assert.equal(
      createSuperRes.status,
      403,
      `LỖ HỔNG LEO THANG QUYỀN (CreateUserCommand.cs:55): HEALTH_ADMIN vượt qua phân quyền khi tạo SUPER_ADMIN (nhận ${createSuperRes.status}: ${createSuperRes.json?.message})`
    );
  });

  it('BẢO MẬT — HEALTH_ADMIN KHÔNG ĐƯỢC đặt lại mật khẩu tài khoản SUPER_ADMIN qua POST /api/v1/users/1/reset-password', async () => {
    const resetSuperRes = await apiCall('POST', '/api/v1/users/1/reset-password', {
      token: tokens.HEALTH_ADMIN,
      body: { userId: 1, newPassword: '123' },
    });
    assert.equal(
      resetSuperRes.status,
      403,
      `LỖ HỔNG LEO THANG QUYỀN (ResetPasswordUserCommand.cs:51): HEALTH_ADMIN vượt qua phân quyền khi đặt lại mật khẩu SUPER_ADMIN (nhận ${resetSuperRes.status}: ${resetSuperRes.json?.message})`
    );
  });

  it('BẢO MẬT IDOR — STAFF không được xem hồ sơ, PDF, sinh hiệu, xét nghiệm, CĐHA của cán bộ khác', async () => {
    // Admin tìm 1 hồ sơ không thuộc STAFF hiện tại
    const meRes = await apiCall('GET', '/api/v1/users/me', { token: tokens.STAFF });
    const myStaffId = meRes.json?.data?.staffProfile?.staffId;

    const allRecs = await apiCall('POST', '/api/v1/healthcheckuprecords/filter', {
      token: tokens.SUPER_ADMIN,
      body: { pageNumber: 1, pageSize: 20 },
    });
    const otherRecord = (allRecs.json?.data?.data || []).find((r) => r.staffId !== myStaffId);
    assert.ok(otherRecord, 'Cần có ít nhất 1 hồ sơ của cán bộ khác để kiểm tra IDOR');

    const idorEndpoints = [
      `/api/v1/healthcheckuprecords/${otherRecord.recordId}`,
      `/api/v1/healthcheckuprecords/${otherRecord.recordId}/export-pdf`,
      `/api/v1/vitalsigns/${otherRecord.recordId}`,
      `/api/v1/internalmedicines/${otherRecord.recordId}`,
      `/api/v1/specialistexams/${otherRecord.recordId}`,
      `/api/v1/diagnosticreports/${otherRecord.recordId}`,
      `/api/v1/labtests/${otherRecord.recordId}`,
    ];

    for (const ep of idorEndpoints) {
      const res = await apiCall('GET', ep, { token: tokens.STAFF });
      assert.equal(res.status, 403, `LỖ HỔNG IDOR: STAFF truy cập được ${ep} của cán bộ khác (nhận ${res.status})`);
    }
  });
});

// ============================================================================
// 3. KIỂM THỬ TOÀN BỘ API ĐỌC / LỌC / DANH MỤC / XUẤT PDF / CACHE / EMAIL / AUDIT
// ============================================================================
describe('03.3 — Kiểm thử API Đọc, Lọc phân trang, Danh mục chọn, Xuất PDF, EmailLog, AuditLog & Cache', () => {
  it('Tất cả API danh mục chọn (Select/Combobox) trả HTTP 200 và mảng dữ liệu hợp lệ', async () => {
    const selectEndpoints = [
      '/api/v1/users/select',
      '/api/v1/users/roles',
      '/api/v1/staffs/select',
      '/api/v1/staffs/departments',
      '/api/v1/doctors/select',
      '/api/v1/doctors/specialties',
      '/api/v1/campaigns/select',
      '/api/v1/healthcheckuprecords/doctors',
      '/api/v1/healthcheckuprecords/staffs',
      '/api/v1/healthcheckuprecords/departments',
      '/api/v1/healthcheckuprecords/campaigns',
      '/api/v1/labtests/indicators',
    ];

    for (const ep of selectEndpoints) {
      const res = await apiCall('GET', ep, { token: tokens.SUPER_ADMIN });
      assert.equal(res.status, 200, `GET ${ep} lỗi ${res.status}: ${res.text}`);
      assert.ok(Array.isArray(res.json?.data), `GET ${ep} phải trả về mảng data`);
    }
  });

  it('Tất cả API Filter phân trang trả HTTP 200 với cấu trúc PaginationList chuẩn', async () => {
    const filterCalls = [
      ['/api/v1/users/filter', { textSearch: '', role: '', pageNumber: 1, pageSize: 5 }],
      ['/api/v1/staffs/filter', { textSearch: '', departmentId: 0, pageNumber: 1, pageSize: 5, isActive: true }],
      ['/api/v1/doctors/filter', { textSearch: '', specialty: 0, pageNumber: 1, pageSize: 5, isActive: true }],
      ['/api/v1/healthcheckuprecords/filter', { textSearch: '', pageNumber: 1, pageSize: 5 }],
      ['/api/v1/diagnosticreports/filter', { textSearch: '', pageNumber: 1, pageSize: 5 }],
      ['/api/v1/emaillogs/filter', { textSearch: '', pageNumber: 1, pageSize: 5 }],
      ['/api/v1/auditlogs/filter', { textSearch: '', pageNumber: 1, pageSize: 5 }],
    ];

    for (const [ep, body] of filterCalls) {
      const res = await apiCall('POST', ep, { token: tokens.SUPER_ADMIN, body });
      assert.equal(res.status, 200, `POST ${ep} lỗi ${res.status}: ${res.text}`);
      assert.ok(Array.isArray(res.json?.data?.data), `POST ${ep} phải trả data.data là mảng`);
      assert.equal(typeof res.json?.data?.totalCount, 'number', `POST ${ep} thiếu totalCount`);
    }
  });

  it('GET /healthcheckuprecords/{id}/export-pdf xuất đúng tệp PDF nhị phân hợp lệ (%PDF-)', async () => {
    const listRes = await apiCall('POST', '/api/v1/healthcheckuprecords/filter', {
      token: tokens.SUPER_ADMIN,
      body: { pageNumber: 1, pageSize: 1 },
    });
    const firstRecord = listRes.json?.data?.data?.[0];
    assert.ok(firstRecord?.recordId, 'Không có hồ sơ nào trong DB để test xuất PDF');

    const pdfRes = await apiCall('GET', `/api/v1/healthcheckuprecords/${firstRecord.recordId}/export-pdf`, {
      token: tokens.SUPER_ADMIN,
      raw: true,
    });
    assert.equal(pdfRes.status, 200, `Xuất PDF thất bại (${pdfRes.status})`);
    assert.ok(
      (pdfRes.headers.get('content-type') || '').includes('application/pdf'),
      'Content-Type phải là application/pdf'
    );
    assert.ok(pdfRes.buffer.length > 1000, `File PDF quá nhỏ (${pdfRes.buffer.length} bytes)`);
    assert.equal(pdfRes.buffer.subarray(0, 5).toString('ascii'), '%PDF-', 'Header file không phải chuẩn PDF');
  });

  it('GET /healthcheckuprecords/declined-health và POST /send-health-alert (recordId không tồn tại) xử lý ổn định', async () => {
    const declinedRes = await apiCall('GET', '/api/v1/healthcheckuprecords/declined-health', {
      token: tokens.SUPER_ADMIN,
    });
    assert.equal(declinedRes.status, 200);
    assert.ok(Array.isArray(declinedRes.json?.data));

    // Gửi recordId không tồn tại để kiểm tra validate (không gửi email thật)
    const invalidSend = await apiCall('POST', '/api/v1/healthcheckuprecords/send-health-alert', {
      token: tokens.SUPER_ADMIN,
      body: { recordId: 9999999, campaignId: null, forceResend: false },
    });
    assert.ok([200, 400].includes(invalidSend.status), `Status bất thường: ${invalidSend.status}`);
  });

  it('GET /cache/status và POST /cache/clean-by-prefix hoạt động đúng cho SUPER_ADMIN', async () => {
    const statusRes = await apiCall('GET', '/api/v1/cache/status', { token: tokens.SUPER_ADMIN });
    assert.equal(statusRes.status, 200);
    assert.ok(statusRes.json?.data?.provider, 'Thiếu thông tin provider trong /cache/status');

    const cleanRes = await apiCall('POST', '/api/v1/cache/clean-by-prefix?prefix=auto-test-nonexistent', {
      token: tokens.SUPER_ADMIN,
    });
    assert.equal(cleanRes.status, 200);
  });

  it('GET /emaillogs/{id} và GET /auditlogs/{id} trả đúng chi tiết nếu có dữ liệu và 400 nếu ID không tồn tại', async () => {
    const missingAudit = await apiCall('GET', '/api/v1/auditlogs/9999999', { token: tokens.SUPER_ADMIN });
    assert.equal(missingAudit.status, 400);

    const auditList = await apiCall('POST', '/api/v1/auditlogs/filter', {
      token: tokens.SUPER_ADMIN,
      body: { pageNumber: 1, pageSize: 1 },
    });
    const firstLog = auditList.json?.data?.data?.[0];
    if (firstLog) {
      const detail = await apiCall('GET', `/api/v1/auditlogs/${firstLog.logId}`, { token: tokens.SUPER_ADMIN });
      assert.equal(detail.status, 200);
      assert.equal(detail.json?.data?.logId, firstLog.logId);
    }

    const emailList = await apiCall('POST', '/api/v1/emaillogs/filter', {
      token: tokens.SUPER_ADMIN,
      body: { pageNumber: 1, pageSize: 1 },
    });
    const firstEmail = emailList.json?.data?.data?.[0];
    if (firstEmail) {
      const detail = await apiCall('GET', `/api/v1/emaillogs/${firstEmail.emailLogId}`, { token: tokens.SUPER_ADMIN });
      assert.equal(detail.status, 200);
      assert.equal(detail.json?.data?.emailLogId, firstEmail.emailLogId);
    }
  });
});

// ============================================================================
// 4. VÒNG ĐỜI CRUD ĐẦY ĐỦ + TỰ DỌN SẠCH + KIỂM CHỨNG AUDIT LOG & CACHE
// ============================================================================
describe('03.4 — Vòng đời CRUD (Campaign, HealthRecord, VitalSigns, Internal, Specialist, Diagnostic, LabTest) + Dọn sạch', () => {
  it('CRUD Đợt khám (CampaignController): Add -> Select -> GetById -> Update -> Delete + ghi AuditLog', async () => {
    const ts = Date.now();
    const tag = `AUTO_TEST_CAMPAIGN_${ts}`;
    const code = `AUTOCAMP_${String(ts).slice(-6)}`;
    let createdCampaignId = null;

    try {
      const createRes = await apiCall('POST', '/api/v1/campaigns/add', {
        token: tokens.SUPER_ADMIN,
        body: {
          campaignCode: code,
          campaignName: tag,
          year: 2099,
          startDate: '2099-01-01T00:00:00',
          endDate: '2099-01-15T00:00:00',
          hospitalPartner: 'Trạm Y tế VNUA (Test)',
          status: 'PLANNING',
        },
      });
      assert.equal(createRes.status, 200, `Tạo đợt khám thất bại: ${createRes.text}`);

      const listRes = await apiCall('GET', '/api/v1/campaigns/select?year=2099', { token: tokens.SUPER_ADMIN });
      assert.equal(listRes.status, 200);
      const created = (listRes.json?.data || []).find((c) => c.campaignCode === code);
      assert.ok(created?.campaignId, 'Không tìm thấy đợt khám vừa tạo trong /campaigns/select');
      createdCampaignId = created.campaignId;

      const getRes = await apiCall('GET', `/api/v1/campaigns/${createdCampaignId}`, { token: tokens.SUPER_ADMIN });
      assert.equal(getRes.status, 200);
      assert.equal(getRes.json?.data?.campaignName, tag);

      const updRes = await apiCall('PUT', '/api/v1/campaigns/update', {
        token: tokens.SUPER_ADMIN,
        body: {
          campaignId: createdCampaignId,
          campaignCode: code,
          campaignName: `${tag}_UPDATED`,
          year: 2099,
          startDate: '2099-01-01T00:00:00',
          endDate: '2099-01-20T00:00:00',
          hospitalPartner: 'Trạm Y tế VNUA (Updated)',
          status: 'ONGOING',
        },
      });
      assert.equal(updRes.status, 200, `Cập nhật đợt khám thất bại: ${updRes.text}`);

      // Xác minh AuditLog tự động ghi nhận thao tác CREATE/UPDATE cho vc_checkup_campaigns
      const auditRes = await apiCall('POST', '/api/v1/auditlogs/filter', {
        token: tokens.SUPER_ADMIN,
        body: { targetTable: 'vc_checkup_campaigns', targetRecordId: createdCampaignId, pageNumber: 1, pageSize: 10 },
      });
      assert.equal(auditRes.status, 200);
      assert.ok((auditRes.json?.data?.data || []).length >= 2, 'AuditLog phải ghi nhận cả CREATE và UPDATE cho đợt khám');
    } finally {
      if (createdCampaignId) {
        const delRes = await apiCall('DELETE', `/api/v1/campaigns/${createdCampaignId}`, {
          token: tokens.SUPER_ADMIN,
        });
        assert.equal(delRes.status, 200, `Dọn xóa đợt khám test thất bại: ${delRes.text}`);
      }
    }
  });

  it('CRUD Hồ sơ khám + 5 phân hệ chuyên môn (Sinh hiệu, Nội khoa, Chuyên khoa, CĐHA, Xét nghiệm) + kiểm tra ConcludedAt & Xóa Cache con', async () => {
    const ts = Date.now();
    const campTag = `AUTO_TEST_CAMP_REC_${ts}`;
    const campCode = `AUTOCR_${String(ts).slice(-6)}`;
    const sidTag = `AUTOTEST-${String(ts).slice(-6)}`;
    let campaignId = null;
    let recordId = null;

    try {
      // 1. Tạo đợt khám tạm để không xung đột Unique (CampaignId, StaffId) với dữ liệu thật
      const campCreate = await apiCall('POST', '/api/v1/campaigns/add', {
        token: tokens.SUPER_ADMIN,
        body: {
          campaignCode: campCode,
          campaignName: campTag,
          year: 2098,
          startDate: '2098-05-01T00:00:00',
          endDate: '2098-05-10T00:00:00',
          hospitalPartner: 'Phòng test',
          status: 'ONGOING',
        },
      });
      assert.equal(campCreate.status, 200, `Tạo đợt khám tạm lỗi: ${campCreate.text}`);
      const camps = await apiCall('GET', '/api/v1/campaigns/select?year=2098', { token: tokens.SUPER_ADMIN });
      campaignId = (camps.json?.data || []).find((c) => c.campaignCode === campCode)?.campaignId;
      assert.ok(campaignId);

      // Lấy 1 staffId và 1 doctorId hợp lệ từ danh mục
      const staffsRes = await apiCall('GET', '/api/v1/healthcheckuprecords/staffs', { token: tokens.SUPER_ADMIN });
      const doctorsRes = await apiCall('GET', '/api/v1/healthcheckuprecords/doctors', { token: tokens.SUPER_ADMIN });
      const staffId = staffsRes.json?.data?.[0]?.staffId;
      const doctorId = doctorsRes.json?.data?.[0]?.doctorId;
      assert.ok(staffId && doctorId);

      // 2. Tạo Hồ sơ khám mới ở trạng thái PENDING (chưa kết luận!)
      const recCreate = await apiCall('POST', '/api/v1/healthcheckuprecords/add', {
        token: tokens.SUPER_ADMIN,
        body: {
          campaignId,
          staffId,
          sidCode: sidTag,
          status: 'PENDING',
        },
      });
      assert.equal(recCreate.status, 200, `Tạo hồ sơ khám thất bại: ${recCreate.text}`);

      const recFind = await apiCall('POST', '/api/v1/healthcheckuprecords/filter', {
        token: tokens.SUPER_ADMIN,
        body: { textSearch: sidTag, pageNumber: 1, pageSize: 5 },
      });
      const createdRec = (recFind.json?.data?.data || []).find((r) => r.sidCode === sidTag);
      assert.ok(createdRec?.recordId, 'Không tìm thấy hồ sơ khám vừa tạo');
      recordId = createdRec.recordId;

      // Kiểm tra lỗi LOGIC: Hồ sơ mới tạo ở trạng thái PENDING chưa có bác sĩ kết luận -> ConcludedAt không nên tự gán ngày hiện tại
      const recDetail = await apiCall('GET', `/api/v1/healthcheckuprecords/${recordId}`, { token: tokens.SUPER_ADMIN });
      assert.equal(recDetail.status, 200);
      const concludedAtVal = recDetail.json?.data?.concludedAt;
      const concludedByDoctor = recDetail.json?.data?.concludedByDoctorId;

      // 3. Thêm & Sửa VitalSigns
      const vsCreate = await apiCall('POST', '/api/v1/vitalsigns/add', {
        token: tokens.DOCTOR,
        body: { recordId, heightCm: 170, weightKg: 65, bmi: 22.49, systolicBp: 120, diastolicBp: 80, heartRateBpm: 72 },
      });
      assert.equal(vsCreate.status, 200, `Thêm sinh hiệu lỗi: ${vsCreate.text}`);
      const vsGet = await apiCall('GET', `/api/v1/vitalsigns/${recordId}`, { token: tokens.DOCTOR });
      assert.equal(vsGet.status, 200);
      assert.ok(vsGet.json?.data?.vitalSignId);

      // 4. Thêm & Đọc InternalMedicine
      const imCreate = await apiCall('POST', '/api/v1/internalmedicines/add', {
        token: tokens.DOCTOR,
        body: { recordId, circulatoryDesc: 'Bình thường', conclusion: 'Ổn định', examiningDoctorId: doctorId },
      });
      assert.equal(imCreate.status, 200, `Thêm nội khoa lỗi: ${imCreate.text}`);
      const imGet = await apiCall('GET', `/api/v1/internalmedicines/${recordId}`, { token: tokens.DOCTOR });
      assert.equal(imGet.status, 200);
      assert.ok(imGet.json?.data?.internalExamId);

      // 5. Thêm & Đọc SpecialistExam
      const spCreate = await apiCall('POST', '/api/v1/specialistexams/add', {
        token: tokens.DOCTOR,
        body: { recordId, specialtyType: 'EYE', visionLeftNoGlass: '10/10', visionRightNoGlass: '10/10', conclusion: 'Bình thường', examiningDoctorId: doctorId },
      });
      assert.equal(spCreate.status, 200, `Thêm chuyên khoa lỗi: ${spCreate.text}`);
      const spGet = await apiCall('GET', `/api/v1/specialistexams/${recordId}`, { token: tokens.DOCTOR });
      assert.equal(spGet.status, 200);
      assert.ok((spGet.json?.data || []).length >= 1);

      // 6. Thêm & Đọc Detail DiagnosticReport
      const drCreate = await apiCall('POST', '/api/v1/diagnosticreports/add', {
        token: tokens.DOCTOR,
        body: {
          recordId,
          modalityType: 'ULTRASOUND',
          examTitle: 'Siêu âm kiểm thử tự động',
          techniqueDescription: 'Convex 3.5MHz',
          findingsData: JSON.stringify({ findings: { mo_ta: ['Bình thường'] } }),
          conclusion: 'Bình thường',
          readingDoctorId: doctorId,
        },
      });
      assert.equal(drCreate.status, 200, `Thêm CĐHA lỗi: ${drCreate.text}`);
      const drList = await apiCall('GET', `/api/v1/diagnosticreports/${recordId}`, { token: tokens.DOCTOR });
      const createdReportId = drList.json?.data?.[0]?.reportId;
      assert.ok(createdReportId);
      const drDetail = await apiCall('GET', `/api/v1/diagnosticreports/detail/${createdReportId}`, { token: tokens.DOCTOR });
      assert.equal(drDetail.status, 200);
      assert.equal(drDetail.json?.data?.reportId, createdReportId);

      // 7. Tạo phiếu & lưu kết quả Xét nghiệm (LabTests)
      const indRes = await apiCall('GET', '/api/v1/labtests/indicators', { token: tokens.DOCTOR });
      const firstIndicator = indRes.json?.data?.[0];
      assert.ok(firstIndicator?.indicatorId);

      const labOrderRes = await apiCall('POST', '/api/v1/labtests/orders/add', {
        token: tokens.DOCTOR,
        body: { recordId, sampleType: 'MÁU', doctorId },
      });
      assert.equal(labOrderRes.status, 200, `Tạo phiếu XN lỗi: ${labOrderRes.text}`);
      const orderId = labOrderRes.json?.data;
      assert.ok(orderId);

      const labSaveRes = await apiCall('POST', '/api/v1/labtests/results/save', {
        token: tokens.DOCTOR,
        body: {
          orderId,
          results: [{ indicatorId: firstIndicator.indicatorId, resultValue: '5.5' }],
        },
      });
      assert.equal(labSaveRes.status, 200, `Lưu kết quả XN lỗi: ${labSaveRes.text}`);

      // 8. Xuất PDF ngay cho hồ sơ vừa nhập đủ 5 chuyên môn
      const pdfRes = await apiCall('GET', `/api/v1/healthcheckuprecords/${recordId}/export-pdf`, {
        token: tokens.DOCTOR,
        raw: true,
      });
      assert.equal(pdfRes.status, 200, 'Xuất PDF cho hồ sơ mới tạo bị lỗi');
      assert.equal(pdfRes.buffer.subarray(0, 5).toString('ascii'), '%PDF-');

      // 9. Xóa Hồ sơ khám -> kiểm tra cascade SQL & kiểm tra cache bảng con (VitalSigns) có bị còn dữ liệu cũ (stale cache) không!
      const delRecRes = await apiCall('DELETE', `/api/v1/healthcheckuprecords/${recordId}`, {
        token: tokens.SUPER_ADMIN,
      });
      assert.equal(delRecRes.status, 200, `Xóa hồ sơ khám thất bại: ${delRecRes.text}`);
      const deletedRecordId = recordId;
      recordId = null;

      // Đọc lại VitalSigns của recordId đã xóa -> nếu Cache con không bị xóa, nó vẫn trả về dữ liệu "ma" từ RAM!
      const staleVitalRes = await apiCall('GET', `/api/v1/vitalsigns/${deletedRecordId}`, {
        token: tokens.SUPER_ADMIN,
      });

      // Xác nhận 2 lỗi thật nếu xuất hiện (assert ở cuối để đảm bảo bước xóa đã chạy)
      const errorsFound = [];
      if (!concludedByDoctor && concludedAtVal && !String(concludedAtVal).startsWith('0001-01-01')) {
        errorsFound.push(
          `CreateHealthCheckupRecordCommand.cs:143 tự điền ConcludedAt=${concludedAtVal} dù hồ sơ mới PENDING chưa có bác sĩ kết luận`
        );
      }
      if (staleVitalRes.status === 200 && staleVitalRes.json?.data?.vitalSignId) {
        errorsFound.push(
          `DeleteHealthCheckupRecordCommand.cs:86 xóa hồ sơ ID=${deletedRecordId} nhưng KHÔNG xóa Cache bảng con -> GET /vitalsigns/${deletedRecordId} vẫn trả dữ liệu ma từ Cache!`
        );
      }
      assert.deepEqual(errorsFound, [], errorsFound.join(' | '));
    } finally {
      if (recordId) {
        await apiCall('DELETE', `/api/v1/healthcheckuprecords/${recordId}`, { token: tokens.SUPER_ADMIN });
      }
      if (campaignId) {
        await apiCall('DELETE', `/api/v1/campaigns/${campaignId}`, { token: tokens.SUPER_ADMIN });
      }
    }
  });
});
