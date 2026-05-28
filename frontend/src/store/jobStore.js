/**
 * Zustand store for job descriptions.
 */

import { create } from 'zustand';

export const useJobStore = create((set) => ({
  currentJob: null,
  jobs: [],
  compareResults: null,
  loading: false,
  error: null,

  setCurrentJob: (job) => set({ currentJob: job, error: null }),
  setJobs: (jobs) => set({ jobs }),
  setCompareResults: (results) => set({ compareResults: results }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
}));
