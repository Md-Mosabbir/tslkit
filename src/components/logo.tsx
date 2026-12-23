import { cn } from "@/lib/utils";

/**
 * The tslkit mark: an isometric cube (the 3D part) with a node socket on its
 * top face (the TSL node part). Drawn in currentColor, so it follows the theme.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path
        d="M16 2.5 27.7 9.25 16 16 4.3 9.25Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M4.3 9.25 16 16v13.5L4.3 22.75Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M27.7 9.25 16 16v13.5l11.7-6.75Z"
        fill="currentColor"
        fillOpacity="0.4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="9.25" r="2.4" fill="currentColor" />
    </svg>
  );
}

/** Mark plus wordmark, for headers. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-lg font-semibold tracking-tight", className)}>
      <LogoMark />
      tslkit
    </span>
  );
}
