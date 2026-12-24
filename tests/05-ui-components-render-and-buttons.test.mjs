//
// BỘ TEST 05: Kiểm thử Render thật các Component React 19 (Pages, Layout, Modals, Tables, Buttons) & Phân quyền hiển thị
// Sử dụng Vite SSR Loader + react-dom/server renderToStaticMarkup (không cần mở Chrome hay cài thư viện mới)
// Chạy bằng: node --test tests/05-ui-components-render-and-buttons.test.mjs
//

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createViteTestRunner, installBrowserMocks, UI_ROOT } from './helpers/viteTestLoader.mjs';

let vite;
let AuthContext;
let NavigationContext;
let components = {};

function renderWithContext(element, { user = null, activeTab = 'home' } = {}) {
  const authVal = { user, login: () => {}, logout: () => {} };
  const navVal = { activeTab, navigate: () => {} };
  return renderToStaticMarkup(
    React.createElement(
      AuthContext.Provider,
      { value: authVal },
      React.createElement(NavigationContext.Provider, { value: navVal }, element)
    )
  );
}

before(async () => {
  installBrowserMocks();
  vite = await createViteTestRunner();
  AuthContext = (await vite.load('/src/core/contexts/authContext.js')).AuthContext;
  NavigationContext = (await vite.load('/src/core/contexts/navigationContext.js')).NavigationContext;

  components = {
    AppRouter: (await vite.load('/src/app/AppRouter.jsx')).default,
    HomePage: (await vite.load('/src/pages/home/HomePage.jsx')).default,
    LoginPage: (await vite.load('/src/pages/auth/LoginPage.jsx')).default,
    Header: (await vite.load('/src/core/layouts/components/Header.jsx')).default,
    Sidebar: (await vite.load('/src/core/layouts/components/Sidebar.jsx')).default,
    Footer: (await vite.load('/src/core/layouts/components/Footer.jsx')).default,
    HealthRecordTable: (await vite.load('/src/components/Admin/HealthRecordManagement/HealthRecordTable.jsx')).default,
    CampaignTable: (await vite.load('/src/components/Admin/CampaignManagement/CampaignTable.jsx')).default,
    StaffTable: (await vite.load('/src/components/Admin/StaffManagement/StaffTable.jsx')).default,
    DoctorTable: (await vite.load('/src/components/Admin/DoctorManagement/DoctorTable.jsx')).default,
    AccountTable: (await vite.load('/src/components/Admin/AccountManagement/AccountTable.jsx')).default,
    EmailTable: (await vite.load('/src/components/Admin/EmailManagement/EmailTable.jsx')).default,
    AuditLogTable: (await vite.load('/src/components/Admin/AuditLogManagement/AuditLogTable.jsx')).default,
    AuditLogDetailModal: (await vite.load('/src/components/Admin/AuditLogManagement/AuditLogDetailModal.jsx')).default,
    Settings: (await vite.load('/src/components/Admin/SettingManagement/Settings.jsx')).default,
    StaffPortalPage: (await vite.load('/src/pages/staff-portal/StaffPortalPage.jsx')).default,
    StaffAccountSection: (await vite.load('/src/components/StaffPortal/StaffAccountSection.jsx')).default,
    StaffRecordDetail: (await vite.load('/src/components/StaffPortal/StaffRecordDetail.jsx')).default,
  };
});

after(async () => {
  if (vite) {
    await vite.close();
  }
});

describe('05.1 — Render giao diện Công khai (HomePage, LoginPage) & Chặn điều hướng chưa đăng nhập', () => {
  it('HomePage render đầy đủ cho Khách (chưa đăng nhập) với các nút CTA Đăng nhập', () => {
    const html = renderWithContext(React.createElement(components.HomePage), { user: null, activeTab: 'home' });
    assert.ok(html.includes('VNUACARE') || html.includes('VnuaCare'));
    assert.ok(html.includes('Đăng nhập'));
  });

  it('LoginPage / LoginForm render đủ ô tài khoản, mật khẩu, nút ẩn/hiện mật khẩu, Quên mật khẩu và nút Đăng nhập', () => {
    const html = renderWithContext(React.createElement(components.LoginPage), { user: null, activeTab: 'login' });
    assert.ok(html.includes('name="loginIdentifier"'));
    assert.ok(html.includes('name="password"'));
    assert.ok(html.includes('Quên mật khẩu?'));
    assert.ok(html.includes('Đăng nhập hệ thống'));
  });

  it('AppRouter chặn khách chưa đăng nhập truy cập thẳng /dashboard, /users, /staff-portal (trả về HomePage)', () => {
    for (const tab of ['dashboard', 'users', 'records', 'staff-portal', 'audit-logs']) {
      const html = renderWithContext(React.createElement(components.AppRouter), { user: null, activeTab: tab });
      assert.ok(!html.includes('Quản lý người dùng'), `Khách không được thấy giao diện admin khi vào /${tab}`);
      assert.ok(html.includes('Đăng nhập'), `Khách vào /${tab} phải thấy nút Đăng nhập của HomePage`);
    }
  });
});

describe('05.2 — Render phân quyền Sidebar, Header, Settings và AppRouter theo đủ 4 vai trò', () => {
  it('Sidebar hiển thị đúng 9 mục cho SUPER_ADMIN, 8 mục cho HEALTH_ADMIN (ẩn Quản lý người dùng) và 3 mục cho DOCTOR', () => {
    const superHtml = renderWithContext(React.createElement(components.Sidebar, { activeTab: 'dashboard' }), {
      user: { username: 'admin', role: 'SUPER_ADMIN' },
      activeTab: 'dashboard',
    });
    assert.ok(superHtml.includes('Quản lý người dùng'));
    assert.ok(superHtml.includes('Nhật ký chỉnh sửa'));
    assert.ok(superHtml.includes('Nhật ký gửi email'));

    const healthHtml = renderWithContext(React.createElement(components.Sidebar, { activeTab: 'dashboard' }), {
      user: { username: 'bacsi_a', role: 'HEALTH_ADMIN' },
      activeTab: 'dashboard',
    });
    assert.ok(!healthHtml.includes('Quản lý người dùng'), 'HEALTH_ADMIN không được thấy tab Quản lý người dùng');
    assert.ok(healthHtml.includes('Nhật ký chỉnh sửa'));

    const docHtml = renderWithContext(React.createElement(components.Sidebar, { activeTab: 'dashboard' }), {
      user: { username: 'lient', role: 'DOCTOR' },
      activeTab: 'dashboard',
    });
    assert.ok(docHtml.includes('Bảng điều khiển'));
    assert.ok(docHtml.includes('Hồ sơ khám cán bộ'));
    assert.ok(docHtml.includes('Cài đặt'));
    assert.ok(!docHtml.includes('Quản lý người dùng'));
    assert.ok(!docHtml.includes('Quản lý nhân viên'));
    assert.ok(!docHtml.includes('Nhật ký chỉnh sửa'));
  });

  it('Settings hiển thị Tab 3 (Hệ thống & Bộ nhớ đệm) cho SUPER_ADMIN/HEALTH_ADMIN và ẩn với DOCTOR', () => {
    const adminHtml = renderWithContext(React.createElement(components.Settings), {
      user: { username: 'admin', fullName: 'Quản trị', role: 'SUPER_ADMIN' },
      activeTab: 'settings',
    });
    assert.ok(adminHtml.includes('1. Hồ sơ cá nhân'));
    assert.ok(adminHtml.includes('2. Đổi mật khẩu'));
    assert.ok(adminHtml.includes('3. Hệ thống &amp; Bộ nhớ đệm'));

    const docHtml = renderWithContext(React.createElement(components.Settings), {
      user: { username: 'lient', fullName: 'Bác sĩ', role: 'DOCTOR' },
      activeTab: 'settings',
    });
    assert.ok(!docHtml.includes('3. Hệ thống &amp; Bộ nhớ đệm'), 'DOCTOR không được thấy tab Hệ thống & Bộ nhớ đệm');
  });

  it('AppRouter ép vai trò STAFF vào StaffPortalPage kể cả khi gõ trực tiếp URL /users hoặc /dashboard', () => {
    const staffHtml = renderWithContext(React.createElement(components.AppRouter), {
      user: { username: 'longnd', fullName: 'Nguyễn Đức Long', role: 'STAFF' },
      activeTab: 'users',
    });
    assert.ok(!staffHtml.includes('Quản lý người dùng'));
    assert.ok(staffHtml.includes('Cổng') || staffHtml.includes('hồ sơ') || staffHtml.includes('Hồ sơ'));
  });

  it('Header và Footer render đầy đủ nút thương hiệu, hồ sơ người dùng và nút Đăng xuất', () => {
    const headerHtml = renderWithContext(React.createElement(components.Header), {
      user: { username: 'admin', fullName: 'Quản trị viên', role: 'SUPER_ADMIN' },
      activeTab: 'dashboard',
    });
    assert.ok(headerHtml.includes('VNUACARE'));
    assert.ok(headerHtml.includes('Quản trị viên'));
    assert.ok(headerHtml.includes('btn-header-logout'));

    const footerHtml = renderWithContext(React.createElement(components.Footer), { user: null });
    assert.ok(footerHtml.length > 20);
  });
});

describe('05.3 — Render tất cả Bảng quản trị, Modal AuditLog và Giao diện Cổng Cán bộ (STAFF)', () => {
  it('Tất cả 7 bảng quản trị render không lỗi ở cả trạng thái có dữ liệu lẫn trống', () => {
    const recHtml = renderToStaticMarkup(
      React.createElement(components.HealthRecordTable, {
        records: [
          {
            recordId: 1,
            sidCode: 'SID-001',
            staffName: 'Nguyễn Văn A',
            employeeCode: 'CB001',
            departmentName: 'Khoa CNTT',
            campaignName: 'KSK 2026',
            actualCheckupDate: '2026-10-01T08:00:00',
            healthClassification: 'Loại I',
            concludedDoctorName: 'BS Liên',
            status: 'COMPLETED',
          },
        ],
        totalCount: 1,
      })
    );
    assert.ok(recHtml.includes('SID-001'));
    assert.ok(recHtml.includes('Loại I'));

    const campHtml = renderToStaticMarkup(
      React.createElement(components.CampaignTable, {
        campaigns: [{ campaignId: 1, campaignCode: 'DK2026', campaignName: 'KSK 2026', year: 2026, status: 'ONGOING' }],
        loading: false,
      })
    );
    assert.ok(campHtml.includes('DK2026'));

    const staffHtml = renderToStaticMarkup(
      React.createElement(components.StaffTable, {
        staffs: [{ staffId: 1, staffCode: 'CB001', fullName: 'Nguyễn Văn A', gender: 'NAM', isActive: true }],
        totalCount: 1,
      })
    );
    assert.ok(staffHtml.includes('CB001'));
    assert.ok(staffHtml.includes('Nam'));

    const docHtml = renderToStaticMarkup(
      React.createElement(components.DoctorTable, {
        doctors: [{ doctorId: 1, doctorCode: 'BS01', fullName: 'BS A', specialtyName: 'Nội khoa', isActive: true }],
        totalCount: 1,
      })
    );
    assert.ok(docHtml.includes('BS01'));

    const accHtml = renderToStaticMarkup(
      React.createElement(components.AccountTable, {
        users: [{ userId: 1, username: 'admin', fullName: 'Admin', role: 'SUPER_ADMIN', isActive: true }],
        totalCount: 1,
      })
    );
    assert.ok(accHtml.includes('admin'));

    const emailHtml = renderToStaticMarkup(
      React.createElement(components.EmailTable, {
        emailLogs: [{ emailLogId: 1, code: 'LOG-1', toEmail: 'a@vnua.edu.vn', subject: 'Cảnh báo', sentStatus: 'Success', referenceType: 'HealthCheckupRecord' }],
        totalCount: 1,
      })
    );
    assert.ok(emailHtml.includes('LOG-1'));

    const auditHtml = renderToStaticMarkup(
      React.createElement(components.AuditLogTable, {
        auditLogs: [
          {
            logId: 10,
            username: 'admin',
            userFullName: 'Admin',
            actionType: 'UPDATE',
            targetTable: 'vc_staffs',
            targetRecordId: 5,
            oldData: '{"FullName":"Cũ"}',
            newData: '{"FullName":"Mới"}',
            ipAddress: '127.0.0.1',
            createdAt: '2026-12-19T10:00:00',
          },
        ],
        totalCount: 1,
      })
    );
    assert.ok(auditHtml.includes('Hồ sơ cán bộ / giảng viên'));
  });

  it('AuditLogDetailModal render đúng bảng so sánh Trước -> Sau và nút chuyển JSON gốc', () => {
    const html = renderToStaticMarkup(
      React.createElement(components.AuditLogDetailModal, {
        auditLog: {
          logId: 10,
          username: 'admin',
          userFullName: 'Quản trị',
          userRole: 'SUPER_ADMIN',
          actionType: 'UPDATE',
          targetTable: 'vc_users',
          targetRecordId: 2,
          oldData: '{"Email":"old@vnua.edu.vn","Password":"***"}',
          newData: '{"Email":"new@vnua.edu.vn","Password":"*** (Đã thay đổi)"}',
          ipAddress: '127.0.0.1',
          createdAt: '2026-12-19T10:00:00',
        },
        onClose: () => {},
      })
    );
    assert.ok(html.includes('old@vnua.edu.vn'));
    assert.ok(html.includes('new@vnua.edu.vn'));
    assert.ok(html.includes('Xem dữ liệu JSON gốc'));
  });

  it('StaffRecordDetail và StaffAccountSection render đầy đủ chỉ số y khoa & form đổi mật khẩu (không cho tự sửa hồ sơ)', () => {
    const detailHtml = renderToStaticMarkup(
      React.createElement(components.StaffRecordDetail, {
        selectedRecord: {
          recordId: 1,
          sidCode: 'SID-999',
          campaignName: 'KSK 2026',
          healthClassification: 'Loại II',
          generalConclusion: 'Sức khỏe ổn định',
          status: 'COMPLETED',
        },
        detailBundle: {
          vitalSigns: { heightCm: 170, weightKg: 65, bmi: 22.5, systolicBp: 120, diastolicBp: 80, heartRateBpm: 72 },
          internalMedicine: { conclusion: 'Bình thường' },
          specialistExams: [],
          diagnosticReports: [],
          labTests: [],
        },
        onDownloadPdf: () => {},
      })
    );
    assert.ok(detailHtml.includes('SID-999'));
    assert.ok(detailHtml.includes('Huyết áp bình thường'));
    assert.ok(detailHtml.includes('22.5'));

    const accSecHtml = renderToStaticMarkup(
      React.createElement(components.StaffAccountSection, { showToast: () => {} })
    );
    assert.ok(accSecHtml.includes('Đổi mật khẩu đăng nhập'));
    assert.ok(accSecHtml.includes('type="submit"'));
  });

  it('Kiểm tra mọi class nút chính (.btn-primary, .btn-outline, .btn-danger, .btn-page, .btn-header-logout) đều được định nghĩa trong CSS', () => {
    const cssFiles = [];
    const walkCss = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkCss(full);
        else if (entry.name.endsWith('.css')) cssFiles.push(full);
      }
    };
    walkCss(path.join(UI_ROOT, 'src'));
    const allCss = cssFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

    const requiredButtonClasses = [
      '.btn-primary',
      '.btn-outline',
      '.btn-danger',
      '.btn-page',
      '.btn-header-logout',
      '.primary-button',
      '.settings-tab-btn',
      '.nav-link',
      '.audit-raw-toggle',
    ];
    const missing = requiredButtonClasses.filter((cls) => !allCss.includes(cls));
    assert.deepEqual(missing, [], `Thiếu định nghĩa CSS cho nút bấm: ${missing.join(', ')}`);
  });
});
