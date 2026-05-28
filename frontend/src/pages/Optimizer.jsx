import { useEffect, useMemo, useState } from 'react';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import Button from '../components/ui/Button.jsx';
import { useResumeStore } from '../store/resumeStore.js';
import { useJobStore } from '../store/jobStore.js';
import { streamOptimizeSection, streamCoverLetter } from '../services/aiService.js';

const SECTION_TABS = [
  { id: 'summary', label: 'Summary/Objective', hints: ['summary', 'objective'] },
  { id: 'experience', label: 'Work Experience', hints: ['experience', 'work experience'] },
  { id: 'skills', label: 'Skills Section', hints: ['skills', 'technical skills'] },
  { id: 'projects', label: 'Projects', hints: ['projects'] },
  { id: 'cover_letter', label: 'Cover Letter', hints: [] },
  { id: 'full', label: 'Full Resume', hints: [] },
];

function extractSectionText(fullText, hints) {
  if (!fullText) return '';
  if (!hints.length) return fullText;
  const lines = fullText.split('\n');
  const start = lines.findIndex((line) =>
    hints.some((hint) => line.trim().toLowerCase().startsWith(hint)),
  );
  if (start < 0) return fullText;

  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) {
    const lower = lines[i].trim().toLowerCase();
    if (SECTION_TABS.some((s) => s.hints.some((h) => lower.startsWith(h)))) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join('\n').trim();
}

function calcAtsPreview(text, job) {
  const source = text.toLowerCase();
  const jobWords = (job.toLowerCase().match(/[a-zA-Z][a-zA-Z+#.]{2,}/g) || []).slice(0, 220);
  const unique = [...new Set(jobWords)];
  const found = unique.filter((w) => source.includes(w)).length;
  return Math.round((found / Math.max(1, unique.length)) * 100);
}

function buildDiffTokens(original, optimized) {
  const originalSet = new Set(original.split(/\s+/).map((w) => w.toLowerCase()));
  const optimizedSet = new Set(optimized.split(/\s+/).map((w) => w.toLowerCase()));
  return {
    added: optimized.split(/\s+/).map((word, idx) => ({
      word,
      key: `a-${idx}-${word}`,
      added: !originalSet.has(word.toLowerCase()),
    })),
    removed: original.split(/\s+/).map((word, idx) => ({
      word,
      key: `r-${idx}-${word}`,
      removed: !optimizedSet.has(word.toLowerCase()),
    })),
  };
}

function inferJobTitle(jobText) {
  const firstLine = String(jobText || '')
    .split('\n')
    .map((l) => l.trim())
    .find(Boolean);
  return firstLine ? firstLine.slice(0, 80) : '';
}

/**
 * AI resume optimizer page.
 */
export default function Optimizer() {
  const currentResume = useResumeStore((s) => s.currentResume);
  const currentJob = useJobStore((s) => s.currentJob);
  const [activeSection, setActiveSection] = useState('summary');
  const [originalText, setOriginalText] = useState('');
  const [optimizedText, setOptimizedText] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');

  const [coverTone, setCoverTone] = useState('professional');
  const [companyName, setCompanyName] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [coverStreaming, setCoverStreaming] = useState(false);
  const [coverError, setCoverError] = useState('');

  const resumeText = currentResume?.raw_text || '';
  const jobText = currentJob?.raw_text || '';

  useEffect(() => {
    if (!resumeText) return;
    const tab = SECTION_TABS.find((s) => s.id === activeSection);
    setOriginalText(extractSectionText(resumeText, tab?.hints || []));
    setOptimizedText('');
  }, [resumeText, activeSection]);

  const beforeScore = useMemo(
    () => calcAtsPreview(resumeText, jobText),
    [resumeText, jobText],
  );
  const afterScore = useMemo(
    () => calcAtsPreview(optimizedText || originalText || resumeText, jobText),
    [optimizedText, originalText, resumeText, jobText],
  );
  const diffTokens = useMemo(
    () => buildDiffTokens(originalText, optimizedText),
    [originalText, optimizedText],
  );

  const optimizeNow = async () => {
    if (!originalText.trim() || !jobText.trim()) return;
    setStreaming(true);
    setError('');
    setOptimizedText('');

    await streamOptimizeSection(
      {
        section_type: activeSection,
        original_text: originalText,
        job_description: jobText,
        tone: 'professional',
      },
      (chunk) => setOptimizedText((prev) => prev + chunk),
      () => setStreaming(false),
      (err) => {
        setError(err.message);
        setStreaming(false);
      },
    );
  };

  const coverJobTitle = useMemo(() => inferJobTitle(jobText), [jobText]);

  const generateCover = async () => {
    if (!resumeText.trim() || !jobText.trim()) return;
    setCoverStreaming(true);
    setCoverError('');
    setCoverLetter('');

    await streamCoverLetter(
      {
        resume_text: resumeText,
        job_description: jobText,
        job_title: coverJobTitle,
        company_name: companyName,
        tone: coverTone,
      },
      (chunk) => setCoverLetter((prev) => prev + chunk),
      () => setCoverStreaming(false),
      (err) => {
        setCoverError(err?.message || String(err));
        setCoverStreaming(false);
      },
    );
  };

  const copyCoverLetter = async () => {
    if (!coverLetter.trim()) return;
    await navigator.clipboard.writeText(coverLetter);
  };

  const copyOptimized = async () => {
    if (!optimizedText.trim()) return;
    await navigator.clipboard.writeText(optimizedText);
  };

  const acceptToClipboard = async () => {
    await navigator.clipboard.writeText(optimizedText || originalText);
  };

  const downloadDocx = async () => {
    const text = optimizedText || originalText;
    if (!text.trim()) return;

    const doc = new Document({
      sections: [
        {
          children: text.split('\n').map((line) => new Paragraph({ children: [new TextRun(line)] })),
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `optimized-${activeSection}.docx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const safeOriginal = originalText || '';
  const safeOptimized = optimizedText || '';

  return (
    <div>
      <h1 className="page-title">AI Resume Optimizer</h1>
      <p className="page-subtitle">
        Rewrite each section with job-specific, ATS-friendly language.
      </p>

      <div className="opt-tabs">
        {SECTION_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`opt-tab ${activeSection === tab.id ? 'opt-tab--active' : ''}`}
            onClick={() => {
              setActiveSection(tab.id);
              setError('');
              setOptimizedText('');
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeSection === 'cover_letter' ? (
        <div className="opt-layout" style={{ gridTemplateColumns: '1fr' }}>
          <section className="opt-panel">
            <h3>Cover Letter Generator</h3>
            <p className="page-subtitle" style={{ marginTop: '-0.25rem' }}>
              Generate a tailored cover letter from your resume and job description.
            </p>

            <div className="optimizer-section">
              <h4>Company & Tone</h4>
              <label style={{ display: 'block', marginTop: '0.75rem' }}>
                <span style={{ display: 'block', marginBottom: '0.25rem' }}>Company name</span>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g., Google"
                  style={{ width: '100%', padding: '0.6rem', borderRadius: 10, border: '1px solid rgba(148,163,184,0.28)', background: 'rgba(11, 16, 36, 0.72)', color: 'inherit' }}
                />
              </label>
              <label style={{ display: 'block', marginTop: '0.75rem' }}>
                <span style={{ display: 'block', marginBottom: '0.25rem' }}>Tone</span>
                <select
                  value={coverTone}
                  onChange={(e) => setCoverTone(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: 10, border: '1px solid rgba(148,163,184,0.28)', background: 'rgba(11, 16, 36, 0.72)', color: 'inherit' }}
                >
                  <option value="professional">Professional</option>
                  <option value="warm">Warm</option>
                  <option value="confident">Confident</option>
                </select>
              </label>
              <div className="opt-actions" style={{ marginTop: '1rem' }}>
                <Button onClick={generateCover} loading={coverStreaming}>
                  Generate
                </Button>
                <Button variant="secondary" onClick={generateCover} loading={coverStreaming}>
                  Regenerate
                </Button>
                <Button variant="ghost" onClick={copyCoverLetter}>
                  Copy
                </Button>
              </div>
              {coverError ? <div className="error-banner" style={{ marginTop: '0.75rem' }}>{coverError}</div> : null}
            </div>

            <div className="opt-stream-box" style={{ marginTop: '1rem' }}>
              <pre style={{ whiteSpace: 'pre-wrap' }}>
                {coverLetter || 'Click Generate to stream your cover letter...'}
              </pre>
              {coverStreaming ? <span className="insight-cursor">▊</span> : null}
            </div>
          </section>
        </div>
      ) : (
        <>
        <div className="opt-layout">
        <section className="opt-panel">
          <h3>Original</h3>
          <textarea
            className="opt-textarea"
            value={safeOriginal}
            onChange={(e) => setOriginalText(e.target.value)}
            rows={20}
            placeholder="Original section text..."
          />
          <div className="opt-diff">
            {diffTokens.removed.map((token) => (
              <span key={token.key} className={token.removed ? 'diff-removed' : ''}>
                {token.word}{' '}
              </span>
            ))}
          </div>
        </section>

        <section className="opt-panel">
          <h3>AI Optimized</h3>
          <div className="opt-stream-box">
            <pre>{safeOptimized || 'Click Regenerate to stream optimized text...'}</pre>
            {streaming ? <span className="insight-cursor">▊</span> : null}
          </div>
          <div className="opt-diff">
            {diffTokens.added.map((token) => (
              <span key={token.key} className={token.added ? 'diff-added' : ''}>
                {token.word}{' '}
              </span>
            ))}
          </div>

          {error ? (
            <div className="error-banner">
              {error}
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={optimizeNow}
                style={{ marginLeft: '0.75rem' }}
              >
                Retry
              </button>
            </div>
          ) : null}

          <div className="opt-actions">
            <Button onClick={acceptToClipboard}>Accept</Button>
            <Button variant="secondary" onClick={optimizeNow} loading={streaming}>
              Regenerate
            </Button>
            <Button variant="ghost" onClick={copyOptimized}>Copy</Button>
            <Button variant="ghost" onClick={downloadDocx}>Download DOCX</Button>
          </div>
        </section>
      </div>

      <section className="opt-score-preview">
        <h3>New ATS Score Preview</h3>
        <div className="opt-score-compare">
          <div>
            <span>Before</span>
            <strong>{beforeScore}%</strong>
          </div>
          <div>
            <span>After</span>
            <strong>{afterScore}%</strong>
          </div>
        </div>
        <div className="opt-score-bars">
          <div className="opt-bar">
            <span className="opt-bar__fill opt-bar__fill--before" style={{ width: `${beforeScore}%` }} />
          </div>
          <div className="opt-bar">
            <span className="opt-bar__fill opt-bar__fill--after" style={{ width: `${afterScore}%` }} />
          </div>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
