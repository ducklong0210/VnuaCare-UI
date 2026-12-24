//
// Tập trung khai báo toàn bộ đường dẫn (endpoint) API kết nối tới Backend .NET
// Chia nhóm rõ ràng theo từng phân hệ để các file trong src/api/ dùng chung và dễ bảo trì
//

export const authorizationRouter = {
  login: '/api/v1/authorization/login',
  logout: '/api/v1/authorization/logout',
};

export const userManagerRouter = {
  create: '/api/v1/users/add',
  getFilter: '/api/v1/users/filter',
  getSelect: '/api/v1/users/select',
  getMe: '/api/v1/users/me',
  updateProfile: '/api/v1/users/profile',
  changePassword: '/api/v1/users/change-password',
  getById: (id) => `/api/v1/users/${id}`,
  update: '/api/v1/users/update',
  lock: (id) => `/api/v1/users/${id}/lock`,
  delete: (id) => `/api/v1/users/${id}`,
};

export const staffRouter = {
  create: '/api/v1/staffs/add',
  update: '/api/v1/staffs/update',
  delete: (staffId) => `/api/v1/staffs/${staffId}`,
  getFilter: '/api/v1/staffs/filter',
  getDepartments: '/api/v1/staffs/departments',
};

export const doctorRouter = {
  create: '/api/v1/doctors/add',
  update: '/api/v1/doctors/update',
  delete: (doctorId) => `/api/v1/doctors/${doctorId}`,
  getFilter: '/api/v1/doctors/filter',
  getSpecialties: '/api/v1/doctors/specialties',
};

export const campaignRouter = {
  create: '/api/v1/campaigns/add',
  update: '/api/v1/campaigns/update',
  getById: (id) => `/api/v1/campaigns/${id}`,
  delete: (id) => `/api/v1/campaigns/${id}`,
  getSelect: '/api/v1/campaigns/select',
};

export const healthRecordRouter = {
  create: '/api/v1/healthcheckuprecords/add',
  update: '/api/v1/healthcheckuprecords/update',
  getById: (id) => `/api/v1/healthcheckuprecords/${id}`,
  delete: (id) => `/api/v1/healthcheckuprecords/${id}`,
  getFilter: '/api/v1/healthcheckuprecords/filter',
  getStaffs: '/api/v1/healthcheckuprecords/staffs',
  getDoctors: '/api/v1/healthcheckuprecords/doctors',
  getDepartments: '/api/v1/healthcheckuprecords/departments',
  getDeclinedHealth: '/api/v1/healthcheckuprecords/declined-health',
  sendHealthAlert: '/api/v1/healthcheckuprecords/send-health-alert',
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
};

export const auditLogRouter = {
  getFilter: '/api/v1/auditlogs/filter',
  getById: (id) => `/api/v1/auditlogs/${id}`,
};

