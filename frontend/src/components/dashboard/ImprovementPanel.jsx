import Card from '../ui/Card.jsx';

/**
 * List of improvement suggestions from match analysis.
 * @param {Object} props
 * @param {string[]} [props.suggestions]
 */
export default function ImprovementPanel({ suggestions = [] }) {
  return (
    <Card title="Improvement Suggestions">
      {suggestions.length === 0 ? (
        <p className="text-muted">Suggestions will appear after running a match.</p>
      ) : (
        <ol className="improvement-list">
          {suggestions.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
    </Card>
  );
}
