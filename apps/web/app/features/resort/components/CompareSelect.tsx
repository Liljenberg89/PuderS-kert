import { COUNTRIES, resorts, type Resort } from "@pudersakert/core";
import { ChevronDown } from "lucide-react";
import { COUNTRY_NAMES } from "../../../lib/countries";

interface CompareSelectProps {
  self: Resort;
  value: string | null;
  onChange: (id: string | null) => void;
}

export function CompareSelect({ self, value, onChange }: CompareSelectProps) {
  return (
    <div className="compare-select">
      <label htmlFor="jamfor">Jämför med</label>
      <div className="select">
        <select
          id="jamfor"
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value || null)}
        >
          <option value="">Ingen jämförelse</option>
          {COUNTRIES.map((country) => (
            <optgroup key={country} label={COUNTRY_NAMES[country]}>
              {resorts
                .filter((r) => r.country === country && r.id !== self.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <ChevronDown
          className="select__icon"
          aria-hidden="true"
          strokeWidth={1.75}
        />
      </div>
    </div>
  );
}
