//
// BỘ TEST 04: Kiểm thử rà soát Bảo mật & Logic mã nguồn Backend (VnuaCare-API)
// Kiểm tra các lỗi khó kích hoạt bằng HTTP thuần mà không làm hỏng DB thật (log mật khẩu rõ, RefreshToken hết hạn/tài khoản khóa, TTL Cache, Docker)
// Chạy bằng: node --test tests/04-backend-security-and-code-audit.test.mjs
//

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { API_ROOT } from './helpers/viteTestLoader.mjs';

function readApiFile(...segments) {
  return fs.readFileSync(path.join(API_ROOT, ...segments), 'utf8');
}

describe('04.1 — Bảo mật xác thực, mật khẩu và vòng đời phiên đăng nhập (VnuaCare-API)', () => {
  it('CreateUserCommand không được ghi mật khẩu dạng chữ rõ (JsonSerializer.Serialize(model)) ra Serilog', () => {
    const content = readApiFile(
      'VnuaCare.Business',
      'Business',
      'Users',
      'UserCommands',
      'CreateUserCommand.cs'
    );
    const logsFullModel = /Log\.\w+\([^)]*JsonSerializer\.Serialize\(\s*model\s*\)/.test(content);
    assert.equal(
      logsFullModel,
      false,
      'CreateUserCommand.cs:51 đang gọi Log.Information(... + JsonSerializer.Serialize(model)) làm lộ mật khẩu dạng chữ rõ (plaintext Password) vào file log server!'
    );
  });

  it('RefreshTokenCommand phải kiểm tra tài khoản còn hoạt động (IsActive) và hạn dùng RefreshTokenExpiryTime', () => {
    const content = readApiFile(
      'VnuaCare.Business',
      'Business',
      'Authorizations',
      'AuthorizationCommands',
      'RefreshTokenCommand.cs'
    );
    const checksIsActive = /user\.IsActive/.test(content);
    const checksExpiry = /RefreshTokenExpiryTime(?:\.Value)?\s*(<=|<|>|>=)/.test(content);

    assert.ok(
      checksIsActive,
      'RefreshTokenCommand.cs:47 KHÔNG kiểm tra user.IsActive -> tài khoản đã bị khóa vẫn có thể làm mới Access Token!'
    );
    assert.ok(
      checksExpiry,
      'RefreshTokenCommand.cs:47 KHÔNG kiểm tra user.RefreshTokenExpiryTime -> Refresh Token hết hạn 7 ngày vẫn sống vô thời hạn!'
    );
  });

  it('RefreshTokenCommand phải tạo lại Claims từ Role mới nhất trong DB (tránh giữ Role cũ sau khi bị hạ quyền)', () => {
    const content = readApiFile(
      'VnuaCare.Business',
      'Business',
      'Authorizations',
      'AuthorizationCommands',
      'RefreshTokenCommand.cs'
    );
    const reusesOldClaims = /GenerateAccessToken\(\s*principal\.Claims\s*\)/.test(content);
    assert.equal(
      reusesOldClaims,
      false,
      'RefreshTokenCommand.cs:53 tái sử dụng principal.Claims cũ từ token hết hạn -> nếu tài khoản bị đổi/hạ Role trong DB thì token mới vẫn giữ quyền cũ!'
    );
  });

  it('DeleteStaffCommand, DeleteDoctorCommand và UpdateUserCommand phải hủy RefreshToken & xóa Cache User khi khóa tài khoản', () => {
    const delStaff = readApiFile('VnuaCare.Business', 'Business', 'Staffs', 'StaffCommands', 'DeleteStaffCommand.cs');
    const delDoctor = readApiFile('VnuaCare.Business', 'Business', 'Doctors', 'DoctorCommands', 'DeleteDoctorCommand.cs');
    const updUser = readApiFile('VnuaCare.Business', 'Business', 'Users', 'UserCommands', 'UpdateUserCommand.cs');

    const issues = [];
    if (!/RefreshToken\s*=\s*null/.test(delStaff)) {
      issues.push('DeleteStaffCommand.cs khóa IsActive=false nhưng không xóa RefreshToken=null');
    }
    if (!/UserConstant\.BuildCacheKey/.test(delStaff)) {
      issues.push('DeleteStaffCommand.cs không xóa Cache UserConstant');
    }
    if (!/RefreshToken\s*=\s*null/.test(delDoctor)) {
      issues.push('DeleteDoctorCommand.cs khóa IsActive=false nhưng không xóa RefreshToken=null');
    }
    if (!/UserConstant\.BuildCacheKey/.test(delDoctor)) {
      issues.push('DeleteDoctorCommand.cs không xóa Cache UserConstant');
    }
    if (!/RefreshToken\s*=\s*null/.test(updUser)) {
      issues.push('UpdateUserCommand.cs không xóa RefreshToken=null khi khóa tài khoản (IsActive=false) hoặc đổi Role');
    }

    assert.deepEqual(issues, [], issues.join(' | '));
  });

  it('DeleteDoctorCommand có thông báo lỗi tiếng Việt đúng nghiệp vụ Bác sĩ (không copy-paste từ Cán bộ / tiếng Anh)', () => {
    const delDoctor = readApiFile('VnuaCare.Business', 'Business', 'Doctors', 'DoctorCommands', 'DeleteDoctorCommand.cs');
    const badMsgs = [];
    if (delDoctor.includes('xóa cán bộ')) badMsgs.push('Chứa thông báo copy-paste "Bạn không có quyền xóa cán bộ."');
    if (delDoctor.includes('"doctor not found"')) badMsgs.push('Chứa thông báo tiếng Anh thô "doctor not found"');
    assert.deepEqual(badMsgs, [], `DeleteDoctorCommand.cs có lỗi thông báo: ${badMsgs.join('; ')}`);
  });

  it('AuthorizationModel không có lỗi chính tả trong thông báo Validation tiếng Việt', () => {
    const authModel = readApiFile('VnuaCare.Business', 'Business', 'Authorizations', 'AuthorizationModel.cs');
    const typos = [];
    if (authModel.includes('đưụoc')) typos.push('"đưụoc" (line 13)');
    if (authModel.includes('dđược')) typos.push('"dđược" (line 15)');
    assert.deepEqual(typos, [], `AuthorizationModel.cs có lỗi gõ sai chính tả tiếng Việt hiển thị cho người dùng: ${typos.join(', ')}`);
  });
});

describe('04.2 — Dịch vụ Cache (InMemoryCacheService) và Cấu hình triển khai Docker', () => {
  it('InMemoryCacheService phải áp dụng tham số DistributedCacheEntryOptions (options) khi gọi Set/GetOrCreate', () => {
    const cacheSvc = readApiFile('VnuaCare.Business', 'Services', 'CacheService', 'InMemoryCacheService.cs');
    const buildFnMatch = cacheSvc.match(/private\s+MemoryCacheEntryOptions\s+BuildEntryOptions\(([^)]*)\)/);
    assert.ok(buildFnMatch, 'Không tìm thấy hàm BuildEntryOptions');
    assert.ok(
      /options/i.test(buildFnMatch[1]),
      'InMemoryCacheService.cs:44 hàm BuildEntryOptions(string key) KHÔNG nhận và bỏ qua hoàn toàn tham số DistributedCacheEntryOptions options (mọi TTL tùy chỉnh truyền vào Set/GetOrCreate đều bị bỏ qua!)'
    );
  });

  it('docker-compose.yml hoặc Dockerfile cần bật DisableHttpsRedirection=true khi chạy HTTP 5049 sau Cloudflare Tunnel', () => {
    const compose = readApiFile('docker-compose.yml');
    const dockerfile = readApiFile('Dockerfile');
    const hasFlag =
      /DisableHttpsRedirection/.test(compose) || /DisableHttpsRedirection/.test(dockerfile);
    assert.ok(
      hasFlag,
      'docker-compose.yml và Dockerfile chạy Production trên cổng HTTP 5049 sau Cloudflare Tunnel nhưng thiếu biến môi trường DisableHttpsRedirection=true'
    );
  });
});
