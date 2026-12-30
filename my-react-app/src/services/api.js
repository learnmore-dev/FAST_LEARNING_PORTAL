import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        const response = await axios.post(`${API_URL}/token/refresh/`, {
          refresh: refreshToken,
        });
        localStorage.setItem('access_token', response.data.access);
        originalRequest.headers.Authorization = `Bearer ${response.data.access}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

// ================= AUTH APIS =================
export const login = (username, password) =>
  api.post('/token/', { username, password });

export const getCurrentUser = () =>
  api.get('/me/');

// ================= ATTENDANCE APIS =================
export const getAttendance = () =>
  api.get('/attendance/');

export const markAttendance = (action) =>
  api.post('/attendance/', { action });

// ================= ENQUIRY APIS =================
export const getEnquiries = (params) =>
  api.get('/enquiries/', { params });

export const getEnquiry = (id) =>
  api.get(`/enquiries/${id}/`);

export const createEnquiry = (data) =>
  api.post('/enquiries/', data);

export const markEnquiriesBulk = (ids, status) =>
  api.post('/enquiries/bulk-status/', { ids, status });

export const updateEnquiry = (id, data) =>
  api.put(`/enquiries/${id}/`, data);

export const addEnquiryComment = (id, comment) =>
  api.post(`/enquiries/${id}/comments/`, { comment });

export const downloadInvoice = (id) =>
  api.get(`/students/${id}/invoice/`, { responseType: 'blob' });

// ================= STUDENT APIS =================
export const getStudents = (params) =>
  api.get('/students/', { params });

export const getStudent = (id) =>
  api.get(`/students/${id}/`);

export const createStudent = (data) =>
  api.post('/students/', data);

export const updateStudent = (id, data) =>
  api.put(`/students/${id}/`, data);

export const addStudentPayment = (id, data) =>
  api.post(`/students/${id}/payments/`, data);

// ================= TRAINER APIS =================
export const getTrainers = () => api.get('/trainers/?page_size=200');
export const createTrainer = (data) =>
  api.post('/trainers/', data);

export const updateTrainer = (id, data) =>
  api.put(`/trainers/${id}/`, data);

export const deleteTrainer = (id) =>
  api.delete(`/trainers/${id}/`);

export const getTrainer = (id) =>
  api.get(`/trainers/${id}/`);

// ================= CALL LOG APIS =================
export const getCallLogs = () =>
  api.get('/call-logs/');

export const createCallLog = (data) =>
  api.post('/call-logs/', data);

// ================= TRAINER ASSIGNMENT APIS =================
export const markCourseComplete = (studentId) =>
  api.patch(`/students/${studentId}/complete/`);

export const assignTrainer = (studentId, data) =>
  api.post(`/students/${studentId}/assign-trainer/`, data);

export const addTrainerPayment = (assignmentId, data) =>
  api.post(`/trainer-assignments/${assignmentId}/payments/`, data);

export const updateTrainerAssignment = (id, data) =>
  api.patch(`/trainer-assignments/${id}/update/`, data);

// ================= USER APIS =================
export const getUsers = (params) => api.get('/users/', { params });
export const getUser = (id) => api.get(`/users/${id}/`);
export const createUser = (data) => api.post('/users/', data);
export const updateUser = (id, data) => api.put(`/users/${id}/`, data);
export const deleteUser = (id) => api.delete(`/users/${id}/`);

// ================= GROUP APIS =================
export const getGroups = (params) => api.get('/groups/', { params });
export const getGroup = (id) => api.get(`/groups/${id}/`);
export const createGroup = (data) => api.post('/groups/', data);
export const updateGroup = (id, data) => api.put(`/groups/${id}/`, data);
export const deleteGroup = (id) => api.delete(`/groups/${id}/`);

// ================= LEAVE APIS =================
export const applyLeave = (leaveData) => api.post('/leave/', leaveData);
export const getMyLeaves = () => api.get('/leave/');
export const getAllLeaves = () => api.get('/leave/?all=true');
export const updateLeaveStatus = (id, data) => api.put(`/leave/${id}/action/`, data);
export const getLeaveBalance = (params) => api.get('/leave/balance/', { params });
export const getAdminAttendance = (params) => api.get('/attendance/admin/', { params });
export const getDashboardAlerts = () => api.get('/dashboard/alerts/');
export const sendWhatsApp = (data) => api.post('/whatsapp/send/', data);

// ================= DOCUMENTS & EXPORT =================
export const downloadFeeReceipt = (studentId) =>
  api.get(`/students/${studentId}/fee-receipt/`, { responseType: 'blob' });

export const downloadCertificate = (studentId) =>
  api.get(`/students/${studentId}/certificate/`, { responseType: 'blob' });

export const exportStudentsExcel = () =>
  api.get('/students/export/', { responseType: 'blob' });

export const triggerDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(new Blob([blob]));
  const a   = document.createElement('a');
  a.href    = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};

// ================= INSTALLMENT APIS ✅ NEW =================
export const getStudentInstallments = (studentId) =>
  api.get(`/students/${studentId}/installments/`);

export const markInstallmentPaid = (studentId, installmentId, paymentMode = 'Cash') =>
  api.patch(`/students/${studentId}/installments/`, {
    installment_id: installmentId,
    payment_mode: paymentMode,
  });

export const sendInstallmentReminders = () =>
  api.get('/installments/send-reminders/');

// ✅ responseType: 'arraybuffer' zaroori hai Excel ke liye
export const exportAttendanceExcel = (params) =>
  api.get('/attendance/export-excel/', {
    params,
    responseType: 'arraybuffer', // 👈 yeh line add karo
  });

  export const updateStudentPayment = (paymentId, data) =>
  api.patch(`/payments/${paymentId}/`, data);

export const deleteStudentPayment = (paymentId) =>
  api.delete(`/payments/${paymentId}/`);


export default api;
