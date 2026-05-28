import Badge from '../ui/Badge.jsx';

/**
 * Highlight matched and missing keywords.
 * @param {Object} props
 * @param {string[]} [props.matched]
 * @param {string[]} [props.missing]
 */
export default function KeywordHighlighter({ matched = [], missing = [] }) {
  if (!matched.length && !missing.length) {
    return <p className="text-muted">Keywords will appear after analysis.</p>;
  }

  return (
    <div className="keyword-highlighter">
      {matched.length > 0 && (
        <section>
          <h4>Matched keywords</h4>
          <div className="tag-list">
            {matched.map((kw) => (
              <Badge key={kw} variant="success">{kw}</Badge>
            ))}
          </div>
        </section>
      )}
      {missing.length > 0 && (
        <section>
          <h4>Missing keywords</h4>
          <div className="tag-list">
            {missing.map((kw) => (
              <Badge key={kw} variant="danger">{kw}</Badge>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
