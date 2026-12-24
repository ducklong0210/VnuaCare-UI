//
// BỘ TEST 02: Kiểm thử Hợp đồng API (Frontend <-> Backend), CSDL/AuditLog và Rà soát toàn bộ nút Button/Form UI
// Chạy bằng: node --test tests/02-contract-and-ui-buttons.test.mjs
//

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { UI_ROOT, API_ROOT } from './helpers/viteTestLoader.mjs';

// Đệ quy lấy toàn bộ danh sách file theo đuôi mở rộng
function listFiles(dir, exts) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

// Chuẩn hóa đường dẫn URL về dạng mẫu /api/v1/.../{param} để so khớp FE và BE
function normalizeRouteTemplate(rawPath) {
  return rawPath
    .split('?')[0]
    .replace(/\$\{[^}]+\}/g, '{param}')
    .replace(/\{[^}]+\}/g, '{param}')
    .replace(/\/+/g, '/')
    .replace(/\/$/, '')
    .toLowerCase();
}

// Trích xuất toàn bộ endpoint [HttpGet/Post/Put/Delete] từ 14 Controller C# của VnuaCare-API
function extractBackendEndpoints() {
  const controllerDir = path.join(API_ROOT, 'VnuaCare.API', 'Controllers');
  const files = listFiles(controllerDir, ['.cs']);
  const endpoints = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const relFile = path.relative(API_ROOT, file);

    // Lấy [Route("api/v1/...")] ở cấp class (bỏ qua comment inline trên các attribute)
    const strippedContent = content.replace(/\/\/[^\r\n]*/g, '');
    const classRouteMatch = strippedContent.match(/\[Route\("([^"]+)"\)\]\s*(?:\[[^\]]+\]\s*)*public\s+class\s+(\w+)/);
    const controllerBase = classRouteMatch ? `/${classRouteMatch[1]}` : '';
    const controllerName = classRouteMatch ? classRouteMatch[2] : path.basename(file, '.cs');

    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Khớp [HttpGet], [HttpGet("path")], [HttpGet, Route("path")], [HttpPost("add")], ...
      const httpMatch = line.match(/\[Http(Get|Post|Put|Delete|Patch)(?:\("([^"]*)"\))?(?:,\s*Route\("([^"]*)"\))?\]/i);
      if (!httpMatch) continue;

      const method = httpMatch[1].toUpperCase();
      let actionRoute = httpMatch[2] ?? httpMatch[3] ?? '';

      // Nếu [Route("...")] nằm trên dòng kế tiếp
      if (!actionRoute && i + 1 < lines.length) {
        const nextRoute = lines[i + 1].match(/\[Route\("([^"]*)"\)\]/);
        if (nextRoute) actionRoute = nextRoute[1];
      }

      const fullPath = actionRoute
        ? actionRoute.startsWith('/')
          ? actionRoute
          : `${controllerBase}/${actionRoute}`
        : controllerBase;

      endpoints.push({
        method,
        rawPath: fullPath,
        normalizedPath: normalizeRouteTemplate(fullPath),
        controller: controllerName,
        file: relFile,
        line: i + 1,
      });
    }
  }

  return endpoints;
}

// Trích xuất toàn bộ đường dẫn khai báo trong src/utils/api-router.js
function extractFrontendRouterEntries() {
  const routerFile = path.join(UI_ROOT, 'src', 'utils', 'api-router.js');
  const content = fs.readFileSync(routerFile, 'utf8');
  const entries = [];
  let currentGroup = '';

  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const groupMatch = line.match(/export\s+const\s+(\w+)\s*=\s*\{/);
    if (groupMatch) {
      currentGroup = groupMatch[1];
      continue;
    }
    const routeMatch = line.match(/^\s*(\w+)\s*:\s*(?:\([^)]*\)\s*=>\s*)?['"`]([^'"`]+)['"`]/);
    if (routeMatch && currentGroup) {
      entries.push({
        group: currentGroup,
        key: routeMatch[1],
        rawPath: routeMatch[2],
        normalizedPath: normalizeRouteTemplate(routeMatch[2]),
        line: i + 1,
      });
    }
  }

  return entries;
}

// ============================================================================
// 1. KIỂM THỬ HỢP ĐỒNG ĐƯỜNG DẪN API (FRONTEND api-router.js <-> BACKEND Controllers)
// ============================================================================
describe('02.1 — Hợp đồng Endpoint API (Frontend api-router.js <-> Backend 14 Controllers)', () => {
  const backendEndpoints = extractBackendEndpoints();
  const frontendRoutes = extractFrontendRouterEntries();

  it('Đọc được đầy đủ toàn bộ endpoint từ 14 Controller của VnuaCare-API', () => {
    assert.ok(backendEndpoints.length >= 50, `Chỉ tìm thấy ${backendEndpoints.length} endpoint ở Backend`);
    assert.ok(frontendRoutes.length >= 45, `Chỉ tìm thấy ${frontendRoutes.length} route ở api-router.js`);
  });

  it('Mọi đường dẫn khai báo trong src/utils/api-router.js đều phải tồn tại thật trên Backend Controller', () => {
    const backendPathSet = new Set(backendEndpoints.map((e) => e.normalizedPath));
    const missingOnBackend = frontendRoutes.filter((r) => !backendPathSet.has(r.normalizedPath));

    assert.deepEqual(
      missingOnBackend.map((r) => `${r.group}.${r.key} -> ${r.rawPath} (line ${r.line})`),
      [],
      `Phát hiện ${missingOnBackend.length} đường dẫn chết trong api-router.js không tồn tại ở Backend Controller`
    );
  });

  it('Mọi hàm gọi API trong src/api/*.js đều khớp đúng HTTP Method (GET/POST/PUT/DELETE) với Backend', () => {
    const apiDir = path.join(UI_ROOT, 'src', 'api');
    const apiFiles = listFiles(apiDir, ['.js']);
    const routerLookup = new Map(frontendRoutes.map((r) => [`${r.group}.${r.key}`, r]));
    const backendMethodPathSet = new Set(backendEndpoints.map((e) => `${e.method} ${e.normalizedPath}`));
    const mismatches = [];

    for (const file of apiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const relFile = path.relative(UI_ROOT, file);

      // Kiểm tra apiGetOptional(router.key(...)) -> luôn là GET
      const getOptRegex = /apiGetOptional\(\s*(?:`\$\{)?(\w+\.\w+)/g;
      let match;
      while ((match = getOptRegex.exec(content)) !== null) {
        const ref = match[1];
        const route = routerLookup.get(ref);
        if (route && !backendMethodPathSet.has(`GET ${route.normalizedPath}`)) {
          mismatches.push(`${relFile}: GET ${ref} (${route.rawPath}) không khớp Backend`);
        }
      }

      // Kiểm tra apiRequest(router.key..., { method: METHODS.XXX })
      const reqRegex = /apiRequest\(\s*(?:`\$\{)?(\w+\.\w+)[\s\S]{0,220}?method:\s*METHODS\.(\w+)/g;
      while ((match = reqRegex.exec(content)) !== null) {
        const ref = match[1];
        const method = match[2].toUpperCase();
        const route = routerLookup.get(ref);
        if (route && !backendMethodPathSet.has(`${method} ${route.normalizedPath}`)) {
          mismatches.push(`${relFile}: ${method} ${ref} (${route.rawPath}) không khớp Backend`);
        }
      }
    }

    assert.deepEqual(mismatches, [], `Phát hiện lệch HTTP Method/Route giữa src/api/*.js và Backend`);
  });

  it('Kiểm tra các route trong api-router.js có bị khai báo thừa mà không có file nào sử dụng', () => {
    const srcFiles = listFiles(path.join(UI_ROOT, 'src'), ['.js', '.jsx']).filter(
      (f) => !f.endsWith('api-router.js')
    );
    const allSrcText = srcFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

    const unusedRoutes = frontendRoutes.filter((r) => !allSrcText.includes(`${r.group}.${r.key}`));
    assert.deepEqual(
      unusedRoutes.map((r) => `${r.group}.${r.key} (${r.rawPath})`),
      [],
      `Có ${unusedRoutes.length} route khai báo trong api-router.js nhưng chưa hề được gọi trên Frontend`
    );
  });
});

// ============================================================================
// 2. KIỂM THỬ HỢP ĐỒNG DỮ LIỆU (DTO, AuditLog, Avatar, Giới tính, Auth)
// ============================================================================
describe('02.2 — Hợp đồng DTO, AuditLog, Tài nguyên tĩnh & Xác thực', () => {
  it('Tất cả ảnh AVATAR_PRESETS trong src/utils/index.js đều tồn tại thực tế trong public/', () => {
    const indexContent = fs.readFileSync(path.join(UI_ROOT, 'src', 'utils', 'index.js'), 'utf8');
    const urlMatches = [...indexContent.matchAll(/url:\s*['"](\/avatars\/[^'"]+)['"]/g)];
    assert.ok(urlMatches.length >= 6, 'Phải có ít nhất 6 ảnh đại diện mẫu');

    const missingFiles = [];
    for (const m of urlMatches) {
      const diskPath = path.join(UI_ROOT, 'public', m[1].replace(/^\//, ''));
      if (!fs.existsSync(diskPath)) {
        missingFiles.push(m[1]);
      }
    }
    assert.deepEqual(missingFiles, [], `Ảnh AVATAR_PRESETS bị thiếu file trong public/: ${missingFiles.join(', ')}`);
  });

  it('Tất cả bảng trong AUDIT_TARGET_TABLES (UI) đều được phép ghi log bởi AuditLogSaveChangesInterceptor (BE)', () => {
    const indexContent = fs.readFileSync(path.join(UI_ROOT, 'src', 'utils', 'index.js'), 'utf8');
    const interceptorContent = fs.readFileSync(
      path.join(API_ROOT, 'VnuaCare.Data', 'Systems', 'Interceptors', 'AuditLogSaveChangesInterceptor.cs'),
      'utf8'
    );

    const uiTables = [...indexContent.matchAll(/\{\s*value:\s*'(vc_[^']+)'/g)].map((m) => m[1]);
    const excludedBlock = interceptorContent.match(/ExcludedAuditTables[\s\S]*?\{([\s\S]*?)\};/);
    const excludedTables = excludedBlock
      ? [...excludedBlock[1].matchAll(/"(vc_[^"]+)"/g)].map((m) => m[1].toLowerCase())
      : [];

    const contradicted = uiTables.filter((t) => excludedTables.includes(t.toLowerCase()));
    assert.deepEqual(
      contradicted,
      [],
      `Lệch cấu hình AuditLog: UI cho phép lọc bảng [${contradicted.join(', ')}] nhưng Backend AuditLogSaveChangesInterceptor loại trừ không ghi log bảng này!`
    );
  });

  it('Settings.jsx không được đọc sai tên trường DTO staffProfile.employeeCode (Backend StaffModel trả về staffCode)', () => {
    const settingsPath = path.join(UI_ROOT, 'src', 'components', 'Admin', 'SettingManagement', 'Settings.jsx');
    const settingsContent = fs.readFileSync(settingsPath, 'utf8');
    const staffModelContent = fs.readFileSync(
      path.join(API_ROOT, 'VnuaCare.Business', 'Business', 'Staffs', 'StaffModel.cs'),
      'utf8'
    );

    const hasEmployeeCodeOnDto = /\bEmployeeCode\b/.test(staffModelContent);
    const settingsReadsEmployeeCode = /staffProfile\.employeeCode\b/.test(settingsContent);

    assert.ok(
      !(settingsReadsEmployeeCode && !hasEmployeeCodeOnDto),
      'Settings.jsx đọc profileInfo.staffProfile.employeeCode nhưng StaffModel.cs trả về StaffCode (staffCode) -> luôn hiển thị "—"'
    );
  });

  it('AuthProvider.logout phải gọi API đăng xuất lên Backend để hủy RefreshToken trong SQL Server', () => {
    const authProviderContent = fs.readFileSync(
      path.join(UI_ROOT, 'src', 'core', 'contexts', 'AuthProvider.jsx'),
      'utf8'
    );
    const callsLogoutApi = /authorizationRouter\.logout|\/api\/v1\/authorization\/logout|logoutRequest/.test(
      authProviderContent
    );
    assert.ok(
      callsLogoutApi,
      'AuthProvider.jsx chỉ xóa localStorage/sessionStorage mà KHÔNG gọi POST /api/v1/authorization/logout để hủy RefreshToken trên SQL Server'
    );
  });

  it('Tất cả component sử dụng StaffAccountSection / Settings có đồng nhất đọc staffCode và chuẩn giới tính', () => {
    const settingsContent = fs.readFileSync(
      path.join(UI_ROOT, 'src', 'components', 'Admin', 'SettingManagement', 'Settings.jsx'),
      'utf8'
    );
    assert.ok(
      !settingsContent.includes("gender: 'Nam'"),
      "Settings.jsx vẫn khởi tạo mặc định gender: 'Nam' trong khi SearchStaffList/StaffDetail đã đổi sang chuẩn DB 'NAM' | 'NU' | 'KHAC'"
    );
  });
});

// ============================================================================
// 3. RÀ SOÁT TĨNH TOÀN BỘ NÚT BUTTON, FORM, ĐIỀU HƯỚNG TRÊN GIAO DIỆN (.jsx)
// ============================================================================
// Trích xuất tất cả thẻ mở <button ...> xử lý đúng dấu ngoặc nhọn JSX chứa arrow function (=>)
function extractButtonOpenTags(content) {
  const tags = [];
  const startRegex = /<button\b/g;
  let match;

  while ((match = startRegex.exec(content)) !== null) {
    const startIdx = match.index;
    let i = startIdx + match[0].length;
    let braceDepth = 0;
    let quote = null;

    while (i < content.length) {
      const ch = content[i];
      if (quote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
      } else if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (ch === '>' && braceDepth === 0) {
        const attrs = content.slice(startIdx + match[0].length, i);
        const lineNum = content.slice(0, startIdx).split(/\r?\n/).length;
        tags.push({ attrs, lineNum });
        break;
      }
      i++;
    }
  }

  return tags;
}

describe('02.3 — Rà soát toàn bộ nút <button>, <form> và điều hướng navigate() trên tất cả file JSX', () => {
  const jsxFiles = listFiles(path.join(UI_ROOT, 'src'), ['.jsx']);

  it('Quét toàn bộ <button> trong tất cả file JSX: mọi nút phải có type rõ ràng (tránh nút phụ trong <form> vô tình submit)', () => {
    const missingTypeInForm = [];
    const missingTypeAnywhere = [];

    for (const file of jsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const relFile = path.relative(UI_ROOT, file);
      const hasForm = /<form[\s>]/.test(content);

      for (const { attrs, lineNum } of extractButtonOpenTags(content)) {
        const hasType = /\btype\s*=\s*(?:["'](?:button|submit|reset)["']|\{)/.test(attrs);
        if (!hasType) {
          const item = `${relFile}:${lineNum}`;
          missingTypeAnywhere.push(item);
          if (hasForm) {
            missingTypeInForm.push(item);
          }
        }
      }
    }

    assert.deepEqual(
      missingTypeInForm,
      [],
      `Phát hiện ${missingTypeInForm.length} thẻ <button> nằm trong file có <form> nhưng thiếu thuộc tính type="button"/"submit" (bấm vào có thể vô tình gửi form!): ${missingTypeInForm.join(', ')}`
    );

    assert.deepEqual(
      missingTypeAnywhere,
      [],
      `Phát hiện ${missingTypeAnywhere.length} thẻ <button> thiếu thuộc tính type rõ ràng: ${missingTypeAnywhere.join(', ')}`
    );
  });

  it('Quét toàn bộ <button> không phải type="submit": nút tương tác phải có onClick (không có nút chết)', () => {
    const deadButtons = [];

    for (const file of jsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const relFile = path.relative(UI_ROOT, file);

      for (const { attrs, lineNum } of extractButtonOpenTags(content)) {
        const isSubmit = /\btype\s*=\s*["']submit["']/.test(attrs);
        const isReset = /\btype\s*=\s*["']reset["']/.test(attrs);
        const hasClick = /\bonClick\s*=|\{\.\.\./.test(attrs);
        const isDisabledStatic = /\bdisabled\b(?!\s*=)/.test(attrs);

        if (!isSubmit && !isReset && !hasClick && !isDisabledStatic) {
          deadButtons.push(`${relFile}:${lineNum}`);
        }
      }
    }

    assert.deepEqual(
      deadButtons,
      [],
      `Phát hiện nút <button> không phải submit và không gắn onClick (nút chết): ${deadButtons.join(', ')}`
    );
  });

  it('Mọi lời gọi navigate("...") trong toàn bộ JSX phải trỏ tới tab hợp lệ được AppRouter.jsx xử lý', () => {
    const appRouterContent = fs.readFileSync(path.join(UI_ROOT, 'src', 'app', 'AppRouter.jsx'), 'utf8');
    const validTabs = new Set(['home', 'login', 'staff-portal', 'dashboard']);
    for (const m of appRouterContent.matchAll(/case\s+'([^']+)'/g)) {
      validTabs.add(m[1]);
    }

    const invalidNavCalls = [];
    for (const file of jsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const relFile = path.relative(UI_ROOT, file);
      for (const m of content.matchAll(/\bnavigate\(\s*['"]([^'"]+)['"]\s*\)/g)) {
        const target = m[1];
        if (!validTabs.has(target)) {
          const lineNum = content.slice(0, m.index).split(/\r?\n/).length;
          invalidNavCalls.push(`${relFile}:${lineNum} -> navigate('${target}')`);
        }
      }
    }

    assert.deepEqual(
      invalidNavCalls,
      [],
      `Phát hiện điều hướng tới route không tồn tại trong AppRouter: ${invalidNavCalls.join(', ')}`
    );
  });

  it('Kiểm tra toàn bộ thẻ <a href="#"> hoặc liên kết rỗng có thể làm nhảy trang khi bấm', () => {
    const badAnchors = [];
    for (const file of jsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const relFile = path.relative(UI_ROOT, file);
      for (const m of content.matchAll(/<a\b([^>]*)>/gs)) {
        const attrs = m[1];
        if (/href\s*=\s*["']#["']/.test(attrs) && !/onClick/.test(attrs)) {
          const lineNum = content.slice(0, m.index).split(/\r?\n/).length;
          badAnchors.push(`${relFile}:${lineNum}`);
        }
      }
    }

    assert.deepEqual(badAnchors, [], `Phát hiện thẻ <a href="#"> không có onClick: ${badAnchors.join(', ')}`);
  });

  it('Kiểm tra nút CTA cuối Trang chủ (HomePage.jsx) điều hướng đúng với vai trò STAFF', () => {
    const homeContent = fs.readFileSync(path.join(UI_ROOT, 'src', 'pages', 'home', 'HomePage.jsx'), 'utf8');
    // Tìm các chỗ navigate('dashboard') cứng mà không xét isStaff
    const lines = homeContent.split(/\r?\n/);
    const hardcodedDashboard = [];
    lines.forEach((line, idx) => {
      if (line.includes("navigate('dashboard')") && !line.includes('isStaff') && !line.includes('staff-portal')) {
        hardcodedDashboard.push(`HomePage.jsx:${idx + 1}: ${line.trim()}`);
      }
    });
    assert.deepEqual(
      hardcodedDashboard,
      [],
      `HomePage.jsx có nút điều hướng cứng về 'dashboard' bỏ qua vai trò STAFF: ${hardcodedDashboard.join('; ')}`
    );
  });

  it('Kiểm tra không còn lỗi lưu lần 2 ở VitalSignsTab và InternalMedicineTab (phải giữ lại ID sau khi tạo mới)', () => {
    const vitalContent = fs.readFileSync(
      path.join(UI_ROOT, 'src', 'components', 'Admin', 'HealthRecordManagement', 'tabs', 'VitalSignsTab.jsx'),
      'utf8'
    );
    const internalContent = fs.readFileSync(
      path.join(UI_ROOT, 'src', 'components', 'Admin', 'HealthRecordManagement', 'tabs', 'InternalMedicineTab.jsx'),
      'utf8'
    );

    // Sau createVitalSignsApi, component nên tải lại dữ liệu (getVitalSignsApi) hoặc cập nhật vitalSignId
    const vitalReloadsAfterCreate =
      /createVitalSignsApi[\s\S]{0,400}(getVitalSignsApi|vitalSignId|loadVitalSigns|fetchVitalSigns)/.test(vitalContent);
    const internalReloadsAfterCreate =
      /createInternalMedicineExamApi[\s\S]{0,400}(getInternalMedicineApi|internalExamId|loadInternal|fetchInternal)/.test(
        internalContent
      );

    assert.ok(
      vitalReloadsAfterCreate,
      'VitalSignsTab.jsx không nạp lại vitalSignId sau khi tạo mới -> bấm Lưu lần 2 ngay sẽ gọi nhầm POST tạo trùng!'
    );
    assert.ok(
      internalReloadsAfterCreate,
      'InternalMedicineTab.jsx không nạp lại internalExamId sau khi tạo mới -> bấm Lưu lần 2 ngay sẽ gọi nhầm POST tạo trùng!'
    );
  });
});
