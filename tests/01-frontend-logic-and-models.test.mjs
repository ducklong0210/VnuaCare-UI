//
// BỘ TEST 01: Kiểm thử tự động Logic xử lý, Domain Models, HttpClient và tầng API Frontend
// Chạy bằng: node --test tests/01-frontend-logic-and-models.test.mjs
//

import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createViteTestRunner, installBrowserMocks } from './helpers/viteTestLoader.mjs';

let vite;
let browserMocks;
let helpers;
let constants;
let DiagnosticReportModule;
let LabTestModule;
let SpecialistExamModule;
let httpClient;
let authApi;
let diagnosticReportApi;
let diagnosticReportServiceModule;
let vitalSignsApi;

const originalFetch = globalThis.fetch;

before(async () => {
  browserMocks = installBrowserMocks();
  vite = await createViteTestRunner();
  helpers = await vite.load('/src/utils/helpers.js');
  constants = await vite.load('/src/utils/index.js');
  DiagnosticReportModule = await vite.load('/src/models/DiagnosticReport.js');
  LabTestModule = await vite.load('/src/models/LabTest.js');
  SpecialistExamModule = await vite.load('/src/models/SpecialistExam.js');
  httpClient = await vite.load('/src/api/httpClient.js');
  authApi = await vite.load('/src/api/authApi.js');
  diagnosticReportApi = await vite.load('/src/api/diagnosticReportApi.js');
  diagnosticReportServiceModule = await vite.load('/src/services/admin/DiagnosticReportService.js');
  vitalSignsApi = await vite.load('/src/api/vitalSignsApi.js');
});

after(async () => {
  globalThis.fetch = originalFetch;
  if (vite) {
    await vite.close();
  }
});

beforeEach(() => {
  browserMocks.reset();
  globalThis.fetch = originalFetch;
});

// ============================================================================
// 1. KIỂM THỬ src/utils/helpers.js (Định dạng ngày, BMI, Huyết áp, Xếp loại, Giới tính)
// ============================================================================
describe('01.1 — Logic tiện ích y tế & định dạng (src/utils/helpers.js)', () => {
  it('formatDate xử lý đúng ngày hợp lệ, có giờ, rỗng và ngày mặc định 0001-01-01', () => {
    assert.equal(helpers.formatDate(null), '—');
    assert.equal(helpers.formatDate(''), '—');
    assert.equal(helpers.formatDate('0001-01-01T00:00:00'), '—');
    assert.equal(helpers.formatDate('invalid-date'), '—');
    assert.equal(helpers.formatDate('2026-05-09T14:05:00'), '09/05/2026');
    assert.equal(helpers.formatDate('2026-05-09T14:05:00', true), '09/05/2026 14:05');
  });

  it('toDateInputValue chuyển đổi ngày sang YYYY-MM-DD an toàn', () => {
    assert.equal(helpers.toDateInputValue(''), '');
    assert.equal(helpers.toDateInputValue('0001-01-01T00:00:00'), '');
    assert.equal(helpers.toDateInputValue('2026-03-07T08:30:00'), '2026-03-07');
  });

  it('evaluateBmi phân loại đúng 4 ngưỡng chuẩn WHO châu Á và giá trị biên', () => {
    assert.equal(helpers.evaluateBmi(null), null);
    assert.equal(helpers.evaluateBmi(''), null);
    assert.equal(helpers.evaluateBmi('abc'), null);
    assert.equal(helpers.evaluateBmi(18.4).tone, 'warning');
    assert.equal(helpers.evaluateBmi(18.5).tone, 'success');
    assert.equal(helpers.evaluateBmi(22.9).tone, 'success');
    assert.equal(helpers.evaluateBmi(23.0).tone, 'warning');
    assert.equal(helpers.evaluateBmi(24.9).tone, 'warning');
    assert.equal(helpers.evaluateBmi(25.0).tone, 'danger');
  });

  it('evaluateBloodPressure phân loại đúng đủ 7 mức chuẩn Bộ Y tế + Huyết áp thấp', () => {
    assert.equal(helpers.evaluateBloodPressure(0, 80), null);
    assert.equal(helpers.evaluateBloodPressure(120, 0), null);
    assert.equal(helpers.evaluateBloodPressure(85, 55).text, 'Huyết áp thấp');
    assert.equal(helpers.evaluateBloodPressure(115, 75).text, 'Huyết áp tối ưu');
    assert.equal(helpers.evaluateBloodPressure(125, 82).text, 'Huyết áp bình thường');
    assert.equal(helpers.evaluateBloodPressure(135, 87).text, 'Bình thường cao (Tiền tăng huyết áp)');
    assert.equal(helpers.evaluateBloodPressure(145, 95).text, 'Tăng huyết áp độ 1');
    assert.equal(helpers.evaluateBloodPressure(165, 105).text, 'Tăng huyết áp độ 2');
    assert.equal(helpers.evaluateBloodPressure(185, 115).text, 'Tăng huyết áp độ 3');
    assert.equal(helpers.evaluateBloodPressure(145, 80).text, 'Tăng huyết áp tâm thu đơn độc (Độ 1)');
    assert.equal(helpers.evaluateBloodPressure(165, 85).text, 'Tăng huyết áp tâm thu đơn độc (Độ 2)');
    assert.equal(helpers.evaluateBloodPressure(185, 85).text, 'Tăng huyết áp tâm thu đơn độc (Độ 3)');
  });

  it('evaluateBloodPressure xử lý đúng biên hạ huyết áp kết hợp (VD: 125/55 hoặc 85/82)', () => {
    // 125/55: tâm thu bình thường nhưng tâm trương tụt < 60
    const lowDia = helpers.evaluateBloodPressure(125, 55);
    assert.ok(lowDia !== null, 'Phải trả về đối tượng đánh giá');
    // Kiểm tra logic thực tế: nhánh sys >= 120 chạy trước nhánh dia < 60 -> có thể che mất cảnh báo tụt HATTr!
    assert.equal(
      lowDia.text,
      'Huyết áp thấp',
      `Phát hiện lỗ hổng biên: 125/55 (tâm trương tụt 55 mmHg) bị đánh giá là "${lowDia.text}" thay vì cảnh báo huyết áp thấp`
    );
  });

  it('getClassificationMeta phân biệt chính xác Loại I, II, III, IV, V (không nhầm tiền tố)', () => {
    assert.equal(helpers.getClassificationMeta('').tone, 'muted');
    assert.equal(helpers.getClassificationMeta('Loại I').tone, 'grade-1');
    assert.equal(helpers.getClassificationMeta('Loại I (Rất khỏe)').tone, 'grade-1');
    assert.equal(helpers.getClassificationMeta('Loại II (Khỏe)').tone, 'grade-2');
    assert.equal(helpers.getClassificationMeta('Loại III (Trung bình)').tone, 'grade-3');
    assert.equal(helpers.getClassificationMeta('Loại IV (Yếu)').tone, 'grade-4');
    assert.equal(helpers.getClassificationMeta('Loại V (Rất yếu)').tone, 'grade-5');
  });

  it('normalizeGenderCode và formatGenderLabel chuẩn hóa đủ tiếng Việt, không dấu và tiếng Anh', () => {
    assert.equal(helpers.normalizeGenderCode('Nam'), 'NAM');
    assert.equal(helpers.normalizeGenderCode('Nữ'), 'NU');
    assert.equal(helpers.normalizeGenderCode('FEMALE'), 'NU');
    assert.equal(helpers.normalizeGenderCode('Khác'), 'KHAC');
    assert.equal(helpers.formatGenderLabel('NAM'), 'Nam');
    assert.equal(helpers.formatGenderLabel('NU'), 'Nữ');
    assert.equal(helpers.formatGenderLabel('KHAC'), 'Khác');
    assert.equal(helpers.formatGenderLabel(''), '—');
  });

  it('getStatusMeta ánh xạ đủ 4 trạng thái hồ sơ khám', () => {
    assert.equal(helpers.getStatusMeta('COMPLETED').tone, 'completed');
    assert.equal(helpers.getStatusMeta('IN_PROGRESS').tone, 'in_progress');
    assert.equal(helpers.getStatusMeta('CANCELLED').tone, 'cancelled');
    assert.equal(helpers.getStatusMeta('PENDING').tone, 'pending');
  });
});

// ============================================================================
// 2. KIỂM THỬ Domain Models (DiagnosticReport, LabTest, SpecialistExam)
// ============================================================================
describe('01.2 — Domain Models (DiagnosticReport, LabTest, SpecialistExam)', () => {
  it('DiagnosticReport.fromApi parse đúng cấu trúc JSON lồng {technique, findings, conclusion}', () => {
    const { DiagnosticReport } = DiagnosticReportModule;
    const dto = {
      reportId: 12,
      recordId: 45,
      modalityType: 'ultrasound',
      examTitle: 'Siêu âm ổ bụng tổng quát',
      techniqueDescription: 'Đầu dò Convex 3.5MHz',
      findingsData: JSON.stringify({
        technique: 'Đầu dò Convex 3.5MHz',
        findings: {
          liver: ['Kích thước bình thường', 'Nhu mô đều'],
          gallbladder: ['Không có sỏi'],
        },
        conclusion: 'Bình thường',
      }),
      conclusion: 'Chưa thấy bất thường',
      readingDoctorId: 3,
      performedAt: '2026-10-15T09:30:00',
    };

    const report = DiagnosticReport.fromApi(dto);
    assert.equal(report.reportId, 12);
    assert.equal(report.modalityType, 'ULTRASOUND');
    assert.equal(report.performedAt, '2026-10-15T09:30');
    assert.equal(report.sections.length, 2);
    assert.equal(report.sections[0].title, 'Gan');
    assert.deepEqual(report.sections[0].bullets, ['Kích thước bình thường', 'Nhu mô đều']);
    assert.equal(report.validate().isValid, true);
  });

  it('DiagnosticReport.fromApi khi nhận null/undefined không được crash TypeError', () => {
    const { DiagnosticReport } = DiagnosticReportModule;
    assert.doesNotThrow(() => {
      DiagnosticReport.fromApi(null);
    }, 'DiagnosticReport.fromApi(null) bị crash TypeError do đọc dto.findingsData khi dto null');
  });

  it('DiagnosticReport.toApiPayload đóng gói đúng JSON findingsData và giữ reportId khi cập nhật', () => {
    const { DiagnosticReport } = DiagnosticReportModule;
    const blank = DiagnosticReport.createBlank(99, 'XRAY', 'Chụp X-quang ngực thẳng');
    blank.conclusion = 'Tim phổi bình thường';
    blank.updateBullet('mo_ta', 0, 'Phổi hai bên sáng đều');

    const payload = blank.toApiPayload();
    assert.equal(payload.recordId, 99);
    assert.equal(payload.reportId, undefined);
    const parsedFindings = JSON.parse(payload.findingsData);
    assert.deepEqual(parsedFindings.findings.mo_ta, ['Phổi hai bên sáng đều']);

    blank.reportId = 77;
    assert.equal(blank.toApiPayload().reportId, 77);
  });

  it('DiagnosticReport.validate bắt đủ các trường bắt buộc bị thiếu', () => {
    const { DiagnosticReport } = DiagnosticReportModule;
    const empty = new DiagnosticReport({ modalityType: '' });
    const res = empty.validate();
    assert.equal(res.isValid, false);
    assert.ok(res.errors.length >= 2);
  });

  it('LabTest chuẩn hóa loại mẫu lỗi font, phân nhóm đúng thứ tự y khoa và đếm chỉ số bất thường', () => {
    assert.equal(LabTestModule.normalizeSampleType('NU?C TI?U'), 'NƯỚC TIỂU');
    assert.equal(LabTestModule.normalizeSampleType('blood'), 'MÁU');
    assert.equal(LabTestModule.normalizeSampleType(''), 'MẪU XÉT NGHIỆM');

    const grouped = LabTestModule.groupLabResultsByCategory([
      { indicatorCode: 'UREA', categoryGroup: 'BIOCHEMISTRY', flag: 'HIGH' },
      { indicatorCode: 'WBC', categoryGroup: 'HEMATOLOGY', flag: 'NORMAL' },
      { indicatorCode: 'LEU', categoryGroup: 'URINALYSIS', flag: 'ABNORMAL' },
      { indicatorCode: 'RBC', categoryGroup: 'HEMATOLOGY', flag: 'LOW' },
    ]);
    assert.deepEqual(
      grouped.map((g) => g.categoryGroup),
      ['HEMATOLOGY', 'BIOCHEMISTRY', 'URINALYSIS']
    );
    assert.equal(LabTestModule.countAbnormalResults(grouped.flatMap((g) => g.items)), 3);
  });

  it('SpecialistExam cấu hình đủ 6 chuyên khoa lâm sàng với specialtyId dương và không trùng', () => {
    const list = SpecialistExamModule.CLINICAL_SPECIALTIES_CONFIG;
    assert.equal(list.length, 6);
    const ids = new Set(list.map((x) => x.specialtyId));
    assert.equal(ids.size, 6);
  });
});

// ============================================================================
// 3. KIỂM THỬ httpClient.js, authApi.js & các hàm API nhạy cảm (Mock Fetch)
// ============================================================================
describe('01.3 — Tầng HTTP Client & API xử lý lỗi, 401/403/502 và bọc dữ liệu', () => {
  it('httpClient tự gắn Bearer token từ localStorage hoặc sessionStorage', () => {
    globalThis.localStorage.setItem('accessToken', 'tok-local');
    assert.equal(httpClient.getAuthHeaders().Authorization, 'Bearer tok-local');

    globalThis.localStorage.clear();
    globalThis.sessionStorage.setItem('accessToken', 'tok-session');
    assert.equal(httpClient.getAuthHeaders().Authorization, 'Bearer tok-session');
  });

  it('httpClient gặp HTTP 401 phải xóa sạch cả 2 storage và phát sự kiện vnuacare:unauthorized', async () => {
    globalThis.localStorage.setItem('accessToken', 'expired-tok');
    globalThis.localStorage.setItem('user', '{"username":"admin"}');

    globalThis.fetch = async () => ({
      status: 401,
      ok: false,
      text: async () => '',
    });

    await assert.rejects(
      () => httpClient.apiRequest('/api/v1/users/me'),
      /Phiên đăng nhập đã hết hạn/
    );
    assert.equal(globalThis.localStorage.getItem('accessToken'), null);
    assert.equal(globalThis.localStorage.getItem('user'), null);
    assert.ok(browserMocks.dispatchedEvents.includes('vnuacare:unauthorized'));
  });

  it('httpClient xử lý an toàn HTTP 204 No Content và HTTP 502 HTML không phải JSON', async () => {
    globalThis.fetch = async () => ({
      status: 204,
      ok: true,
      text: async () => '',
    });
    const res204 = await httpClient.apiRequest('/api/v1/test');
    assert.equal(res204, null);

    globalThis.fetch = async () => ({
      status: 502,
      ok: false,
      text: async () => '<html><body>502 Bad Gateway</body></html>',
    });
    await assert.rejects(
      () => httpClient.apiRequest('/api/v1/test', { defaultError: 'Lỗi kết nối máy chủ' }),
      /Lỗi kết nối máy chủ/
    );
  });

  it('authApi.loginRequest xử lý an toàn khi máy chủ trả về 502/503 HTML (không văng SyntaxError JSON)', async () => {
    globalThis.fetch = async () => ({
      status: 502,
      ok: false,
      json: async () => {
        throw new SyntaxError('Unexpected token < in JSON at position 0');
      },
      text: async () => '<html>502 Bad Gateway</html>',
    });

    try {
      await authApi.loginRequest({ loginIdentifier: 'admin', password: '123' });
      assert.fail('Phải ném lỗi');
    } catch (err) {
      assert.notEqual(
        err.name,
        'SyntaxError',
        `authApi.loginRequest văng trực tiếp SyntaxError thay vì thông báo tiếng Việt thân thiện: ${err.message}`
      );
    }
  });

  it('DiagnosticReportService.getReportById chuyển đổi đúng DTO API thành thực thể DiagnosticReport', async () => {
    globalThis.fetch = async () => ({
      status: 200,
      ok: true,
      text: async () =>
        JSON.stringify({
          statusCode: 200,
          message: 'Success',
          data: {
            reportId: 5,
            recordId: 10,
            modalityType: 'ECG',
            examTitle: 'Điện tâm đồ 12 chuyển đạo',
            findingsData: JSON.stringify({
              findings: { rhythm_parameters: ['Nhịp xoang đều'] },
            }),
            conclusion: 'Bình thường',
          },
        }),
    });

    const report = await diagnosticReportServiceModule.diagnosticReportService.getReportById(5);
    assert.ok(report instanceof DiagnosticReportModule.DiagnosticReport);
    assert.equal(report.reportId, 5);
    assert.equal(report.sections[0].title, 'Nhịp tim & Tần số');
  });

  it('Kiểm tra hàm deleteVitalSignsApi không nhầm lẫn tên tham số recordId vs vitalSignId', () => {
    const fnSource = vitalSignsApi.deleteVitalSignsApi.toString();
    assert.ok(
      !fnSource.includes('(recordId)'),
      'vitalSignsApi.js khai báo deleteVitalSignsApi(recordId) nhưng Backend DeleteVitalSignsCommand xóa theo VitalSignId (dễ xóa nhầm phiếu sinh hiệu của người khác!)'
    );
  });

  it('Kiểm tra hằng số GENDER trong src/utils/index.js đồng nhất với normalizeGenderCode (NAM/NU/KHAC)', () => {
    assert.equal(
      constants.GENDER.MALE,
      'NAM',
      `constants.GENDER đang là "${constants.GENDER.MALE}" khác với chuẩn DB mới "${helpers.normalizeGenderCode('Nam')}" ở StaffDetail`
    );
  });
});
