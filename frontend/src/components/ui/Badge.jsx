/**
 * Status badge component.
 * @param {Object} props
 * @param {'success'|'warning'|'danger'|'info'|'neutral'} [props.variant='neutral']
 * @param {React.ReactNode} props.children
 */
export default function Badge({ variant = 'neutral', children, className = '' }) {
  return (
    <span className={`badge badge--${variant} ${className}`.trim()}>
      {children}
    </span>
  );
}
