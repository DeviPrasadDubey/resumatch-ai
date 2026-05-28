/**
 * Hook for resume upload and analysis workflow.
 */

import { useCallback } from 'react';
import { uploadResume, parseResume } from '../services/resumeService.js';
import { createMatch } from '../services/aiService.js';
import { useResumeStore } from '../store/resumeStore.js';
import { useJobStore } from '../store/jobStore.js';

/**
 * @returns {Object} Resume analysis actions and state
 */
export function useResumeAnalysis() {
  const {
    currentResume,
    lastMatch,
    parsePreview,
    loading,
    error,
    setCurrentResume,
    setLastMatch,
    setParsePreview,
    setLoading,
    setError,
    clearError,
  } = useResumeStore();

  const { currentJob } = useJobStore();

  const upload = useCallback(
    async (file) => {
      setLoading(true);
      clearError();
      try {
        const resume = await uploadResume(file);
        setCurrentResume(resume);
        return resume;
      } catch (e) {
        setError(e.message);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [setCurrentResume, setLoading, setError, clearError],
  );

  const preview = useCallback(
    async (file) => {
      setLoading(true);
      clearError();
      try {
        const data = await parseResume(file);
        setParsePreview(data);
        return data;
      } catch (e) {
        setError(e.message);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [setParsePreview, setLoading, setError, clearError],
  );

  const runMatch = useCallback(async () => {
    if (!currentResume?.id || !currentJob?.id) {
      setError('Upload a resume and add a job description first');
      return null;
    }
    setLoading(true);
    clearError();
    try {
      const match = await createMatch({
        resume_id: currentResume.id,
        job_id: currentJob.id,
      });
      setLastMatch(match);
      return match;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, [currentResume, currentJob, setLastMatch, setLoading, setError, clearError]);

  return {
    currentResume,
    lastMatch,
    parsePreview,
    loading,
    error,
    upload,
    preview,
    runMatch,
    clearError,
  };
}
