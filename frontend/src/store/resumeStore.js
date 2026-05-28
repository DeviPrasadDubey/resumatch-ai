/**
 * Zustand store for resume state.
 */

import { create } from 'zustand';

/**
 * @typedef {Object} Resume
 * @property {number} id
 * @property {string} filename
 * @property {string} raw_text
 * @property {string[]} skills
 * @property {number|null} experience_years
 * @property {string|null} education
 * @property {string|null} contact_email
 */

/**
 * @typedef {Object} MatchResult
 * @property {number} id
 * @property {number} resume_id
 * @property {number} job_id
 * @property {Object} scores
 * @property {string[]} matched_keywords
 * @property {string[]} missing_keywords
 * @property {string[]} skill_gaps
 * @property {string[]} suggestions
 */

export const useResumeStore = create((set) => ({
  currentResume: null,
  resumes: [],
  lastMatch: null,
  parsePreview: null,
  loading: false,
  error: null,

  setCurrentResume: (resume) => set({ currentResume: resume, error: null }),
  setResumes: (resumes) => set({ resumes }),
  setLastMatch: (match) => set({ lastMatch: match }),
  setParsePreview: (preview) => set({ parsePreview: preview }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  reset: () =>
    set({
      currentResume: null,
      lastMatch: null,
      parsePreview: null,
      loading: false,
      error: null,
    }),
}));
