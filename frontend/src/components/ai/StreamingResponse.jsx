/**
 * Display streaming AI response with cursor animation.
 * @param {Object} props
 * @param {string} props.content
 * @param {boolean} [props.streaming]
 */
export default function StreamingResponse({ content, streaming }) {
  if (!content && !streaming) return null;

  return (
    <div className="streaming-response">
      <div className="streaming-response__content">
        {content}
        {streaming && <span className="streaming-response__cursor">▊</span>}
      </div>
    </div>
  );
}
