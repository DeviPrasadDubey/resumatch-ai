/**
 * Hook for drag-and-drop file upload handling.
 */

import { useCallback, useState } from 'react';

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.txt'];

/**
 * @param {Object} options
 * @param {number} [options.maxSizeMb=10]
 * @param {(file: File) => void|Promise<void>} [options.onUpload]
 * @returns {Object}
 */
export function useFileUpload({ maxSizeMb = 10, onUpload } = {}) {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);

  const validate = useCallback(
    (f) => {
      const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_TYPES.includes(f.type)) {
        return 'Only PDF, DOCX, and TXT files are supported';
      }
      if (f.size > maxSizeMb * 1024 * 1024) {
        return `File must be under ${maxSizeMb}MB`;
      }
      return null;
    },
    [maxSizeMb],
  );

  const handleFile = useCallback(
    async (f) => {
      const err = validate(f);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      setFile(f);
      if (onUpload) {
        setUploading(true);
        try {
          await onUpload(f);
        } catch (e) {
          setError(e.message);
        } finally {
          setUploading(false);
        }
      }
    },
    [validate, onUpload],
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) handleFile(dropped);
    },
    [handleFile],
  );

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  const onDragLeave = useCallback(() => setDragging(false), []);

  const onInputChange = useCallback(
    (e) => {
      const selected = e.target.files?.[0];
      if (selected) handleFile(selected);
    },
    [handleFile],
  );

  const clear = useCallback(() => {
    setFile(null);
    setError(null);
  }, []);

  return {
    file,
    dragging,
    error,
    uploading,
    onDrop,
    onDragOver,
    onDragLeave,
    onInputChange,
    clear,
    setError,
  };
}
