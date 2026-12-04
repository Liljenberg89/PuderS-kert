import { ExternalLink as ExternalIcon } from "lucide-react";
import type { ReactNode } from "react";

interface ExternalLinkProps {
  href: string;
  children: ReactNode;
}

/** Länk till en annan sajt, med ikon. Öppnas i samma flik. */
export function ExternalLink({ href, children }: ExternalLinkProps) {
  return (
    <a href={href} rel="noopener">
      {children}
      <ExternalIcon
        className="icon icon--inline"
        aria-hidden="true"
        strokeWidth={1.75}
      />
    </a>
  );
}
