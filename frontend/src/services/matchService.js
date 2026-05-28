/**
 * Matching API service for text-only analysis.
 */

import apiClient from './api.js';

/**
 * Analyze resume text against a job description.
 * @param {{ resume_text: string, job_description: string }} payload
 * @returns {Promise<object>}
 */
export async function analyzeMatch(payload) {
  const { data } = await apiClient.post('/api/v1/match/analyze', payload);
  return data;
}

/**
 * Compare one resume against up to 5 inline job descriptions.
 * @param {{ resume_text: string, jobs: Array<{ title: string, company?: string, description: string }> }} payload
 * @returns {Promise<{ best_index: number, results: Array<object> }>}
 */
export async function compareMultiple(payload) {
  const { data } = await apiClient.post('/api/v1/match/compare-multiple', payload);
  return data;
}

