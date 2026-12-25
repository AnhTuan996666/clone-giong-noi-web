// Thông báo bấm để ẩn.
export default function Notice({ error, children, onClose }) {
  if (!children) return null;
  return (
    <p className={`notice ${error ? "error" : ""}`} role={error ? "alert" : "status"} title="Bấm để ẩn" onClick={onClose}>
      {children}
    </p>
  );
}
