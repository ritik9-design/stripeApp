import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const api = axios.create({ baseURL });

// -------------------- Merchants --------------------
export const listMerchants = () => api.get('/merchants').then(r => r.data);
export const getMerchant = (id) => api.get(`/merchants/${id}`).then(r => r.data);
export const createMerchant = (payload) => api.post('/merchants', payload).then(r => r.data);
export const updateMerchant = (id, payload) => api.put(`/merchants/${id}`, payload).then(r => r.data);
export const deleteMerchant = (id) => api.delete(`/merchants/${id}`);

// -------------------- Customers --------------------
export const listCustomers = () => api.get('/customers').then(r => r.data);
export const getCustomer = (id) => api.get(`/customers/${id}`).then(r => r.data);
export const createCustomer = (payload) => api.post('/customers', payload).then(r => r.data);
export const updateCustomer = (id, payload) => api.put(`/customers/${id}`, payload).then(r => r.data);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);

// -------------------- Payments --------------------
export const listPayments = () => api.get('/payments').then(r => r.data);
export const getPayment = (id) => api.get(`/payments/${id}`).then(r => r.data);
export const createPayment = (payload) => api.post('/payments', payload).then(r => r.data);
export const listPaymentsByStatus = (status) =>
  api.get(`/payments/status/${status}`).then(r => r.data);
export const syncPayment = (id) => api.post(`/payments/${id}/sync`).then(r => r.data);

// -------------------- Refunds --------------------
export const listRefunds = () => api.get('/refunds').then(r => r.data);
export const listRefundsByPayment = (paymentId) =>
  api.get(`/refunds/by-payment/${paymentId}`).then(r => r.data);
export const createRefund = (payload) => api.post('/refunds', payload).then(r => r.data);

// -------------------- Helpers --------------------
export const extractError = (err) => {
  if (err?.response?.data?.message) {
    const fieldErrors = err.response.data.fieldErrors;
    if (fieldErrors && Object.keys(fieldErrors).length) {
      return Object.entries(fieldErrors)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
    }
    return err.response.data.message;
  }
  return err?.message || 'Something went wrong';
};
