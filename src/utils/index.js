//
// Kho hằng số cấu hình dùng chung cho toàn bộ ứng dụng VnuaCare
// Chứa METHODS, ROLES, ROLE_LABELS, MENU_ITEMS, STAT_CARDS, trạng thái hồ sơ, phân loại sức khỏe và màu sắc
//

import { IconSettings, IconDashboard, IconUsers, IconStaffs, IconDoctors, IconRecords, IconCampaigns, IconMail, IconHistory } from '../components/SupportAgent/Icons.jsx';




export const METHODS = {
    GET: 'GET',
    POST: 'POST',
    PUT: 'PUT',
    DELETE: 'DELETE',
}

// VAI TRÒ
export const ROLES = {
    SUPER_ADMIN: 'SUPER_ADMIN',
    HEALTH_ADMIN: 'HEALTH_ADMIN',
    DOCTOR: 'DOCTOR',
    STAFF: 'STAFF',
};


export const ROLE_LABELS = {
    [ROLES.SUPER_ADMIN]: 'Quản trị hệ thống',
    [ROLES.HEALTH_ADMIN]: 'Quản trị y tế',
    [ROLES.DOCTOR]: 'Bác sĩ',
    [ROLES.STAFF]: 'Cán bộ / Giảng viên',
};


// 3. TRẠNG THÁI HỒ SƠ KHÁM SỨC KHỎE 
export const RECORD_STATUS = {
    PENDING: 'PENDING',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
};

export const RECORD_STATUS_LABELS = {
    PENDING: 'Chờ khám',
    IN_PROGRESS: 'Đang khám',
    COMPLETED: 'Đã hoàn thành',
    CANCELLED: 'Đã hủy',
};

export const RECORD_STATUS_COLORS = {
    PENDING: 'orange',
    IN_PROGRESS: 'blue',
    COMPLETED: 'green',
    CANCELLED: 'red',
};

//  GIỚI TÍNH & MÀU SẮC CHỦ ĐẠO
export const GENDER = {
    MALE: 'Nam',
    FEMALE: 'Nữ',
    OTHER: 'Khác',
};
// Danh mục Phân loại sức khỏe chuẩn theo Bộ Y tế (Loại I - Loại V)
export const DEFAULT_HEALTH_CLASSIFICATIONS = [
  {
    key: 'Loại I',
    value: 'Loại I',
    label: 'Loại I (Rất khỏe)',
    classificationCode: 'Loại I',
    classificationName: 'Loại I (Rất khỏe)',
  },
  {
    key: 'Loại II',
    value: 'Loại II',
    label: 'Loại II (Khỏe)',
    classificationCode: 'Loại II',
    classificationName: 'Loại II (Khỏe)',
  },
  {
    key: 'Loại III',
    value: 'Loại III',
    label: 'Loại III (Trung bình)',
    classificationCode: 'Loại III',
    classificationName: 'Loại III (Trung bình)',
  },
  {
    key: 'Loại IV',
    value: 'Loại IV',
    label: 'Loại IV (Yếu)',
    classificationCode: 'Loại IV',
    classificationName: 'Loại IV (Yếu)',
  },
  {
    key: 'Loại V',
    value: 'Loại V',
    label: 'Loại V (Rất yếu)',
    classificationCode: 'Loại V',
    classificationName: 'Loại V (Rất yếu)',
  },
];

// Danh mục Trạng thái hồ sơ khám sức khỏe (khớp mã PENDING của Backend)
export const DEFAULT_RECORD_STATUSES = [
  {
    key: 'PENDING',
    value: 'PENDING',
    label: 'Mới tiếp nhận (Chờ khám)',
    statusCode: 'PENDING',
    statusName: 'Mới tiếp nhận (Chờ khám)',
  },
  {
    key: 'IN_PROGRESS',
    value: 'IN_PROGRESS',
    label: 'Đang khám',
    statusCode: 'IN_PROGRESS',
    statusName: 'Đang khám',
  },
  {
    key: 'COMPLETED',
    value: 'COMPLETED',
    label: 'Đã hoàn thành',
    statusCode: 'COMPLETED',
    statusName: 'Đã hoàn thành',
  },
  {
    key: 'CANCELLED',
    value: 'CANCELLED',
    label: 'Đã hủy',
    statusCode: 'CANCELLED',
    statusName: 'Đã hủy',
  },
];

export const SystemColors = {
    primary: '#0f766e',
    success: '#16a34a',
    danger: '#dc2626',
    warning: '#f59e0b',
    info: '#2563eb',
    dark: '#0f172a',
    muted: '#64748b',
};

// Danh sách ảnh đại diện mẫu nằm trong thư mục public/avatars/
export const AVATAR_PRESETS = [
    { id: 'bacsi-1', label: 'Bác sĩ Nam', url: '/avatars/bacsi-1.svg' },
    { id: 'bacsi-2', label: 'Bác sĩ Nữ', url: '/avatars/bacsi-2.svg' },
    { id: 'nam-1', label: 'Cán bộ Nam 1', url: '/avatars/nam-1.svg' },
    { id: 'nam-2', label: 'Cán bộ Nam 2', url: '/avatars/nam-2.svg' },
    { id: 'nu-1', label: 'Cán bộ Nữ 1', url: '/avatars/nu-1.svg' },
    { id: 'nu-2', label: 'Cán bộ Nữ 2', url: '/avatars/nu-2.svg' },
];

export const ModelMode = {
    CREATE: 'CREATE',
    EDIT: 'EDIT',
    DELETE: 'DELETE',
}

export const EMAIL_SENT_STATUSES = [
    { value: 'Success', label: 'Gửi thành công' },
    { value: 'Failed', label: 'Gửi thất bại' },
];

export const EMAIL_REFERENCE_TYPES = [
    { value: 'HealthCheckupRecord', label: 'Cảnh báo hồ sơ sức khỏe' },
    { value: 'System', label: 'Thông báo hệ thống' },
];

export const CAMPAIGN_STATUSES = [
    { value: 'PLANNING', label: 'Lên kế hoạch' },
    { value: 'ONGOING', label: 'Đang diễn ra' },
    { value: 'COMPLETED', label: 'Đã hoàn thành' },
    { value: 'CANCELLED', label: 'Đã hủy' },
];

export const AUDIT_ACTION_TYPES = [
    { value: 'CREATE', label: 'Thêm mới' },
    { value: 'UPDATE', label: 'Cập nhật' },
    { value: 'DELETE', label: 'Xóa dữ liệu' },
];

export const AUDIT_TARGET_TABLES = [
    { value: 'vc_health_checkup_records', label: 'Hồ sơ khám sức khỏe' },
    { value: 'vc_vital_signs', label: 'Chỉ số sinh tồn & Thể lực' },
    { value: 'vc_internal_medicine_exams', label: 'Phiếu khám Nội khoa' },
    { value: 'vc_specialist_exams', label: 'Phiếu khám Chuyên khoa' },
    { value: 'vc_diagnostic_reports', label: 'Chẩn đoán hình ảnh' },
    { value: 'vc_lab_test_orders', label: 'Phiếu xét nghiệm' },
    { value: 'vc_lab_test_results', label: 'Kết quả chỉ số xét nghiệm' },
    { value: 'vc_lab_indicator_catalog', label: 'Danh mục chỉ số xét nghiệm' },
    { value: 'vc_checkup_campaigns', label: 'Đợt khám sức khỏe' },
    { value: 'vc_staffs', label: 'Hồ sơ cán bộ / giảng viên' },
    { value: 'vc_doctors', label: 'Hồ sơ bác sĩ' },
    { value: 'vc_departments', label: 'Khoa / Phòng ban' },
    { value: 'vc_specialties', label: 'Chuyên khoa khám' },
    { value: 'vc_users', label: 'Tài khoản người dùng' },
    { value: 'vc_email_logs', label: 'Nhật ký gửi email' },
];

export const MENU_ITEMS = [
    { id: 'dashboard', label: 'Bảng điều khiển', Icon: IconDashboard, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN, ROLES.DOCTOR] },
    { id: 'records', label: 'Hồ sơ khám cán bộ', Icon: IconRecords, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN, ROLES.DOCTOR] },
    { id: 'campaigns', label: 'Đợt khám sức khỏe', Icon: IconCampaigns, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN] },
    { id: 'staffs', label: 'Quản lý nhân viên', Icon: IconStaffs, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN] },
    { id: 'doctors', label: 'Quản lý bác sĩ', Icon: IconDoctors, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN] },
    { id: 'emails', label: 'Nhật ký gửi email', Icon: IconMail, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN] },
    { id: 'audit-logs', label: 'Nhật ký chỉnh sửa', Icon: IconHistory, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN] },
    { id: 'users', label: 'Quản lý người dùng', Icon: IconUsers, roles: [ROLES.SUPER_ADMIN] },
    { id: 'settings', label: 'Cài đặt', Icon: IconSettings, roles: [ROLES.SUPER_ADMIN, ROLES.HEALTH_ADMIN, ROLES.DOCTOR] },
];

// Cấu hình tĩnh cho 4 thẻ KPI tổng quan trên Dashboard 
export const STAT_CARDS = [
  {
    id: 'staffs',
    label: 'TỔNG SỐ CÁN BỘ',
    note: 'Cán bộ, giảng viên & nhân viên VNUA',
    Icon: IconStaffs,
    accentClass: 'accent-teal',
    targetTab: 'staffs',
  },
  {
    id: 'doctors',
    label: 'TỔNG SỐ BÁC SĨ',
    note: 'Đội ngũ bác sĩ khám chuyên khoa',
    Icon: IconDoctors,
    accentClass: 'accent-orange',
    targetTab: 'doctors',
  },
  {
    id: 'records',
    label: 'HỒ SƠ KHÁM SỨC KHỎE',
    note: 'Tổng số hồ sơ đã tiếp nhận',
    Icon: IconRecords,
    accentClass: 'accent-blue',
    targetTab: 'records',
  },
  {
    id: 'campaigns',
    label: 'ĐỢT KHÁM SỨC KHỎE',
    note: 'Các đợt khám định kỳ đã cấu hình',
    Icon: IconCampaigns,
    accentClass: 'accent-green',
    targetTab: 'campaigns',
  },
];