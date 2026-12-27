import { Icon } from "./Icons";

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** Giải thích hiện khi rê chuột. */
  tip?: string;
}

export function Toggle({ checked, onChange, label, tip }: ToggleProps) {
  return (
    <label className="adv-toggle" title={tip}>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
      {tip && <span className="tip" aria-hidden="true">{Icon.info}</span>}
    </label>
  );
}
