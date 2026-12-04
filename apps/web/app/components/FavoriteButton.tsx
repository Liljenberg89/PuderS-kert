import type { Resort } from "@pudersakert/core";
import { Star } from "lucide-react";
import "./FavoriteButton.css";

interface FavoriteButtonProps {
  resort: Resort;
  active: boolean;
  onToggle: () => void;
}

export function FavoriteButton({
  resort,
  active,
  onToggle,
}: FavoriteButtonProps) {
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
      <Star
        aria-hidden="true"
        strokeWidth={1.75}
        fill={active ? "currentColor" : "none"}
      />
    </button>
  );
}
