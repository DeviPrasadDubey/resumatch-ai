import Card from '../ui/Card.jsx';

/**
 * Display AI suggestions as cards.
 * @param {Object} props
 * @param {string[]} [props.suggestions]
 */
export default function SuggestionCards({ suggestions = [] }) {
  if (!suggestions.length) return null;

  return (
    <div className="suggestion-cards">
      {suggestions.map((text, i) => (
        <Card key={i} className="suggestion-card">
          <span className="suggestion-card__num">{i + 1}</span>
          <p>{text}</p>
        </Card>
      ))}
    </div>
  );
}
