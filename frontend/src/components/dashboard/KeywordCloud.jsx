import Card from '../ui/Card.jsx';

/**
 * Visual keyword cloud (tag sizing by index).
 * @param {Object} props
 * @param {string[]} [props.keywords]
 */
export default function KeywordCloud({ keywords = [] }) {
  if (!keywords.length) {
    return (
      <Card title="Keyword Cloud">
        <p className="text-muted">Keywords appear after job analysis.</p>
      </Card>
    );
  }

  return (
    <Card title="Keyword Cloud">
      <div className="keyword-cloud">
        {keywords.map((kw, i) => {
          const size = Math.max(0.75, 1.4 - i * 0.03);
          return (
            <span
              key={kw}
              className="keyword-cloud__tag"
              style={{ fontSize: `${size}rem` }}
            >
              {kw}
            </span>
          );
        })}
      </div>
    </Card>
  );
}
