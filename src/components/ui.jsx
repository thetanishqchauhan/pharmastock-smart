export function StatusBadge({ status }) {
  const map = { expired: ['danger', 'Expired'], near: ['warning', 'Near expiry'], ok: ['ok', 'OK'], unknown: ['muted', 'No expiry'] };
  const [cls, text] = map[status] || map.unknown;
  return <span className={`badge ${cls}`}>{text}</span>;
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Card({ title, value, sub, tone = '', onClick, icon }) {
  const body = (
    <>
      <div className="card-top">
        <span className="card-title">{title}</span>
        {icon && <span className="card-icon">{icon}</span>}
      </div>
      <div className="card-value">{value}</div>
      {sub && <div className="card-sub">{sub}</div>}
    </>
  );
  return onClick ? (
    <button type="button" className={`card ${tone} clickable`} onClick={onClick}>{body}</button>
  ) : (
    <div className={`card ${tone}`}>{body}</div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
