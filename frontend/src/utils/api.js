import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

/**
 * Send generation request with multipart form data.
 */
export async function generateGarment(formData) {
  const res = await api.post('/generate', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

/**
 * Save a generation record with rating and optional comment.
 */
export async function saveRecord(payload) {
  const res = await api.post('/save', payload);
  return res.data;
}

/**
 * Fetch all saved generation records.
 */
export async function getHistory() {
  const res = await api.get('/history');
  return res.data;
}
