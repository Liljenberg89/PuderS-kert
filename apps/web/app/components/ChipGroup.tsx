import "./ChipGroup.css";

interface ChipOption<T extends string> {
  value: T;
  label: string;
}

interface ChipGroupProps<T extends string> {
  legend: string;
  name: string;
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  suffix?: string;
}

/** Radioknappar som ser ut som chip. Riktiga radio-inputs, så tangentbord och skärmläsare fungerar. */
export function ChipGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  suffix,
}: ChipGroupProps<T>) {
  return (
    <fieldset className="chip-group">
      <legend className="filter-label">{legend}</legend>
      <div className="chip-group__chips">
        {options.map((option) => (
          <label key={option.value} className="chip">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
        {suffix ? <span className="chip-group__suffix">{suffix}</span> : null}
      </div>
    </fieldset>
  );
}
