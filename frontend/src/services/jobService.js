/**
 * Job description API service.
 */

import apiClient from './api.js';

/**
 * Create a job description.
 * @param {{ title: string, company?: string, raw_text: string }} payload
 * @returns {Promise<object>}
 */
export async function createJob(payload) {
  const { data } = await apiClient.post('/api/v1/jobs/', payload);
  return data;
}

/**
 * Get job by ID.
 * @param {number} id
 * @returns {Promise<object>}
 */
export async function getJob(id) {
  const { data } = await apiClient.get(`/api/v1/jobs/${id}`);
  return data;
}

/**
 * List jobs.
 * @returns {Promise<object[]>}
 */
export async function listJobs() {
  const { data } = await apiClient.get('/api/v1/jobs/');
  return data;
}

/**
 * Extract keywords for a job.
 * @param {number} jobId
 * @param {string} [resumeText]
 * @returns {Promise<{ keywords: string[], top_phrases: string[] }>}
 */
export async function extractKeywords(jobId, resumeText = '') {
  const { data } = await apiClient.post(
    `/api/v1/jobs/${jobId}/keywords`,
    null,
    { params: { resume_text: resumeText } },
  );
  return data;
}

/**
 * Fetch a job description from a URL (best-effort extraction).
 * @param {string} url
 * @returns {Promise<{ text: string }>}
 */
export async function fetchJobFromUrl(url) {
  const { data } = await apiClient.post('/api/v1/jobs/fetch', { url });
  return data;
}
