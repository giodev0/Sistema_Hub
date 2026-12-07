export default function FilterBar({ children, count }) {
  return (
    <div className="filter-bar">
      <div className="filter-controls">{children}</div>
      {count !== undefined && <span className="filter-count">{count}</span>}
    </div>
  );
}
