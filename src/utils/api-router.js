//
// Tập trung khai báo toàn bộ đường dẫn (endpoint) API kết nối tới Backend .NET
// Chia nhóm rõ ràng theo từng phân hệ để các file trong src/api/ dùng chung và dễ bảo trì
//

export const authorizationRouter = {
  login: '/api/v1/authorization/login',
  logout: '/api/v1/authorization/logout',
  refreshToken: '/api/v1/authorization/refreshtoken',
  checkToken: '/api/v1/authorization/check-token',
  forgotPassword: '/api/v1/authorization/forgot-password',
  resetPassword: '/api/v1/authorization/reset-password',
};

export const userManagerRouter = {
  create: '/api/v1/users/add',
  getFilter: '/api/v1/users/filter',
  getSelect: '/api/v1/users/select',
  getRoles: '/api/v1/users/roles',
  getMe: '/api/v1/users/me',
  updateProfile: '/api/v1/users/profile',
  changePassword: '/api/v1/users/change-password',
  getById: (id) => `/api/v1/users/${id}`,
  update: '/api/v1/users/update',
  delete: (id) => `/api/v1/users/${id}`,
  resetPasswordById: (id) => `/api/v1/users/${id}/reset-password`,
};

export const staffRouter = {
  create: '/api/v1/staffs/add',
  update: '/api/v1/staffs/update',
  delete: (staffId) => `/api/v1/staffs/${staffId}`,
  getById: (id) => `/api/v1/staffs/${id}`,
  getFilter: '/api/v1/staffs/filter',
  getSelect: '/api/v1/staffs/select',
  getDepartments: '/api/v1/staffs/departments',
  importBatch: '/api/v1/staffs/import-batch',
};

export const doctorRouter = {
  create: '/api/v1/doctors/add',
  update: '/api/v1/doctors/update',
  delete: (doctorId) => `/api/v1/doctors/${doctorId}`,
  getById: (id) => `/api/v1/doctors/${id}`,
  getFilter: '/api/v1/doctors/filter',
  getSelect: '/api/v1/doctors/select',
  getSpecialties: '/api/v1/doctors/specialties',
};

export const campaignRouter = {
  create: '/api/v1/campaigns/add',
  update: '/api/v1/campaigns/update',
  getById: (id) => `/api/v1/campaigns/${id}`,
  delete: (id) => `/api/v1/campaigns/${id}`,
  getFilter: '/api/v1/campaigns/filter',
  getSelect: '/api/v1/campaigns/select',
};

export const healthRecordRouter = {
  create: '/api/v1/healthcheckuprecords/add',
  update: '/api/v1/healthcheckuprecords/update',
  getById: (id) => `/api/v1/healthcheckuprecords/${id}`,
  delete: (id) => `/api/v1/healthcheckuprecords/${id}`,
  getFilter: '/api/v1/healthcheckuprecords/filter',
  getCampaigns: '/api/v1/healthcheckuprecords/campaigns',
  getClassifications: '/api/v1/healthcheckuprecords/classifications',
  getStatuses: '/api/v1/healthcheckuprecords/statuses',
  getStaffs: '/api/v1/healthcheckuprecords/staffs',
  getDoctors: '/api/v1/healthcheckuprecords/doctors',
  getDepartments: '/api/v1/healthcheckuprecords/departments',
  getDeclinedHealth: '/api/v1/healthcheckuprecords/declined-health',
  sendHealthAlert: '/api/v1/healthcheckuprecords/send-health-alert',
  saveInternalMedicineExam: '/api/v1/healthcheckuprecords/internal-medicine-exam',
  getInternalMedicineExam: (recordId) => `/api/v1/healthcheckuprecords/${recordId}/internal-medicine-exam`,
  exportPdf: (id) => `/api/v1/healthcheckuprecords/${id}/export-pdf`,
};

export const emailLogRouter = {
  getFilter: '/api/v1/emaillogs/filter',
  getById: (id) => `/api/v1/emaillogs/${id}`,
};

export const vitalSignsRouter = {
  getByRecordId: (recordId) => `/api/v1/vitalsigns/${recordId}`,
  create: '/api/v1/vitalsigns/add',
  update: '/api/v1/vitalsigns/update',
  delete: (id) => `/api/v1/vitalsigns/${id}`,
};

export const internalMedicineRouter = {
  getByRecordId: (recordId) => `/api/v1/internalmedicines/${recordId}`,
  create: '/api/v1/internalmedicines/add',
  update: '/api/v1/internalmedicines/update',
  delete: (id) => `/api/v1/internalmedicines/${id}`,
};

export const specialistExamRouter = {
  getByRecordId: (recordId) => `/api/v1/specialistexams/${recordId}`,
  create: '/api/v1/specialistexams/add',
  update: '/api/v1/specialistexams/update',
  delete: (id) => `/api/v1/specialistexams/${id}`,
};

export const diagnosticReportRouter = {
  getByRecordId: (recordId) => `/api/v1/diagnosticreports/${recordId}`,
  getById: (id) => `/api/v1/diagnosticreports/detail/${id}`,
  create: '/api/v1/diagnosticreports/add',
  update: '/api/v1/diagnosticreports/update',
  delete: (id) => `/api/v1/diagnosticreports/${id}`,
  filter: '/api/v1/diagnosticreports/filter',
};

export const labTestRouter = {
  getIndicators: '/api/v1/labtests/indicators',
  getByRecordId: (recordId) => `/api/v1/labtests/${recordId}`,
  createOrder: '/api/v1/labtests/orders/add',
  saveResults: '/api/v1/labtests/results/save',
  deleteOrder: (orderId) => `/api/v1/labtests/orders/${orderId}`,
};

export const cacheRouter = {
  getStatus: '/api/v1/cache/status',
  cleanAll: '/api/v1/cache/clean-all',
  cleanByPrefix: (prefix) => `/api/v1/cache/clean-by-prefix?prefix=${encodeURIComponent(prefix)}`,
};

export const auditLogRouter = {
  getFilter: '/api/v1/auditlogs/filter',
  getById: (id) => `/api/v1/auditlogs/${id}`,
};

