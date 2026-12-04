interface Props extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "default" | "holo" | "sun";
  small?: boolean;
  innerClassName?: string;
}

const BORDER = { default: "bg-line/80", holo: "bg-holo/60", sun: "bg-sun/70" };

/** Chamfered holographic panel: the game's signature container shape. */
export function Panel({ tone = "default", small, className = "", innerClassName = "", children, ...rest }: Props) {
  const shape = small ? "chamfer-sm" : "chamfer";
  return (
    <div {...rest} className={`${shape} p-px ${BORDER[tone]} ${className}`}>
      <div className={`${shape} relative h-full w-full bg-night-900/95 ${innerClassName}`}>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        {children}
      </div>
    </div>
  );
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`font-display text-[11px] font-semibold uppercase tracking-[0.22em] text-holo/80 ${className}`}>{children}</div>;
}
