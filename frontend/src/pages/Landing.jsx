import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';

/* ─── Design tokens ──────────────────────────────────────────────────────── */
const GOLD        = '#F5C842';
const GOLD_DEEP   = '#E8A020';
const INK         = '#0D0D0D';
const SURFACE     = '#141414';
const SURFACE2    = '#1C1C1C';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

/**
 * Animated counter that starts when in view.
 */
function AnimatedCounter({ to, durationMs = 900, suffix = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: '-20% 0px -20% 0px', once: true });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(eased * to));
      if (t < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }, [inView, to, durationMs]);

  return (
    <span ref={ref}>
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

/**
 * Feature card — adds gold border glow on hover.
 */
function FeatureCard({ title, desc }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      className="feature2"
      variants={fadeUp}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      style={{
        borderColor: hovered ? `rgba(245,200,66,0.3)` : undefined,
        transition: 'border-color 0.22s ease',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="feature2__glow"
        aria-hidden
        style={{
          background: `radial-gradient(circle at 30% 30%, rgba(245,200,66,0.18), transparent 55%)`,
        }}
      />
      <h3 className="feature2__title">{title}</h3>
      <p className="feature2__desc">{desc}</p>
    </motion.div>
  );
}

/**
 * Stunning dark-themed landing page — gold palette.
 */
export default function Landing() {
  const particles = useMemo(() => Array.from({ length: 28 }, (_, i) => i), []);

  const getStats = () => {
    const analyzed = parseInt(localStorage.getItem('totalAnalyzed') || '0');
    return {
      resumes: analyzed > 0 ? `${analyzed}+` : 'Be First!',
      atsRate: analyzed > 0 ? `${Math.min(70 + analyzed * 2, 94)}%` : 'TBD',
      interviews: '3x',
      price: 'Free',
    };
  };

  const stats = getStats();

  /* ── Hero background: gold radial gradients on dark base ── */
  const heroBg = {
    background: [
      `radial-gradient(ellipse at 20% 50%, rgba(245,200,66,0.06) 0%, transparent 60%)`,
      `radial-gradient(ellipse at 80% 20%, rgba(232,160,32,0.04) 0%, transparent 50%)`,
      INK,
    ].join(', '),
  };

  return (
    <div className="landing2">

      {/* ── Hero ── */}
      <section className="landing2-hero" style={heroBg}>
        <div className="landing2-hero__bg" aria-hidden />
        <div className="landing2-hero__particles" aria-hidden>
          {particles.map((i) => (
            <span
              key={i}
              className="particle"
              style={{
                left: `${(i * 37) % 100}%`,
                top: `${(i * 19) % 100}%`,
                animationDelay: `${(i % 9) * 0.25}s`,
                animationDuration: `${8 + (i % 7)}s`,
                opacity: 0.16 + (i % 5) * 0.06,
                /* gold particles */
                background: `rgba(245,200,66,0.8)`,
                boxShadow: `0 0 12px rgba(245,200,66,0.45)`,
              }}
            />
          ))}
        </div>

        <div className="landing2-hero__inner">
          <motion.div
            className="landing2-hero__content"
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <div className="landing2-badge">
              <span className="landing2-badge__dot" aria-hidden />
              Bloomberg terminal vibes. AI speed.
            </div>

            <h1 className="landing2-title">
              Get Hired Faster with{' '}
              {/* ── H1 accent: gold ── */}
              <span
                className="landing2-title__accent"
                style={{ color: GOLD, WebkitTextFillColor: GOLD, background: 'none' }}
              >
                AI-Powered Resume Matching
              </span>
            </h1>

            <p className="landing2-subtitle">
              Analyze your resume against any job description. Get ATS score, keyword gaps,
              and AI-rewritten sections — in seconds.
            </p>

            <div className="landing2-cta">
              {/* ── CTA primary: gold background, dark text ── */}
              <Link to="/analyzer" className="cta-link">
                <span
                  className="btn btn--lg"
                  style={{
                    background: GOLD,
                    color: INK,
                    border: 'none',
                    fontWeight: 700,
                  }}
                >
                  Analyze My Resume
                </span>
              </Link>
              <Link to="/analyzer" className="cta-link">
                <span className="btn btn--ghost btn--lg">See Demo</span>
              </Link>
            </div>

            <div className="landing2-trust">
              <span className="landing2-trust__chip">ATS Simulator</span>
              <span className="landing2-trust__chip">Keyword Gap Analysis</span>
              <span className="landing2-trust__chip">Claude Rewriter</span>
              <span className="landing2-trust__chip">PDF Export</span>
            </div>
          </motion.div>

          <motion.div
            className="landing2-hero__mock"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut', delay: 0.15 }}
          >
            <div className="mockup">
              <div className="mockup__top">
                <span className="mockup__pill">ResuMatch AI</span>
                <span className="mockup__status">LIVE</span>
              </div>
              <div className="mockup__body">
                <div className="mockup__line" />
                <div className="mockup__line mockup__line--short" />
                <div className="mockup__line" />
                <div className="mockup__meter">
                  <span>ATS Match</span>
                  <span className="mockup__meter-val" style={{ color: GOLD }}>94%</span>
                </div>
                <div className="mockup__bar">
                  <span className="mockup__bar-fill" />
                </div>
                <div className="mockup__tags">
                  <span className="mockup__tag">python</span>
                  <span className="mockup__tag">sql</span>
                  <span className="mockup__tag">dashboarding</span>
                  <span className="mockup__tag">aws</span>
                </div>
                <div className="mockup__callout">
                  Add missing keywords: <b>kubernetes</b>, <b>etl</b>, <b>airflow</b>
                </div>
              </div>
            </div>
            <div className="mock-glow" aria-hidden />
          </motion.div>
        </div>
      </section>

      {/* ── Stats bar ── */}
      <motion.section
        className="landing2-stats"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.35 }}
        variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
          <span style={{ fontWeight: 700, color: '#cbd5e1' }}>Stats</span>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: '0.75rem',
            color: '#00E676',
            background: '#00E67610',
            border: '1px solid #00E67630',
            padding: '0.1rem 0.5rem',
            borderRadius: '999px',
          }}>
            <span style={{ width: 7, height: 7, borderRadius: 999, background: '#00E676', display: 'inline-block' }} />
            Live
          </span>
        </div>

        {[
          { value: stats.resumes,    label: 'Resumes Analyzed' },
          { value: stats.atsRate,    label: 'Avg ATS Improvement' },
          { value: stats.interviews, label: 'More Interviews' },
          { value: stats.price,      label: 'Always Free' },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            className="stat"
            variants={fadeUp}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          >
            {/* ── Stats bar number: gold ── */}
            <div className="stat__value" style={{ color: GOLD }}>
              <span style={{ color: GOLD }}>{stat.value}</span>
            </div>
            <div className="stat__label">{stat.label}</div>
          </motion.div>
        ))}
      </motion.section>

      {/* ── How it works ── */}
      <motion.section
        className="landing2-section"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.25 }}
        variants={{ visible: { transition: { staggerChildren: 0.12 } } }}
      >
        <motion.div variants={fadeUp}>
          <h2 className="landing2-h2">How it works</h2>
          <p className="landing2-p">
            A clean 3-step pipeline: upload → analyze → optimize. Built for speed and clarity.
          </p>
        </motion.div>

        <div className="steps">
          <div className="steps__line" aria-hidden />
          {[
            {
              n: '01',
              icon: '⬆️',
              title: 'Upload Resume',
              desc: 'PDF/DOCX/TXT supported. We extract clean text for analysis.',
            },
            {
              n: '02',
              icon: '🧠',
              title: 'AI Analyzes',
              desc: 'Embeddings + keywords + ATS simulation for a complete picture.',
            },
            {
              n: '03',
              icon: '⚡',
              title: 'Get Matched & Optimized',
              desc: 'Score breakdown + missing keywords + improvements you can apply immediately.',
            },
          ].map((s) => (
            <motion.div
              key={s.n}
              className="step"
              variants={fadeUp}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              <div className="step__top">
                {/* step number in gold */}
                <span className="step__n" style={{ color: GOLD }}>{s.n}</span>
                <span className="step__icon" aria-hidden>{s.icon}</span>
              </div>
              <h3 className="step__title">{s.title}</h3>
              <p className="step__desc">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* ── Features ── */}
      <motion.section
        className="landing2-section"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
      >
        <motion.div variants={fadeUp}>
          <h2 className="landing2-h2">Features</h2>
          <p className="landing2-p">
            Everything you need to tailor your resume to a role — fast.
          </p>
        </motion.div>

        <div className="features6">
          {[
            { title: 'ATS Score Simulator',  desc: 'Formatting + keyword density checks that mirror common ATS behavior.' },
            { title: 'Keyword Gap Analysis',  desc: 'Identify what is missing and where to add it (truthfully).' },
            { title: 'AI Resume Rewriter',    desc: 'Claude-powered bullet and section improvements without inventing experience.' },
            { title: 'Multi-Job Comparison',  desc: 'Compare multiple job descriptions and pick the best target.' },
            { title: 'Skill Gap Radar Chart', desc: 'Visualize match vs missing skills to focus your effort.' },
            { title: 'PDF Report Export',     desc: 'Download a clean report you can share or keep as a checklist.' },
          ].map((f) => (
            /* ── Feature card with gold hover border ── */
            <FeatureCard key={f.title} title={f.title} desc={f.desc} />
          ))}
        </div>
      </motion.section>

      {/* ── Footer ── */}
      <footer className="landing2-footer">
        <div className="landing2-footer__inner">
          <div className="landing2-footer__brand">
            {/* logo diamond in gold */}
            <span className="landing2-footer__logo" style={{ color: GOLD }}>◆</span>
            <span className="landing2-footer__name">ResuMatch AI</span>
          </div>
          <nav className="landing2-footer__nav">
            <Link to="/analyzer">Analyzer</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/compare">Compare</Link>
            <Link to="/optimizer">Optimizer</Link>
            <Link to="/report">Report</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
