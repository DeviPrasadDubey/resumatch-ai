import { useCallback, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Loader from '../components/ui/Loader.jsx';
import { readTextFile, formatFileSize, isTextFile } from '../utils/fileParser.js';
import { parseResume } from '../services/resumeService.js';
import { fetchJobFromUrl } from '../services/jobService.js';
import { analyzeMatch } from '../services/matchService.js';
import { useResumeStore } from '../store/resumeStore.js';
import { useJobStore } from '../store/jobStore.js';

function inferJobTitle(jobText) {
  const firstLine = String(jobText || '')
    .split('\n')
    .map((l) => l.trim())
    .find(Boolean);
  return firstLine ? firstLine.slice(0, 80) : '';
}

const SAMPLE_JDS = {
  "Java Developer": {
    title: "Java Developer",
    company: "TCS / Infosys",
    jd: `We are looking for an experienced Java Developer to join our engineering team.

Required Skills:
- 2+ years of Java development experience
- Strong knowledge of Spring Boot, Spring MVC, Spring Security
- Experience with RESTful API design and development
- Proficiency in SQL (MySQL/PostgreSQL) and ORM frameworks (Hibernate/JPA)
- Knowledge of Maven/Gradle build tools
- Experience with Git version control
- Understanding of microservices architecture
- Familiarity with Docker and Kubernetes is a plus

Responsibilities:
- Design and develop high-performance Java applications
- Build and maintain RESTful APIs
- Write clean, testable, and efficient code
- Collaborate with front-end developers
- Participate in code reviews
- Optimize application performance

Education: B.Tech/B.E in Computer Science or related field
Experience: 2-4 years`
  },

  "Python Developer": {
    title: "Python Developer",
    company: "Wipro / HCL",
    jd: `We are hiring a skilled Python Developer for our AI/automation team.

Required Skills:
- 2+ years Python development experience
- Strong knowledge of Django or FastAPI or Flask
- Experience with REST API development
- Proficiency in SQL and NoSQL databases (PostgreSQL, MongoDB)
- Knowledge of pandas, numpy for data processing
- Familiarity with AWS or GCP cloud services
- Experience with Docker
- Understanding of CI/CD pipelines
- Git version control

Responsibilities:
- Develop scalable Python backend services
- Build data processing pipelines
- Create and maintain REST APIs
- Write unit tests and documentation
- Code review participation

Education: B.Tech/B.E/MCA in Computer Science
Experience: 2-3 years`
  },

  "Data Analyst": {
    title: "Data Analyst",
    company: "Amazon / Flipkart",
    jd: `We are seeking a Data Analyst to turn data into actionable insights.

Required Skills:
- Strong proficiency in SQL (complex queries, joins, window functions)
- Experience with Python (pandas, numpy, matplotlib, seaborn)
- Expertise in data visualization tools: Tableau or Power BI
- Statistical analysis and A/B testing knowledge
- Experience with Excel (pivot tables, VLOOKUP, macros)
- Familiarity with big data tools: Spark, Hadoop is a plus
- Knowledge of data warehousing (Snowflake, BigQuery, Redshift)
- Understanding of ETL pipelines

Responsibilities:
- Analyze large datasets to identify trends and patterns
- Build dashboards and reports for stakeholders
- Conduct A/B tests and measure impact
- Present findings to non-technical audiences
- Collaborate with product and engineering teams

Education: B.Tech/BSc in CS, Statistics, Mathematics
Experience: 1-3 years`
  },

  "Frontend Developer": {
    title: "Frontend Developer",
    company: "Zomato / Swiggy",
    jd: `Looking for a talented Frontend Developer to build exceptional user experiences.

Required Skills:
- 2+ years of frontend development experience
- Expert knowledge of React.js and hooks
- Proficiency in JavaScript (ES6+), HTML5, CSS3
- Experience with TypeScript
- State management: Redux or Zustand or Context API
- Familiarity with REST APIs and GraphQL
- Knowledge of Tailwind CSS or styled-components
- Experience with Vite or Webpack
- Understanding of responsive design and cross-browser compatibility
- Git version control

Responsibilities:
- Build responsive and performant React applications
- Collaborate with UI/UX designers
- Optimize application for speed and scalability
- Write reusable components
- Integrate with backend APIs

Education: B.Tech/B.E in Computer Science
Experience: 2-4 years`
  },

  "Full Stack Developer": {
    title: "Full Stack Developer",
    company: "Razorpay / Paytm",
    jd: `We need a Full Stack Developer to build end-to-end features.

Required Skills:
- 3+ years full stack development experience
- Frontend: React.js, TypeScript, HTML/CSS
- Backend: Node.js with Express or Python with FastAPI
- Databases: PostgreSQL, MongoDB, Redis
- REST API and GraphQL development
- Cloud: AWS or Azure (EC2, S3, Lambda)
- Docker and Kubernetes
- CI/CD pipelines (GitHub Actions, Jenkins)
- Git and Agile methodology

Responsibilities:
- Develop and maintain full stack web applications
- Design database schemas and APIs
- Build responsive frontend interfaces
- Deploy and monitor applications on cloud
- Participate in sprint planning and code reviews

Education: B.Tech/MCA in Computer Science
Experience: 3-5 years`
  },

  "Machine Learning Engineer": {
    title: "ML Engineer",
    company: "Google / Microsoft",
    jd: `Seeking a Machine Learning Engineer to build intelligent systems.

Required Skills:
- Strong Python programming skills
- Machine Learning: scikit-learn, TensorFlow, PyTorch
- Deep Learning: CNNs, RNNs, Transformers
- NLP experience: BERT, GPT, text classification
- MLOps: model deployment, monitoring, versioning
- Data processing: pandas, numpy, Apache Spark
- SQL and NoSQL databases
- Cloud ML platforms: AWS SageMaker or GCP Vertex AI
- Docker and Kubernetes for model serving
- Mathematics: linear algebra, calculus, statistics, probability

Responsibilities:
- Design and implement ML models for production
- Build data preprocessing pipelines
- Deploy models at scale using MLOps practices
- Collaborate with data scientists and engineers
- Monitor model performance and retrain as needed

Education: B.Tech/M.Tech in CS, AI or Statistics
Experience: 2-4 years`
  },

  "DevOps Engineer": {
    title: "DevOps Engineer",
    company: "Infosys / Accenture",
    jd: `We are looking for a DevOps Engineer to improve our deployment pipeline.

Required Skills:
- 2+ years DevOps/Infrastructure experience
- Linux system administration
- CI/CD: Jenkins, GitHub Actions, GitLab CI
- Containerization: Docker, Kubernetes, Helm
- Infrastructure as Code: Terraform, Ansible
- Cloud platforms: AWS (EC2, S3, RDS, EKS) or Azure
- Monitoring: Prometheus, Grafana, ELK Stack
- Shell scripting (Bash)
- Git version control
- Networking fundamentals

Responsibilities:
- Build and maintain CI/CD pipelines
- Manage cloud infrastructure
- Automate deployment processes
- Monitor system performance and uptime
- Implement security best practices
- Collaborate with development teams

Education: B.Tech in CS or IT
Experience: 2-4 years`
  },

  "UI/UX Designer": {
    title: "UI/UX Designer",
    company: "Meesho / Nykaa",
    jd: `Looking for a creative UI/UX Designer to craft beautiful experiences.

Required Skills:
- 2+ years UI/UX design experience
- Expert proficiency in Figma
- Strong understanding of user-centered design principles
- Experience with design systems and component libraries
- Wireframing, prototyping, and user flow creation
- Knowledge of HTML/CSS (for developer handoff)
- User research and usability testing
- Motion design and micro-interactions
- Adobe Creative Suite (Photoshop, Illustrator)
- Portfolio showcasing web and mobile design work

Responsibilities:
- Create wireframes, prototypes, and high-fidelity designs
- Conduct user research and usability testing
- Maintain and evolve the design system
- Collaborate with developers for pixel-perfect implementation
- Present designs to stakeholders

Education: B.Des or B.Tech with design specialization
Experience: 2-3 years`
  },

  "Backend Developer": {
    title: "Backend Developer",
    company: "PhonePe / CRED",
    jd: `We need a strong Backend Developer for our fintech platform.

Required Skills:
- 3+ years backend development experience
- Node.js (Express/NestJS) or Java (Spring Boot) or Python (FastAPI)
- RESTful API design and GraphQL
- Databases: PostgreSQL, MySQL, MongoDB, Redis
- Message queues: Kafka, RabbitMQ
- Microservices architecture
- Cloud: AWS or GCP
- Docker and Kubernetes
- Authentication: JWT, OAuth2
- Performance optimization and caching strategies

Responsibilities:
- Design and build scalable backend services
- Optimize database queries and application performance
- Build secure authentication and authorization systems
- Write comprehensive API documentation
- Code review and mentoring junior developers

Education: B.Tech in CS or related
Experience: 3-5 years`
  },

  "Android Developer": {
    title: "Android Developer",
    company: "Samsung / OnePlus",
    jd: `Seeking an Android Developer to build world-class mobile apps.

Required Skills:
- 2+ years Android development experience
- Expert knowledge of Kotlin (preferred) and Java
- Android SDK, Jetpack Compose, Android Architecture Components
- MVVM and Clean Architecture patterns
- REST API integration using Retrofit/OkHttp
- Room database and SQLite
- Firebase (Crashlytics, FCM, Analytics)
- Git version control
- Play Store publishing experience
- Understanding of material design guidelines

Responsibilities:
- Design and build Android applications
- Ensure performance and responsiveness of applications
- Collaborate with backend developers for API integration
- Write unit and UI tests
- Publish and maintain apps on Play Store

Education: B.Tech in CS or IT
Experience: 2-4 years`
  }
};

/**
 * Core resume + job description analyzer page.
 */
export default function Analyzer() {
  const navigate = useNavigate();
  const setLastMatch = useResumeStore((s) => s.setLastMatch);
  const setCurrentResume = useResumeStore((s) => s.setCurrentResume);
  const setCurrentJob = useJobStore((s) => s.setCurrentJob);

  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [resumePreview, setResumePreview] = useState('');
  const [jobText, setJobText] = useState('');
  const [fetchUrl, setFetchUrl] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [toast, setToast] = useState('');
  const jdRef = useRef(null);

  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const jdRoles = useMemo(() => Object.keys(SAMPLE_JDS), []);

  const setStage = useCallback((nextStatus, nextProgress) => {
    setStatus(nextStatus);
    setProgress(nextProgress);
  }, []);

  const clearAll = useCallback(() => {
    setResumeFile(null);
    setResumeText('');
    setResumePreview('');
    setJobText('');
    setFetchUrl('');
    setJobTitle('');
    setCompany('');
    setToast('');
    setStatus('');
    setProgress(0);
    setError(null);
  }, []);

  const parseResumeFile = useCallback(
    async (file) => {
      setError(null);
      setResumeFile(file);
      setStage('Parsing resume...', 18);

      let text = '';
      if (isTextFile(file)) {
        text = await readTextFile(file);
      } else {
        const parsed = await parseResume(file);
        console.log('Upload response:', parsed);
        console.log('Resume text length:', parsed?.text?.length);
        text = parsed?.text || parsed?.preview || '';
      }

      const cleaned = String(text || '').trim();
      setResumeText(cleaned);
      setResumePreview(cleaned.slice(0, 300));
      setCurrentResume({
        id: 0,
        filename: file.name,
        raw_text: cleaned,
        skills: [],
        experience_years: null,
        education: null,
        contact_email: null,
      });
      setStage('Resume parsed.', 28);
    },
    [setStage, setCurrentResume],
  );

  const onDrop = useCallback(
    async (accepted) => {
      const file = accepted?.[0];
      if (!file) return;
      setLoading(true);
      try {
        await parseResumeFile(file);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [parseResumeFile],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
  });

  const canAnalyze = resumeText.trim().length >= 10 && jobText.trim().length >= 100;

  const analyzeNow = useCallback(async () => {
    console.log('Analyze clicked!');
    console.log('Button state - resumeText:', resumeText?.length, 'JD:', jobText?.length);
    if (!canAnalyze) return;
    setLoading(true);
    setError(null);

    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const inferredTitle = inferJobTitle(jobText);
    const finalJobTitle = String(jobTitle || inferredTitle || '');
    const finalCompany = String(company || '');

    try {
      setStage('Extracting keywords...', 30);
      await delay(300);
      setStage('Running AI analysis...', 60);

      const response = await analyzeMatch({
        resume_text: resumeText,
        job_description: jobText,
        job_title: finalJobTitle,
        company: finalCompany,
      });

      setStage('Calculating match score...', 90);
      await delay(300);

      // response = { success: true, data: { overall_score, ... } }
      const resultData = response?.data || response;

      // Persist to localStorage so Dashboard can read independently of store
      localStorage.setItem('analysisResult', JSON.stringify(resultData));
      localStorage.setItem('resumeText', resumeText);
      localStorage.setItem('jobTitle', finalJobTitle);
      localStorage.setItem('jobDescription', jobText);
      const prev = parseInt(localStorage.getItem('totalAnalyzed') || '0');
      localStorage.setItem('totalAnalyzed', String(prev + 1));

      // Also keep Zustand store updated for backwards compat
      setLastMatch(resultData);
      setCurrentJob({ id: 0, title: finalJobTitle, raw_text: jobText });

      setStage('Done.', 100);
      await delay(200);
      navigate('/dashboard');
    } catch (e) {
      console.error('Analysis failed:', e);
      setError(e.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [canAnalyze, resumeText, jobText, jobTitle, company, setLastMatch, setCurrentJob, navigate, setStage]);

  const fetchFromUrl = useCallback(async () => {
    if (!fetchUrl.trim()) return;
    setLoading(true);
    setError(null);
    try {
      setStage('Fetching job description...', 22);
      const result = await fetchJobFromUrl(fetchUrl.trim());
      setJobText(result.text || '');
      setStage('Job description loaded.', 30);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [fetchUrl, setStage]);

  return (
    <div>
      <h1 className="page-title">Resume Analyzer</h1>
      <p className="page-subtitle">
        Upload your resume, paste a job description, and get an instant match score.
      </p>

      {loading && status && (
        <div style={{ marginBottom: '1rem' }}>
          <Loader message={status} />
          <div className="analyzer-progress">
            <div className="analyzer-progress__bar">
              <span className="analyzer-progress__fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="analyzer-progress__meta">
              <span>{status}</span>
              <span>{progress}%</span>
            </div>
          </div>
        </div>
      )}

      <div className="analyzer2">
        <motion.section
          className="analyzer2-panel"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <div className="analyzer2-panel__header">
            <h2>Resume Upload</h2>
            <p className="text-muted">Drag & drop your PDF/DOCX/TXT. We extract text instantly.</p>
          </div>

          <div
            className={`dropzone ${isDragActive ? 'dropzone--active' : ''}`}
            {...getRootProps()}
          >
            <input {...getInputProps()} />
            <div className="dropzone__icon" aria-hidden>⬆️</div>
            <div className="dropzone__title">
              {isDragActive ? 'Drop to upload' : 'Drag & drop resume here'}
            </div>
            <div className="dropzone__hint">Accepts PDF, DOCX, TXT</div>
          </div>

          {resumeFile && (
            <div className="analyzer2-file">
              <div>
                <div className="analyzer2-file__name">{resumeFile.name}</div>
                <div className="analyzer2-file__meta">{formatFileSize(resumeFile.size)}</div>
              </div>
              <Button variant="secondary" onClick={clearAll} disabled={loading}>
                Clear
              </Button>
            </div>
          )}

          <div className="terminal-box">
            <div className="terminal-box__top">
              <span className="terminal-dot terminal-dot--a" />
              <span className="terminal-dot terminal-dot--b" />
              <span className="terminal-dot terminal-dot--c" />
              <span className="terminal-box__title">Resume text preview</span>
            </div>
            <div className="terminal-box__body">
              {resumePreview ? (
                <pre>{resumePreview}</pre>
              ) : (
                <span className="text-muted">Upload a file to preview the first 300 characters.</span>
              )}
            </div>
          </div>
        </motion.section>

        <motion.section
          className="analyzer2-panel"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut', delay: 0.05 }}
        >
          <div className="analyzer2-panel__header">
            <h2>Job Description</h2>
            <p className="text-muted">Paste the JD. Minimum 200 characters for accurate scoring.</p>
          </div>

          <div className="jd-tools">
            <div style={{ marginBottom: '0.6rem' }}>
              <div style={{ fontSize: '0.85rem', color: '#cbd5e1', marginBottom: '0.4rem' }}>
                Quick Fill — Select a Job Role:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {jdRoles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      const item = SAMPLE_JDS[role];
                      setJobTitle(item.title);
                      setCompany(item.company);
                      setJobText(item.jd);
                      setToast('Job description loaded! ✓');
                      setTimeout(() => setToast(''), 1400);
                      requestAnimationFrame(() => {
                        jdRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        jdRef.current?.focus?.();
                      });
                    }}
                    style={{
                      border: '1px solid #F5C842',
                      background: 'transparent',
                      color: '#F5C842',
                      borderRadius: 999,
                      padding: '6px 14px',
                      fontSize: 12,
                      cursor: loading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (loading) return;
                      e.currentTarget.style.background = '#F5C842';
                      e.currentTarget.style.color = '#0D0D0D';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#F5C842';
                    }}
                  >
                    {SAMPLE_JDS[role].title}
                  </button>
                ))}
              </div>
              {toast ? (
                <div style={{ marginTop: '0.55rem', color: '#00E676', fontSize: '0.85rem' }}>
                  {toast}
                </div>
              ) : null}
            </div>
          </div>

          <label className="jd-label">
            <textarea
              ref={jdRef}
              className="jd-textarea"
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              rows={14}
              minLength={200}
              placeholder="Paste the job description here..."
              disabled={loading}
            />
            <div className="jd-meta">
              <span className={jobText.length < 200 ? 'jd-meta--warn' : ''}>
                {jobText.length} / 200
              </span>
              <span className="text-muted">characters</span>
            </div>
          </label>

          <div className="jd-fetch">
            <input
              type="url"
              value={fetchUrl}
              onChange={(e) => setFetchUrl(e.target.value)}
              placeholder="Fetch from URL (optional)"
              disabled={loading}
            />
            <Button variant="ghost" onClick={fetchFromUrl} disabled={!fetchUrl.trim() || loading}>
              Fetch
            </Button>
          </div>
        </motion.section>
      </div>

      <div className="analyzer2-bottom">
        {/* Debug: remove once working */}
        {console.log('Render - resumeText:', resumeText?.length, '| JD:', jobText?.length, '| canAnalyze:', canAnalyze) || null}
        <Button
          size="lg"
          onClick={analyzeNow}
          disabled={!resumeText || resumeText.trim().length < 10 || jobText.trim().length < 100 || loading}
          loading={loading}
        >
          Analyze Now →
        </Button>
        {error && <p className="error-banner">{error}</p>}
      </div>
    </div>
  );
}
