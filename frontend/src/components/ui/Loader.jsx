/**
 * Loading spinner component.
 * @param {Object} props
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {string} [props.message]
 */
export default function Loader({ size = 'md', message }) {
  return (
    <div className={`loader loader--${size}`} role="status" aria-live="polite">
      <div className="loader__spinner" />
      {message && <p className="loader__message">{message}</p>}
    </div>
  );
}
