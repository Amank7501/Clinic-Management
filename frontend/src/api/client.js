import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// Availability API
export const availabilityAPI = {
  set: (data) => api.post('/availability', data),
  get: (doctorId) => api.get(`/availability/${doctorId}`),
  delete: (id) => api.delete(`/availability/${id}`),
  generateSlots: (data) => api.post('/availability/generate-slots', data),
  getSlots: (params) => api.get('/availability/slots/list', { params }),
  blockSlot: (data) => api.post('/availability/block-slot', data),
  unblockSlot: (id) => api.delete(`/availability/unblock-slot/${id}`),
  addOverride: (data) => api.post('/availability/override', data),
  getOverrides: (doctorId, params) => api.get(`/availability/override/${doctorId}`, { params }),
  deleteOverride: (id) => api.delete(`/availability/override/${id}`),
};

// Appointments API
export const appointmentsAPI = {
  create: (data) => api.post('/appointments', data),
  getAll: (params) => api.get('/appointments', { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  getByPatientId: (patientId) => api.get(`/appointments/patient/${patientId}`),
  reschedule: (id, data) => api.put(`/appointments/${id}/reschedule`, data),
  cancel: (id) => api.put(`/appointments/${id}/cancel`),
  updateStatus: (id, data) => api.put(`/appointments/${id}/status`, data),
  checkIn: (id) => api.put(`/appointments/${id}/check-in`),
};

// Patients API
export const patientsAPI = {
  getAll: (params) => api.get('/patients', { params }),
  getById: (id) => api.get(`/patients/${id}`),
  create: (data) => api.post('/patients', data),
  getPrescriptions: (id) => api.get(`/patients/${id}/prescriptions`),
  getDoctors: () => api.get('/patients/doctors'),
};

// Prescriptions API
export const prescriptionsAPI = {
  create: (data) => api.post('/prescriptions', data),
  getById: (id) => api.get(`/prescriptions/${id}`),
};

// Billing API
export const billingAPI = {
  createInvoice: (data) => api.post('/billing/invoices', data),
  getInvoices: (params) => api.get('/billing/invoices', { params }),
  getInvoiceById: (id) => api.get(`/billing/invoices/${id}`),
  markAsPaid: (id) => api.put(`/billing/invoices/${id}/pay`),
};

// Analytics API
export const analyticsAPI = {
  getOverview: () => api.get('/analytics/overview'),
  getDoctorUtilization: () => api.get('/analytics/doctors'),
  getRevenue: (params) => api.get('/analytics/revenue', { params }),
  getAppointmentStats: (params) => api.get('/analytics/appointments', { params }),
  exportReport: (params) => api.get('/analytics/export', { params, responseType: 'blob' }),
};

// Notifications API
export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  send: (data) => api.post('/notifications/send', data),
};

// Admin API
export const adminAPI = {
  getUsers: (params) => api.get('/admin/users', { params }),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
};

export default api;
