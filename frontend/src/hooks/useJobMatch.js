/**
 * Hook for job creation and multi-job comparison.
 */

import { useCallback } from 'react';
import { createJob } from '../services/jobService.js';
import { compareJobs } from '../services/aiService.js';
import { useJobStore } from '../store/jobStore.js';
import { useResumeStore } from '../store/resumeStore.js';

/**
 * @returns {Object} Job matching actions and state
 */
export function useJobMatch() {
  const {
    currentJob,
    jobs,
    compareResults,
    loading,
    error,
    setCurrentJob,
    setJobs,
    setCompareResults,
    setLoading,
    setError,
    clearError,
  } = useJobStore();

  const { currentResume } = useResumeStore();

  const submitJob = useCallback(
    async ({ title, company, raw_text }) => {
      setLoading(true);
      clearError();
      try {
        const job = await createJob({ title, company, raw_text });
        setCurrentJob(job);
        setJobs([job, ...jobs.filter((j) => j.id !== job.id)]);
        return job;
      } catch (e) {
        setError(e.message);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [jobs, setCurrentJob, setJobs, setLoading, setError, clearError],
  );

  const runCompare = useCallback(
    async (jobIds) => {
      if (!currentResume?.id) {
        setError('Upload a resume first');
        return null;
      }
      setLoading(true);
      clearError();
      try {
        const results = await compareJobs({
          resume_id: currentResume.id,
          job_ids: jobIds,
        });
        setCompareResults(results);
        return results;
      } catch (e) {
        setError(e.message);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [currentResume, setCompareResults, setLoading, setError, clearError],
  );

  return {
    currentJob,
    jobs,
    compareResults,
    loading,
    error,
    submitJob,
    runCompare,
    clearError,
  };
}
