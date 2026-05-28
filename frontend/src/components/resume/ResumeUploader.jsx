import Button from '../ui/Button.jsx';
import { useFileUpload } from '../../hooks/useFileUpload.js';
import { formatFileSize } from '../../utils/fileParser.js';

/**
 * Drag-and-drop resume upload zone.
 * @param {Object} props
 * @param {(file: File) => Promise<void>} props.onUpload
 * @param {boolean} [props.loading]
 */
export default function ResumeUploader({ onUpload, loading }) {
  const {
    file,
    dragging,
    error,
    uploading,
    onDrop,
    onDragOver,
    onDragLeave,
    onInputChange,
    clear,
  } = useFileUpload({ onUpload });

  return (
    <div
      className={`upload-zone ${dragging ? 'upload-zone--dragging' : ''}`}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
    >
      <div className="upload-zone__icon">📎</div>
      <p className="upload-zone__title">Drop your resume here</p>
      <p className="upload-zone__hint">PDF, DOCX, or TXT — max 10MB</p>
      <label className="upload-zone__label">
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={onInputChange}
          hidden
        />
        <span className="btn btn--secondary btn--md">
          {(uploading || loading) ? 'Uploading…' : 'Browse files'}
        </span>
      </label>
      {file && (
        <div className="upload-zone__file">
          <span>{file.name}</span>
          <span className="upload-zone__size">{formatFileSize(file.size)}</span>
          <button type="button" className="upload-zone__clear" onClick={clear}>
            Remove
          </button>
        </div>
      )}
      {error && <p className="upload-zone__error">{error}</p>}
    </div>
  );
}
