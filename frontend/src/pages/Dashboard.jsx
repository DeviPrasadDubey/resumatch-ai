import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { keywordSuggest } from '../services/aiService.js';
import Modal from '../components/ui/Modal.jsx';

/* ─── Score helpers ──────────────────────────────────────────────────────── */
function scoreColor(score) {
  if (score >= 71) return '#00E676';
  if (score >= 40) return '#FFA502';
  return '#FF4757';
}

function scoreLabel(score) {
  if (score < 40) return 'Weak Match';
  if (score <= 70) return 'Good Match';
  return 'Strong Match';
}

function keywordWeight(keyword) {
  const len = String(keyword || '').length;
  if (len >= 10) return 'High';
  if (len >= 6) return 'Medium';
  return 'Low';
}

function keywordToString(kw) {
  if (!kw) return '';
  if (typeof kw === 'string') return kw;
  if (typeof kw === 'object' && kw.keyword) return String(kw.keyword);
  return '';
}

function inferResumeSection(keyword) {
  const k = String(keyword || '').toLowerCase();
  if (/(python|java|javascript|typescript|react|sql|aws|gcp|azure|docker|kubernetes|k8s|terraform|spark|pandas|numpy|ml|machine learning|nlp|airflow|dbt|tableau|power bi|etl)/i.test(k)) return 'skills';
  if (/(leadership|stakeholder|communication|collaborat|managed|mentored|experience|impact|delivery|project)/i.test(k)) return 'experience';
  if (/(project|portfolio|github|open source)/i.test(k)) return 'projects';
  if (/(certification|certified|scrum|aws certified|pmp)/i.test(k)) return 'certifications';
  return 'summary';
}

/* ─── Dashboard ──────────────────────────────────────────────────────────── */
export default function Dashboard() {
  const navigate = useNavigate();

  /* Read analysis from localStorage (set by Analyzer after successful call) */
  const [analysisData, setAnalysisData] = useState(null);
  const [animatedScore, setAnimatedScore] = useState(0);
  const [kwSuggestOpen, setKwSuggestOpen] = useState(false);
  const [kwSuggestKeyword, setKwSuggestKeyword] = useState('');
  const [kwSuggestions, setKwSuggestions] = useState([]);
  const [kwSuggestLoading, setKwSuggestLoading] = useState(false);
  const [kwSuggestError, setKwSuggestError] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('analysisResult');
    if (stored) {
      try {
        setAnalysisData(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse analysis result', e);
      }
    }
  }, []);

  /* Derive scores */
  const overall = analysisData?.overall_score ?? 0;
  const ringColor = scoreColor(overall);
  const ringCircumference = 2 * Math.PI * 74;
  const ringOffset = ringCircumference * (1 - animatedScore / 100);

  const keywordScore = analysisData?.keyword_score ?? 0;
  const skillsScore = analysisData?.skills_score ?? 0;
  const experienceScore = analysisData?.experience_score ?? 0;

  const missingKeywordStrings = useMemo(
    () => (analysisData?.missing_keywords || []).map(keywordToString).filter(Boolean),
    [analysisData],
  );
  const matchedKeywordStrings = useMemo(
    () => (analysisData?.matched_keywords || []).map(keywordToString).filter(Boolean),
    [analysisData],
  );

  /* Radar chart data */
  const radarData = useMemo(() => {
    if (!analysisData) return [];
    const rd = analysisData?.radar_data || {};
    const clamp = (v) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0));
    return [
      { category: 'Keyword Match', resume: clamp(rd['Keyword Match'] ?? keywordScore), job: 90 },
      { category: 'Semantic', resume: clamp(rd['Semantic'] ?? analysisData?.semantic_score ?? 0), job: 90 },
      { category: 'Skills', resume: clamp(rd['Skills'] ?? skillsScore), job: 90 },
      { category: 'Experience', resume: clamp(rd['Experience'] ?? experienceScore), job: 90 },
      { category: 'Education', resume: clamp(rd['Education'] ?? analysisData?.education_score ?? 0), job: 90 },
    ];
  }, [analysisData, keywordScore, skillsScore, experienceScore]);

  /* Score ring animation */
  useEffect(() => {
    if (!analysisData) return;
    let raf = 0;
    const start = performance.now();
    const duration = 900;
    const animate = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setAnimatedScore(Math.round(overall * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [analysisData, overall]);

  /* AI Insights from result (already computed by backend) */
  const insights = analysisData?.ai_insights || {};
  const strengths = Array.isArray(insights?.strengths) && insights.strengths.length
    ? insights.strengths
    : ['Strong technical background detected', 'Relevant experience found', 'Good education match'];
  const weaknesses = Array.isArray(insights?.weaknesses) && insights.weaknesses.length
    ? insights.weaknesses
    : ['Some keywords are missing', 'Could quantify achievements more', 'Skill gaps exist'];
  const actions = Array.isArray(insights?.actions)
    ? insights.actions
    : Array.isArray(insights?.recommendations)
      ? insights.recommendations.map((r) => (typeof r === 'object' ? r.action : r))
      : ['Add missing keywords to Skills section', 'Quantify your impact with numbers', 'Tailor your summary to the job'];

  /* Empty state */
  if (!analysisData) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <h1 className="page-title">Dashboard</h1>
        <p style={{ color: '#94a3b8', marginBottom: '1.5rem' }}>No analysis found. Run the analyzer first.</p>
        <button
          className="btn btn--primary btn--md"
          onClick={() => navigate('/analyzer')}
        >
          Go to Analyzer
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Detailed ATS and optimization analysis for your resume.</p>

      {/* ── Score Ring ── */}
      <motion.section
        className="dash-score"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="score-ring-wrap">
          <svg viewBox="0 0 180 180" className="score-ring">
            <circle cx="90" cy="90" r="74" className="score-ring__bg" />
            <motion.circle
              cx="90" cy="90" r="74"
              className="score-ring__fg"
              stroke={ringColor}
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              initial={{ strokeDashoffset: ringCircumference }}
              animate={{ strokeDashoffset: ringOffset }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
          </svg>
          <div className="score-ring__center">
            <span>{animatedScore}%</span>
            <small>{scoreLabel(overall)}</small>
          </div>
        </div>
        <div className="dash-subscores">
          <div><strong>{Math.round(keywordScore)}%</strong><span>Keyword Match</span></div>
          <div><strong>{Math.round(skillsScore)}%</strong><span>Skills Match</span></div>
          <div><strong>{Math.round(experienceScore)}%</strong><span>Experience Match</span></div>
        </div>
      </motion.section>

      {/* ── Keywords ── */}
      <section className="dash-keywords grid-2">
        <div className="dash-card">
          <h3>✅ Keywords Found</h3>
          <div className="dash-keyword-list">
            {matchedKeywordStrings.map((kw) => (
              <span key={kw} className="kw kw--found">
                {kw}<small>{keywordWeight(kw)}</small>
              </span>
            ))}
            {!matchedKeywordStrings.length && <p className="text-muted">No matched keywords.</p>}
          </div>
        </div>
        <div className="dash-card">
          <h3>❌ Missing Keywords</h3>
          <div className="dash-keyword-list">
            {missingKeywordStrings.map((kw) => (
              <button
                key={kw}
                type="button"
                className="kw kw--miss"
                onClick={async () => {
                  setKwSuggestError('');
                  setKwSuggestKeyword(kw);
                  setKwSuggestions([]);
                  setKwSuggestOpen(true);
                  setKwSuggestLoading(true);
                  try {
                    const res = await keywordSuggest({
                      keyword: kw,
                      resume_section: inferResumeSection(kw),
                      context: { keyword_score: keywordScore },
                    });
                    setKwSuggestions(res?.suggestions || []);
                  } catch (err) {
                    setKwSuggestError(err?.message || String(err));
                  } finally {
                    setKwSuggestLoading(false);
                  }
                }}
              >
                {kw}<small>{keywordWeight(kw)}</small>
              </button>
            ))}
            {!missingKeywordStrings.length && <p className="text-muted">No missing keywords found.</p>}
          </div>
        </div>
      </section>

      {/* ── Radar Chart ── */}
      <section className="dash-card">
        <h3>Skill Gap Radar Chart</h3>
        <div style={{ width: '100%', height: 340 }}>
          <ResponsiveContainer>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(148,163,184,0.25)" />
              <PolarAngleAxis dataKey="category" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#94a3b8' }} />
              <Radar name="Your Resume" dataKey="resume" stroke="#F5C842" fill="#F5C84222" fillOpacity={1} />
              <Radar name="Job Requires" dataKey="job" stroke="#E8A020" fill="#E8A02022" fillOpacity={1} />
              <Legend />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* ── AI Insights Panel (3 cards) ── */}
      <section className="dash-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0 }}>AI Insights Panel</h3>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
            background: '#F5C84215', color: '#F5C842', border: '1px solid #F5C84230',
            borderRadius: '999px', padding: '0.2rem 0.65rem',
            fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.02em',
          }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
            </svg>
            Powered by Gemini AI
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          {/* Strengths — green */}
          <div style={{ background: '#00E67610', border: '1px solid #00E67630', borderRadius: '10px', padding: '1rem' }}>
            <h4 style={{ color: '#00E676', marginBottom: '0.6rem' }}>💪 Strengths</h4>
            <ul style={{ paddingLeft: '1.2rem', margin: 0, color: '#cbd5e1' }}>
              {strengths.map((s, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{s}</li>)}
            </ul>
          </div>

          {/* Weaknesses — orange */}
          <div style={{ background: '#FFA50210', border: '1px solid #FFA50230', borderRadius: '10px', padding: '1rem' }}>
            <h4 style={{ color: '#FFA502', marginBottom: '0.6rem' }}>⚠️ Weaknesses</h4>
            <ul style={{ paddingLeft: '1.2rem', margin: 0, color: '#cbd5e1' }}>
              {weaknesses.map((w, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{w}</li>)}
            </ul>
          </div>

          {/* Actions — gold */}
          <div style={{ background: '#F5C84215', border: '1px solid #F5C84230', borderRadius: '10px', padding: '1rem' }}>
            <h4 style={{ color: '#F5C842', marginBottom: '0.6rem' }}>🎯 Actions</h4>
            <ol style={{ paddingLeft: '1.2rem', margin: 0, color: '#cbd5e1' }}>
              {actions.map((a, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{typeof a === 'object' ? a.action || JSON.stringify(a) : a}</li>)}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Strengths & Weaknesses summary ── */}
      {(analysisData?.strengths?.length || analysisData?.weaknesses?.length) ? (
        <section className="dash-keywords grid-2">
          <div className="dash-card">
            <h3>📈 Resume Strengths</h3>
            <ul style={{ paddingLeft: '1.2rem', color: '#cbd5e1' }}>
              {(analysisData.strengths || []).map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
          <div className="dash-card">
            <h3>📉 Resume Weaknesses</h3>
            <ul style={{ paddingLeft: '1.2rem', color: '#cbd5e1' }}>
              {(analysisData.weaknesses || []).map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ── Action buttons ── */}
      <section className="dash-actions">
        <button type="button" className="btn btn--primary btn--md" onClick={() => navigate('/optimizer')}>
          Optimize Resume with AI
        </button>
        <button type="button" className="btn btn--secondary btn--md" onClick={() => navigate('/compare')}>
          Compare with More Jobs
        </button>
        <button type="button" className="btn btn--secondary btn--md" onClick={() => navigate('/analyzer')}>
          Analyze Another
        </button>
      </section>

      {/* ── Keyword Suggest Modal ── */}
      <Modal
        open={kwSuggestOpen}
        onClose={() => setKwSuggestOpen(false)}
        title={`Keyword suggestions: ${kwSuggestKeyword}`}
      >
        {kwSuggestError ? <p className="error-banner">{kwSuggestError}</p> : null}
        {kwSuggestLoading ? <p>Generating suggestions...</p> : null}
        {!kwSuggestLoading && kwSuggestions?.length ? (
          <div className="optimizer-section">
            <h4>Ways to include it</h4>
            <ul>
              {kwSuggestions.map((s, idx) => (
                <li key={`${idx}-${s.text}`}>
                  <p style={{ marginBottom: 0 }}><strong>{s.section || 'Section'}</strong></p>
                  <p style={{ marginTop: 0 }}>{s.text}</p>
                  {s.example ? <p className="text-muted" style={{ marginTop: 0 }}>{s.example}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {!kwSuggestLoading && !kwSuggestions?.length && !kwSuggestError ? (
          <p className="text-muted">No suggestions returned.</p>
        ) : null}
      </Modal>
    </div>
  );
}
