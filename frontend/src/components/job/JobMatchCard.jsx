import Card from '../ui/Card.jsx';
import Progress from '../ui/Progress.jsx';
import Badge from '../ui/Badge.jsx';
import { getScoreVariant } from '../../utils/scoreCalculator.js';

/**
 * Card showing a single job match result.
 * @param {Object} props
 * @param {string} props.title
 * @param {string} [props.company]
 * @param {Object} props.scores
 */
export default function JobMatchCard({ title, company, scores }) {
  const variant = getScoreVariant(scores?.overall ?? 0);

  return (
    <Card className="job-match-card">
      <div className="job-match-card__header">
        <div>
          <h3>{title}</h3>
          {company && <p className="text-muted">{company}</p>}
        </div>
        <Badge variant={variant}>{scores?.overall?.toFixed(0)}%</Badge>
      </div>
      <Progress value={scores?.semantic ?? 0} label="Semantic" />
      <Progress value={scores?.keyword ?? 0} label="Keywords" />
      <Progress value={scores?.ats ?? 0} label="ATS" />
    </Card>
  );
}
