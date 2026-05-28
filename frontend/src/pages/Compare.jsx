import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import { useResumeStore } from '../store/resumeStore.js';
import { useJobStore } from '../store/jobStore.js';
import { compareMultiple } from '../services/matchService.js';

/* ─── helpers ─────────────────────────────────────────────── */
const scoreVariant = (score) => {
  if (score >= 75) return 'cell--good';
  if (score >= 50) return 'cell--ok';
  return 'cell--bad';
};

const expVariant = (fit) => {
  if (fit === 'Strong') return 'cell--good';
  if (fit === 'Good') return 'cell--ok';
  return 'cell--bad';
};

const missingVariant = (n) => {
  if (n <= 2) return 'cell--good';
  if (n <= 6) return 'cell--ok';
  return 'cell--bad';
};

const recVariant = (rec) => {
  if (rec === 'Apply') return 'cell--good';
  if (rec === 'Consider') return 'cell--ok';
  return 'cell--bad';
};

const BAR_COLORS = {
  ats:     '#F5C842', /* gold     — was cyan   #22d3ee */
  keyword: '#E8A020', /* deep gold— was blue   #60a5fa */
  skills:  '#D4880A', /* amber    — was purple #a78bfa */
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="cmp-tooltip">
      <p className="cmp-tooltip__label">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.fill }}>
          {p.name}: <strong>{p.value}%</strong>
        </p>
      ))}
    </div>
  );
};

/* ─── empty state ─────────────────────────────────────────── */
function NoResume() {
  const navigate = useNavigate();
  return (
    <motion.div
      className="cmp-no-resume"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="cmp-no-resume__icon">📄</div>
      <h2>No Resume Uploaded Yet</h2>
      <p className="text-muted">
        Parse and analyse a resume in the Analyzer before comparing jobs.
      </p>
      <Button onClick={() => navigate('/analyzer')} style={{ marginTop: '1rem' }}>
        Go to Analyzer →
      </Button>
    </motion.div>
  );
}

/* ─── resume preview card ─────────────────────────────────── */
function ResumeContextCard({ resume }) {
  const [expanded, setExpanded] = useState(false);
  const preview = resume.raw_text?.slice(0, 400) ?? '';
  const hasMore = (resume.raw_text?.length ?? 0) > 400;

  return (
    <motion.div
      className="cmp-resume-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="cmp-resume-card__header">
        <div className="cmp-resume-card__icon">📋</div>
        <div>
          <p className="cmp-resume-card__filename">{resume.filename ?? 'Uploaded Resume'}</p>
          <p className="text-muted" style={{ fontSize: '0.82rem' }}>
            Resume loaded — ready to compare
          </p>
        </div>
        <div className="cmp-resume-card__pills">
          {resume.skills?.slice(0, 5).map((s) => (
            <span key={s} className="cmp-skill-pill">{s}</span>
          ))}
          {(resume.skills?.length ?? 0) > 5 && (
            <span className="cmp-skill-pill cmp-skill-pill--more">
              +{resume.skills.length - 5}
            </span>
          )}
        </div>
      </div>

      <div className={`cmp-resume-card__text ${expanded ? 'cmp-resume-card__text--full' : ''}`}>
        <pre>{expanded ? resume.raw_text : preview}</pre>
        {hasMore && (
          <button
            type="button"
            className="cmp-expand-btn"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? '▲ Collapse' : '▼ Show full resume'}
          </button>
        )}
      </div>

      <div className="cmp-resume-card__meta">
        {resume.contact_email && (
          <span className="cmp-meta-chip">✉ {resume.contact_email}</span>
        )}
        {resume.experience_years != null && (
          <span className="cmp-meta-chip">🗓 {resume.experience_years} yrs exp.</span>
        )}
        {resume.education && (
          <span className="cmp-meta-chip">🎓 {resume.education}</span>
        )}
      </div>
    </motion.div>
  );
}

/* ─── JD input card ───────────────────────────────────────── */
function JobCard({ job, index, canRemove, onChange, onRemove }) {
  const charCount = job.description.length;
  const ready = job.title.trim() && charCount >= 200;

  return (
    <motion.div
      className={`cmp-jd-card ${ready ? 'cmp-jd-card--ready' : ''}`}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      layout
    >
      <div className="cmp-jd-card__head">
        <span className="cmp-jd-card__num">Job {index + 1}</span>
        {ready && <span className="cmp-jd-ready-dot" title="Ready" />}
        {canRemove && (
          <button
            type="button"
            className="cmp-jd-remove"
            onClick={onRemove}
            title="Remove this job"
          >
            ✕
          </button>
        )}
      </div>

      <div className="cmp-jd-fields">
        <label className="cmp-jd-label">
          <span>Job Title *</span>
          <input
            value={job.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="e.g., Senior Data Engineer"
            className="cmp-jd-input"
          />
        </label>
        <label className="cmp-jd-label">
          <span>Company</span>
          <input
            value={job.company}
            onChange={(e) => onChange({ company: e.target.value })}
            placeholder="Optional"
            className="cmp-jd-input"
          />
        </label>
      </div>

      <label className="cmp-jd-label" style={{ marginTop: '0.6rem' }}>
        <span>Job Description *</span>
        <textarea
          value={job.description}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={9}
          className="cmp-jd-textarea"
          placeholder="Paste the full job description here (min 200 characters)…"
        />
      </label>
      <div className={`cmp-jd-charcount ${charCount < 200 ? 'cmp-jd-charcount--warn' : ''}`}>
        {charCount} / 200 chars minimum
      </div>
    </motion.div>
  );
}

/* ─── results table ───────────────────────────────────────── */
const CRITERIA = [
  {
    key: 'ats',
    label: 'ATS Score',
    render: (r) => `${Math.round(r.scores?.ats ?? 0)}%`,
    variant: (r) => scoreVariant(r.scores?.ats ?? 0),
  },
  {
    key: 'keyword',
    label: 'Keyword Match',
    render: (r) => `${Math.round(r.scores?.keyword ?? 0)}%`,
    variant: (r) => scoreVariant(r.scores?.keyword ?? 0),
  },
  {
    key: 'skills',
    label: 'Skills Match',
    render: (r) => `${Math.round(r.skills_match ?? 0)}%`,
    variant: (r) => scoreVariant(r.skills_match ?? 0),
  },
  {
    key: 'exp',
    label: 'Experience Fit',
    render: (r) => r.experience_fit ?? '—',
    variant: (r) => expVariant(r.experience_fit),
  },
  {
    key: 'missing',
    label: 'Missing Keywords',
    render: (r) => r.missing_keywords?.length ?? '—',
    variant: (r) => missingVariant(r.missing_keywords?.length ?? 99),
  },
  {
    key: 'rec',
    label: 'Recommendation',
    render: (r) => r.recommendation ?? '—',
    variant: (r) => recVariant(r.recommendation),
  },
];

function ResultsTable({ results, bestIndex, expandedIndex, onToggle }) {
  return (
    <motion.div
      className="cmp-table-wrap"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
    >
      <table className="cmp-table">
        <thead>
          <tr>
            <th className="cmp-th--criteria">Criteria</th>
            {results.map((r, idx) => (
              <th
                key={idx}
                className="cmp-th--job"
                onClick={() => onToggle(idx)}
                title="Click to expand full analysis"
              >
                <div className="cmp-th-inner">
                  <span className="cmp-th-title">{r.title || `Job ${idx + 1}`}</span>
                  {idx === bestIndex && (
                    <span className="cmp-best-pill">⭐ Best Match</span>
                  )}
                </div>
                {r.company && (
                  <span className="cmp-th-company">{r.company}</span>
                )}
                <span className="cmp-th-overall">
                  {Math.round(r.scores?.overall ?? 0)}% overall
                </span>
                <span className="cmp-th-hint text-muted">
                  {expandedIndex === idx ? '▲ collapse' : '▼ expand'}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CRITERIA.map((crit) => (
            <tr key={crit.key} className="cmp-row">
              <td className="cmp-td--label">{crit.label}</td>
              {results.map((r, idx) => (
                <td
                  key={idx}
                  className={`cmp-td--value ${crit.variant(r)} ${expandedIndex === idx ? 'cmp-td--active' : ''}`}
                  onClick={() => onToggle(idx)}
                >
                  {crit.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </motion.div>
  );
}

/* ─── expanded job detail ─────────────────────────────────── */
function ExpandedJob({ result, index }) {
  return (
    <motion.div
      className="cmp-expanded"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.22 }}
    >
      <h3 className="cmp-expanded__title">
        Full Analysis — {result.title || `Job ${index + 1}`}
        {result.company && <span className="text-muted"> @ {result.company}</span>}
      </h3>

      <div className="cmp-expanded__grid">
        <div>
          <h4>✅ Matched Keywords ({result.matched_keywords?.length ?? 0})</h4>
          <div className="dash-keyword-list" style={{ marginTop: '0.5rem' }}>
            {(result.matched_keywords ?? []).map((kw) => (
              <span key={kw} className="kw kw--found">{kw}</span>
            ))}
            {!result.matched_keywords?.length && (
              <span className="text-muted">None matched</span>
            )}
          </div>
        </div>

        <div>
          <h4>❌ Missing Keywords ({result.missing_keywords?.length ?? 0})</h4>
          <div className="dash-keyword-list" style={{ marginTop: '0.5rem' }}>
            {(result.missing_keywords ?? []).map((kw) => (
              <span key={kw} className="kw kw--miss">{kw}</span>
            ))}
            {!result.missing_keywords?.length && (
              <span className="text-muted" style={{ color: '#a7f3d0' }}>All keywords matched! 🎉</span>
            )}
          </div>
        </div>

        {result.suggestions?.length > 0 && (
          <div className="cmp-expanded__suggestions">
            <h4>💡 Improvement Suggestions</h4>
            <ul className="cmp-sugg-list">
              {result.suggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="cmp-expanded__scores">
          <h4>Score Breakdown</h4>
          <div className="cmp-score-bars">
            {[
              { label: 'ATS Score', value: result.scores?.ats ?? 0 },
              { label: 'Keyword Match', value: result.scores?.keyword ?? 0 },
              { label: 'Semantic Match', value: result.scores?.semantic ?? 0 },
              { label: 'Skills Match', value: result.skills_match ?? 0 },
            ].map(({ label, value }) => (
              <div key={label} className="cmp-score-bar-row">
                <div className="cmp-score-bar-meta">
                  <span>{label}</span>
                  <span>{Math.round(value)}%</span>
                </div>
                <div className="cmp-score-bar-track">
                  <motion.div
                    className="cmp-score-bar-fill"
                    style={{ backgroundColor: value >= 75 ? '#10b981' : value >= 50 ? '#f59e0b' : '#ef4444' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, value)}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── comparison bar chart ────────────────────────────────── */
function ComparisonChart({ results }) {
  const data = results.map((r, idx) => ({
    name: r.title ? (r.title.length > 14 ? r.title.slice(0, 14) + '…' : r.title) : `Job ${idx + 1}`,
    'ATS Score': Math.round(r.scores?.ats ?? 0),
    'Keyword Match': Math.round(r.scores?.keyword ?? 0),
    'Skills Match': Math.round(r.skills_match ?? 0),
  }));

  return (
    <motion.div
      className="cmp-chart-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
    >
      <h3>Score Comparison Chart</h3>
      <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>
        Grouped bars: ATS Score · Keyword Match · Skills Match
      </p>
      <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer>
          <BarChart data={data} barCategoryGap="28%" barGap={3}>
            <CartesianGrid stroke="rgba(148,163,184,0.14)" strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: '#cbd5e1', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ paddingTop: '0.75rem', fontSize: '0.85rem', color: '#cbd5e1' }}
            />
            <Bar dataKey="ATS Score" fill={BAR_COLORS.ats} radius={[6, 6, 0, 0]} maxBarSize={36}>
              {data.map((_, i) => <Cell key={i} fill={BAR_COLORS.ats} />)}
            </Bar>
            <Bar dataKey="Keyword Match" fill={BAR_COLORS.keyword} radius={[6, 6, 0, 0]} maxBarSize={36} />
            <Bar dataKey="Skills Match" fill={BAR_COLORS.skills} radius={[6, 6, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

/* ─── main page ───────────────────────────────────────────── */
export default function Compare() {
  const currentResume = useResumeStore((s) => s.currentResume);
  const resumeText = currentResume?.raw_text ?? '';

  const [jobs, setJobs] = useState([
    { id: 1, title: '', company: '', description: '' },
    { id: 2, title: '', company: '', description: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);
  const [expandedIndex, setExpandedIndex] = useState(null);

  const canAdd = jobs.length < 5;
  const canCompare =
    resumeText.trim().length >= 50 &&
    jobs.every((j) => j.title.trim() && j.description.trim().length >= 200);

  const addJob = () => {
    if (!canAdd) return;
    setJobs((prev) => [
      ...prev,
      { id: Date.now(), title: '', company: '', description: '' },
    ]);
  };

  const removeJob = (id) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  const updateJob = (id, patch) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  };

  const toggleExpand = (idx) => {
    setExpandedIndex((prev) => (prev === idx ? null : idx));
  };

  const runCompareAll = async () => {
    setLoading(true);
    setError('');
    setResults(null);
    setExpandedIndex(null);
    try {
      const payload = {
        resume_text: resumeText,
        jobs: jobs.map((j) => ({
          title: j.title.trim(),
          company: j.company.trim() || null,
          description: j.description.trim(),
        })),
      };
      const data = await compareMultiple(payload);
      setResults(data);
      // Auto-expand the best match
      if (data.best_index != null) {
        setExpandedIndex(data.best_index);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const readyCount = jobs.filter(
    (j) => j.title.trim() && j.description.length >= 200,
  ).length;

  return (
    <div className="cmp-page">
      {/* ── page header ── */}
      <div className="cmp-page-header">
        <div>
          <h1 className="page-title">Compare Jobs</h1>
          <p className="page-subtitle">
            Compare your resume against up to 5 job descriptions simultaneously
            and find your best match.
          </p>
        </div>
        <div className="cmp-page-header__chips">
          <span className="cmp-chip">
            {jobs.length} / 5 jobs
          </span>
          <span className={`cmp-chip ${readyCount === jobs.length ? 'cmp-chip--good' : ''}`}>
            {readyCount} ready
          </span>
        </div>
      </div>

      {/* ── resume context ── */}
      {!resumeText ? (
        <NoResume />
      ) : (
        <ResumeContextCard resume={currentResume} />
      )}

      {/* ── JD input section ── */}
      {resumeText && (
        <section style={{ marginTop: '2rem' }}>
          <div className="cmp-section-head">
            <h2 className="landing2-h2" style={{ fontSize: '1.45rem' }}>
              Job Descriptions
            </h2>
            <Button
              variant="ghost"
              onClick={addJob}
              disabled={!canAdd}
              title={!canAdd ? 'Maximum 5 jobs' : 'Add another job'}
            >
              + Add Another Job
            </Button>
          </div>

          <AnimatePresence mode="popLayout">
            <div className="cmp-jd-grid">
              {jobs.map((job, idx) => (
                <JobCard
                  key={job.id}
                  job={job}
                  index={idx}
                  canRemove={jobs.length > 2}
                  onChange={(patch) => updateJob(job.id, patch)}
                  onRemove={() => removeJob(job.id)}
                />
              ))}
            </div>
          </AnimatePresence>

          <div className="cmp-compare-bar">
            <Button
              size="lg"
              onClick={runCompareAll}
              loading={loading}
              disabled={!canCompare || loading}
            >
              {loading ? 'Analysing…' : `Compare All ${jobs.length} Jobs →`}
            </Button>
            {!canCompare && !loading && (
              <span className="text-muted cmp-hint">
                Fill all job titles + 200-char descriptions to enable
              </span>
            )}
            {error && <p className="error-banner">{error}</p>}
          </div>
        </section>
      )}

      {/* ── results ── */}
      <AnimatePresence>
        {results?.results?.length > 0 && (
          <motion.section
            className="cmp-results"
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="cmp-results-header">
              <h2 className="landing2-h2" style={{ fontSize: '1.45rem' }}>
                Analysis Results
              </h2>
              <span className="cmp-best-label">
                🏆 Best Match:{' '}
                <strong>
                  {results.results[results.best_index]?.title ||
                    `Job ${results.best_index + 1}`}
                </strong>
              </span>
            </div>

            {/* Table */}
            <ResultsTable
              results={results.results}
              bestIndex={results.best_index}
              expandedIndex={expandedIndex}
              onToggle={toggleExpand}
            />

            {/* Expanded detail panel */}
            <AnimatePresence mode="wait">
              {expandedIndex != null && (
                <ExpandedJob
                  key={expandedIndex}
                  result={results.results[expandedIndex]}
                  index={expandedIndex}
                />
              )}
            </AnimatePresence>

            {/* Chart */}
            <ComparisonChart results={results.results} />
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
