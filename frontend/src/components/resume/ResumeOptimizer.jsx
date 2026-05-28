import Card from '../ui/Card.jsx';
import Badge from '../ui/Badge.jsx';

/**
 * Display AI optimization results.
 * @param {Object} props
 * @param {Object|null} props.optimization
 */
export default function ResumeOptimizer({ optimization }) {
  if (!optimization) {
    return (
      <Card title="AI Optimizer">
        <p className="text-muted">Run optimization to get tailored suggestions.</p>
      </Card>
    );
  }

  return (
    <Card title="AI Optimization">
      <p className="optimizer-summary">{optimization.summary}</p>

      {optimization.bullet_improvements?.length > 0 && (
        <section className="optimizer-section">
          <h4>Bullet improvements</h4>
          <ul>
            {optimization.bullet_improvements.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </section>
      )}

      {optimization.keyword_additions?.length > 0 && (
        <section className="optimizer-section">
          <h4>Keywords to add</h4>
          <div className="tag-list">
            {optimization.keyword_additions.map((kw) => (
              <Badge key={kw} variant="warning">{kw}</Badge>
            ))}
          </div>
        </section>
      )}

      {optimization.section_feedback &&
        Object.entries(optimization.section_feedback).map(([section, feedback]) => (
          <section key={section} className="optimizer-section">
            <h4>{section}</h4>
            <p>{feedback}</p>
          </section>
        ))}
    </Card>
  );
}
