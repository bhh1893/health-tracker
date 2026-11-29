import { RANGES, type RangeName } from "../lib/kindQuery";
import { fieldClass, labelClass } from "./formStyles";

interface RangeSelectProps {
  value: RangeName;
  onChange: (range: RangeName) => void;
  // Sizes the label within its row, such as basis-1/4 beside a search field.
  className?: string;
}

// History's and Visuals' Range, labeled above like the fields beside it, so their
// boxes line up.
export function RangeSelect({ value, onChange, className }: RangeSelectProps) {
  return (
    <label className={`${labelClass} ${className ?? ""}`}>
      Range
      {/* A native select: on a phone it opens the system's own picker. */}
      <select
        value={value}
        onChange={(event) => {
          const range = RANGES.find(({ id }) => id === event.target.value);
          if (range) {
            onChange(range.id);
          }
        }}
        className={`${fieldClass} px-2`}
      >
        {RANGES.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
