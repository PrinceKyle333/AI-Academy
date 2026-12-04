export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="lm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5ef2ff" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <path d="M32 3 L57 17.5 L57 46.5 L32 61 L7 46.5 L7 17.5 Z" fill="#0a0f2c" stroke="url(#lm)" strokeWidth="2.5" />
      <g stroke="#5ef2ff" strokeWidth="1.6" opacity=".7">
        <line x1="19" y1="22" x2="32" y2="32" /><line x1="19" y1="42" x2="32" y2="32" />
        <line x1="45" y1="22" x2="32" y2="32" /><line x1="45" y1="42" x2="32" y2="32" />
        <line x1="19" y1="22" x2="19" y2="42" /><line x1="45" y1="22" x2="45" y2="42" />
      </g>
      {[[19, 22], [19, 42], [45, 22], [45, 42]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" fill="#a78bfa" />
      ))}
      <circle cx="32" cy="32" r="6" fill="#ffc857" />
    </svg>
  );
}

export function Logo({ size = "lg" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <div className="flex items-center gap-4">
      <LogoMark className={big ? "h-16 w-16 sm:h-20 sm:w-20" : "h-11 w-11"} />
      <div>
        <div className={`font-display font-bold leading-none tracking-wide ${big ? "text-5xl sm:text-6xl" : "text-3xl"}`}>
          <span className="bg-gradient-to-r from-holo via-[#9fd8ff] to-nebula bg-clip-text text-transparent">AI</span>{" "}
          <span className="text-ink">ACADEMY</span>
        </div>
        <div className={`mt-1.5 font-display font-semibold uppercase tracking-[0.35em] text-sun ${big ? "text-sm sm:text-base" : "text-[11px]"}`}>
          Train Your Own AI
        </div>
      </div>
    </div>
  );
}
