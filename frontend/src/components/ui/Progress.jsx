/**
 * Progress bar component.
 * @param {Object} props
 * @param {number} props.value - 0-100
 * @param {string} [props.label]
 * @param {'success'|'warning'|'danger'|''} [props.variant]
 */
export default function Progress({ value, label, variant = '' }) {
  const clamped = Math.min(100, Math.max(0, value));
  const autoVariant =
    variant || (clamped >= 75 ? 'success' : clamped >= 50 ? 'warning' : 'danger');

  return (
    <div className="progress">
      {label && (
        <div className="progress__label">
          <span>{label}</span>
          <span>{clamped.toFixed(0)}%</span>
        </div>
      )}
      <div className="progress__track">
        <div
          className={`progress__fill progress__fill--${autoVariant}`}
          style={{ width: `${clamped}%` }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
