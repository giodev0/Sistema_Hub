export default function ProgressBar({ value = 0, size = 'md', label }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={`progress progress-${size}`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="progress-fill" style={{ width: `${v}%` }} />
    </div>
  );
}
