import Card from '../ui/Card.jsx';
import Badge from '../ui/Badge.jsx';

/**
 * Display parsed resume preview.
 * @param {Object} props
 * @param {Object|null} props.preview - Parse result from API
 */
export default function ResumeParser({ preview }) {
  if (!preview) {
    return (
      <Card title="Parsed Resume">
        <p className="text-muted">Upload a resume to see parsed content.</p>
      </Card>
    );
  }

  return (
    <Card title="Parsed Resume">
      <div className="parser-meta">
        {preview.contact_email && (
          <p><strong>Email:</strong> {preview.contact_email}</p>
        )}
        {preview.experience_years != null && (
          <p><strong>Experience:</strong> {preview.experience_years} years</p>
        )}
      </div>
      {preview.skills?.length > 0 && (
        <div className="parser-skills">
          <strong>Skills detected:</strong>
          <div className="tag-list">
            {preview.skills.map((s) => (
              <Badge key={s} variant="info">{s}</Badge>
            ))}
          </div>
        </div>
      )}
      <div className="parser-text">
        <strong>Extracted text (preview):</strong>
        <pre>{preview.text?.slice(0, 1200)}{(preview.text?.length || 0) > 1200 ? '…' : ''}</pre>
      </div>
    </Card>
  );
}
