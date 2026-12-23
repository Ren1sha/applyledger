export function StatusBadge({ status }) {
  const key = (status || 'Wishlist').toLowerCase();
  return (
    <span className={`badge badge-${key}`}>
      <span className="badge-dot" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const key = (priority || 'Medium').toLowerCase();
  return <span className={`badge priority-${key}`}>{priority}</span>;
}
