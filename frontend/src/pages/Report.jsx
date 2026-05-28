import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import ResumeScore from '../components/resume/ResumeScore.jsx';
import KeywordHighlighter from '../components/job/KeywordHighlighter.jsx';
import ImprovementPanel from '../components/dashboard/ImprovementPanel.jsx';
import { useResumeStore } from '../store/resumeStore.js';
import { useJobStore } from '../store/jobStore.js';
import { downloadPdfReport, exportMatchJson } from '../utils/exportReport.js';

/**
 * Downloadable report page.
 */
export default function Report() {
  const lastMatch = useResumeStore((s) => s.lastMatch);
  const currentJob = useJobStore((s) => s.currentJob);
  const currentResume = useResumeStore((s) => s.currentResume);

  return (
    <div>
      <h1 className="page-title">Analysis Report</h1>
      <p className="page-subtitle">
        Export your match analysis as PDF or JSON.
      </p>

      {!lastMatch ? (
        <Card title="No Report Available">
          <p className="text-muted">
            Run a match analysis first, then return here to download your report.
          </p>
        </Card>
      ) : (
        <>
          <Card title="Report Summary">
            <p>
              <strong>Resume:</strong> {currentResume?.filename || 'N/A'}
            </p>
            <p>
              <strong>Job:</strong> {currentJob?.title || 'N/A'}
              {currentJob?.company && ` at ${currentJob.company}`}
            </p>
            <p>
              <strong>Match ID:</strong> {lastMatch.id}
            </p>
            <div className="report-actions">
              <Button
                onClick={() => downloadPdfReport(lastMatch.id)}
                disabled={!lastMatch.id}
              >
                Download PDF
              </Button>
              <Button
                variant="secondary"
                onClick={() => exportMatchJson(lastMatch)}
              >
                Export JSON
              </Button>
            </div>
          </Card>

          <div className="grid-2" style={{ marginTop: '1.5rem' }}>
            <ResumeScore match={lastMatch} />
            <ImprovementPanel suggestions={lastMatch.suggestions} />
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <KeywordHighlighter
              matched={lastMatch.matched_keywords}
              missing={lastMatch.missing_keywords}
            />
          </div>
        </>
      )}
    </div>
  );
}
