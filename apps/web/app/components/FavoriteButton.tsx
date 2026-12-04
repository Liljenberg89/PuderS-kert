import type { Resort } from "@pudersakert/core";
import { Star } from "lucide-react";
import "./FavoriteButton.css";

interface FavoriteButtonProps {
  resort: Resort;
  active: boolean;
  onToggle: () => void;
  /** Synlig text bredvid stjärnan. Utan den blir knappen en ikonknapp med aria-label. */
  label?: string;
}

export function FavoriteButton({
  resort,
  active,
  onToggle,
  label,
}: FavoriteButtonProps) {
  const icon = (
    <Star
      aria-hidden="true"
      strokeWidth={1.75}
      fill={active ? "currentColor" : "none"}
    />
  );
  if (label) {
    return (
      <button
        type="button"
        className="favorite-button favorite-button--labelled"
        aria-pressed={active}
        onClick={onToggle}
      >
        {icon}
        {label}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="favorite-button"
      aria-pressed={active}
      aria-label={
        active
          ? `Ta bort ${resort.name} från favoriter`
          : `Spara ${resort.name} som favorit`
      }
      onClick={onToggle}
    >
      {icon}
    </button>
  );
}
