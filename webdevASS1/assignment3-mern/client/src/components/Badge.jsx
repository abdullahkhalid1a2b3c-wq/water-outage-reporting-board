export default function Badge({ variant = 'reported', children }) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}
