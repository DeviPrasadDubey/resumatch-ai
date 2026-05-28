import { useState } from 'react';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';

/**
 * Job description input form.
 * @param {Object} props
 * @param {(data: { title: string, company: string, raw_text: string }) => Promise<void>} props.onSubmit
 * @param {boolean} [props.loading]
 */
export default function JobDescInput({ onSubmit, loading }) {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [rawText, setRawText] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit({ title, company, raw_text: rawText });
  };

  return (
    <Card title="Job Description">
      <form className="job-form" onSubmit={handleSubmit}>
        <label>
          Job Title *
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Senior Software Engineer"
            required
          />
        </label>
        <label>
          Company
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme Corp"
          />
        </label>
        <label>
          Job Description *
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste the full job description here..."
            rows={12}
            required
            minLength={10}
          />
        </label>
        <Button type="submit" loading={loading} disabled={!title || rawText.length < 10}>
          Save Job Description
        </Button>
      </form>
    </Card>
  );
}
