import { Link } from "react-router-dom";

export function Mark() {
  return (
    <Link to="/" className="mark">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <circle cx="8" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="14" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      Overlap
    </Link>
  );
}
