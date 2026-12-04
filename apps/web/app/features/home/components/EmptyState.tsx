import { SearchX } from "lucide-react";
import { useEffect, useRef } from "react";
import "./EmptyState.css";

interface EmptyStateProps {
  text: string;
  actionLabel: string;
  onAction: () => void;
  /** Flytta fokus hit, bara när läget uppstod genom användarens egen handling. */
  focusOnMount: boolean;
}

export function EmptyState({
  text,
  actionLabel,
  onAction,
  focusOnMount,
}: EmptyStateProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnMount) heading.current?.focus();
  }, [focusOnMount]);
  return (
    <div className="empty-state">
      <SearchX
        className="empty-state__icon"
        aria-hidden="true"
        strokeWidth={1.5}
      />
      <h3 ref={heading} tabIndex={-1}>
        Inga orter matchar
      </h3>
      <p>{text}</p>
      <button type="button" className="button-secondary" onClick={onAction}>
        {actionLabel}
      </button>
    </div>
  );
}
