import { Icon } from "./icons";

export default function Toggle({ checked, onChange, label, tip }) {
  return (
    <label className="adv-toggle" title={tip}>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
      {tip && <span className="tip" aria-hidden="true">{Icon.info}</span>}
    </label>
  );
}
