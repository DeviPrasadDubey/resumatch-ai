/**
 * Card container component.
 * @param {Object} props
 * @param {string} [props.title]
 * @param {React.ReactNode} [props.action]
 * @param {React.ReactNode} props.children
 */
export default function Card({ title, action, children, className = '' }) {
  return (
    <div className={`card ${className}`.trim()}>
      {(title || action) && (
        <div className="card__header">
          {title && <h3 className="card__title">{title}</h3>}
          {action && <div className="card__action">{action}</div>}
        </div>
      )}
      <div className="card__body">{children}</div>
    </div>
  );
}
