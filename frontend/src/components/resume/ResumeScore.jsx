import Card from '../ui/Card.jsx';
import Progress from '../ui/Progress.jsx';
import Badge from '../ui/Badge.jsx';
import { getScoreLabel, getScoreVariant } from '../../utils/scoreCalculator.js';

/**
 * Display match score breakdown.
 * @param {Object} props
 * @param {Object|null} props.match
 */
export default function ResumeScore({ match }) {
  if (!match?.scores) {
    return (
      <Card title="Match Score">
        <p className="text-muted">Run analysis to see your match score.</p>
      </Card>
    );
  }

  const { scores } = match;
  const variant = getScoreVariant(scores.overall);

  return (
    <Card
      title="Match Score"
      action={
        <Badge variant={variant}>
          {getScoreLabel(scores.overall)}
        </Badge>
      }
    >
      <div className="score-hero">
        <span className={`score-hero__value score-hero__value--${variant}`}>
          {scores.overall.toFixed(0)}%
        </span>
        <span className="score-hero__label">Overall Match</span>
      </div>
      <Progress value={scores.semantic} label="Semantic Similarity" />
      <Progress value={scores.keyword} label="Keyword Match" />
      <Progress value={scores.ats} label="ATS Compatibility" />
    </Card>
  );
}
