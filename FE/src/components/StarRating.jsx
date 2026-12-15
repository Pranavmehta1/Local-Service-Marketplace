export default function StarRating({ rating, showEmptyLabel = false }) {
  if (rating === null || rating === undefined) {
    if (!showEmptyLabel) return <span className="text-muted small">Not rated yet</span>;
    return <span className="text-muted small">Not rated yet</span>;
  }
  const num = Number(rating);
  const full = Math.floor(num);
  const half = num - full >= 0.5;
  const empty = Math.max(0, 5 - full - (half ? 1 : 0));

  return (
    <span className="text-warning d-inline-flex align-items-center gap-1" title={`${num} / 5`}>
      {Array.from({ length: full }).map((_, i) => (
        <i key={`f-${i}`} className="bi bi-star-fill" />
      ))}
      {half && <i className="bi bi-star-half" />}
      {Array.from({ length: empty }).map((_, i) => (
        <i key={`e-${i}`} className="bi bi-star" />
      ))}
    </span>
  );
}
