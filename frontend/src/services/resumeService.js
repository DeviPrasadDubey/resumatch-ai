/**
 * Resume API service.
 *
 * All paths match the FastAPI router mounted at /api/v1/resume (singular).
 */

import apiClient from './api.js';

/**
 * Upload a resume file.
 * Returns { session_id, text, preview, filename, word_count }.
 * @param {File} file - Resume file (PDF, DOCX, TXT — max 5 MB)
 * @returns {Promise<object>}
 */
export async function uploadResume(file) {
  const formData = new FormData();
  formData.append('file', file);
  // Do NOT set Content-Type manually — axios detects FormData and adds
  // the correct multipart/form-data boundary automatically.
  const { data } = await apiClient.post('/api/v1/resume/upload', formData);
  return data;
}

/**
 * Parse resume text (alias for uploadResume — same backend endpoint).
 * @param {File} file
 * @returns {Promise<object>}
 */
export async function parseResume(file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post('/api/v1/resume/upload', formData);
  return data;
}

/**
 * Retrieve previously parsed resume by session_id (UUID hex string).
 * @param {string} sessionId - Returned by uploadResume()
 * @returns {Promise<object>}
 */
export async function getResume(sessionId) {
  const { data } = await apiClient.get(`/api/v1/resume/${sessionId}`);
  return data;
}
