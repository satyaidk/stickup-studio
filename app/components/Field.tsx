export function Field({
  label,
  value,
  on,
  min = 0,
  max = 500
}: {
  label: string;
  value: number;
  on: (x: number) => void;
  min?: number;
  max?: number;
}) {
  return <label>{label}<input type="number" step="any" min={min} max={max} key={value} defaultValue={+value.toFixed(2)} onKeyDown={e => {
    if (e.key === 'Enter') e.currentTarget.blur();
  }} onBlur={e => {
    const n = e.target.valueAsNumber;
    if (n >= min && n <= max && n !== +value.toFixed(2)) on(n); else e.target.value = String(+value.toFixed(2));
  }} />
  </label>;
}
