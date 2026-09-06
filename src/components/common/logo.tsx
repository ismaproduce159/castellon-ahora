import { APP_NAME } from "@/lib/config";

/** Marca propia: sol de azahar sobre ola. Configurable por APP_NAME. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ca-sun" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.8 0.17 70)" />
          <stop offset="100%" stopColor="oklch(0.68 0.18 25)" />
        </linearGradient>
        <linearGradient id="ca-sea" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="oklch(0.32 0.09 240)" />
          <stop offset="100%" stopColor="oklch(0.55 0.13 235)" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ca-sea)" />
      <circle cx="32" cy="27" r="12" fill="url(#ca-sun)" />
      <path d="M6 42c6-6 12-6 18 0s12 6 18 0 12-6 16 0v14H6z" fill="oklch(0.62 0.12 200)" opacity="0.95" />
      <path d="M6 48c6-6 12-6 18 0s12 6 18 0 12-6 16 0v8H6z" fill="oklch(0.96 0.02 85)" opacity="0.9" />
    </svg>
  );
}

export function Logo({ withText = true, className = "" }: { withText?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      {withText ? <span className="font-heading text-lg font-semibold tracking-tight text-foreground">{APP_NAME}</span> : null}
    </span>
  );
}
