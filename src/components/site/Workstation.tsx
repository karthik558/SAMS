import { useId } from "react";

// The screen, keyboard and case share the same two isometric axes.
export function Workstation({ error }: { error?: 400 | 404 }) {
  const id = useId();
  return (
    <svg viewBox="0 0 560 440" aria-hidden="true" className="w-full text-zinc-800 dark:text-zinc-300" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="currentColor" stroke="none" opacity=".22" />
        </pattern>
      </defs>
      <rect x="22" y="30" width="516" height="376" rx="60" stroke="none" fill={`url(#${id})`} />
      <path d="M24 287 300 148 537 267 260 406Z" className="fill-card" />
      <path d="M24 287v9l236 119 277-139v-9L260 406Z" className="fill-muted" />
      <path d="M260 406v9M60 279l215 108M277 387l221-111" opacity=".3" strokeDasharray="3 6" />
      {/* Stand and monitor */}
      <path d="m175 280 83-42 98 49-84 42Z" className="fill-muted" />
      <path d="M175 280v6l97 49 84-42v-6l-84 42Z" className="fill-background" />
      <path d="M243 222v55l55 28 14-7v-62" className="fill-muted" />
      <path d="M298 258v47l14-7v-40" fill="currentColor" opacity=".3" />
      <g transform="translate(0 -10) scale(1 .94)">
        <path d="M122 48q0-6 6-9l13-6q4-2 10 1l269 135q8 4 8 13v153q0 6-5 9l-16 8L122 203Z" className="fill-muted" />
        <path d="m407 178 17-8" />
        <g transform="matrix(1 .5 0 1 122 38)">
          <rect width="289" height="171" rx="8" className="fill-zinc-800 dark:fill-zinc-950" />
          <rect x="8" y="8" width="273" height="147" rx="3" className="fill-card" />
          <circle cx="144" cy="163" r="2" className="fill-primary" stroke="none" />
          {error ? (
            <g stroke="none" textAnchor="middle">
              <text x="144" y="107" fontSize="84" fontWeight="800" letterSpacing="-5" className="fill-primary">{error}</text>
              <path d="M35 44V30h14m192 0h14v14M35 117v14h14m192 0h14v-14" stroke="currentColor" strokeWidth="2" />
            </g>
          ) : (
            <>
              <path d="M8 29h273M61 29v126" opacity=".4" />
              <g stroke="none" className="fill-primary">
                <rect x="17" y="16" width="31" height="6" rx="2" />
                <rect x="15" y="38" width="39" height="10" rx="2" opacity=".22" />
                <circle cx="268" cy="19" r="5" />
              </g>
              <path d="M21 43h21m-21 14h27M21 71h19M21 85h25M21 99h17" strokeWidth="3" opacity=".55" />
              <path d="M75 42h64" strokeWidth="5" />
              <rect x="74" y="52" width="120" height="56" rx="4" className="fill-background" strokeOpacity=".25" />
              {[14, 22, 18, 30, 27, 39, 35, 44].map((height, i) => (
                <rect key={i} x={85 + i * 13} y={101 - height} width="8" height={height} rx="1" className="fill-primary" opacity={i % 2 ? 1 : .55} stroke="none" />
              ))}
              <circle cx="236" cy="80" r="21" strokeWidth="10" opacity=".15" />
              <circle cx="236" cy="80" r="21" strokeWidth="10" strokeDasharray="86 132" className="stroke-primary" />
              {[120,132,144].map(y => <path key={y} d={`M76 ${y}h56m25 0h29m42 0h31`} opacity=".4" strokeWidth="3" />)}
            </>
          )}
        </g>
      </g>
      {/* Keyboard and mouse */}
      <g transform="matrix(1 .5 -1 .5 138 248)">
        <path d="M0 53v6h150V6l-5-6" fill="currentColor" />
        <rect width="150" height="53" rx="4" className="fill-muted" />
        {Array.from({ length: 4 }, (_, row) => (
          <g key={row} transform={`translate(6 ${5 + row * 11})`}>
            {Array.from({ length: 13 }, (_, col) => (
              <rect key={col} x={col * 10.7} width="8" height="7" rx="1" strokeWidth=".8" className={col === 12 && row === 2 ? "fill-primary" : "fill-card"} />
            ))}
          </g>
        ))}
        <path d="M45 48h58" strokeWidth="3" />
        <rect x="170" y="5" width="23" height="39" rx="11" className="fill-background" />
        <path d="M170 21h23m-11-16v16" />
      </g>
      {/* Asset label */}
      <path d="M399 199h59l22-23v-29" className="stroke-primary" strokeWidth="2" />
      <circle cx="399" cy="199" r="5" className="fill-primary stroke-card" strokeWidth="2" />
      <g transform="translate(412 67)">
        <rect width="122" height="80" rx="9" className="fill-card" />
        <text x="61" y="26" textAnchor="middle" fontSize="14" fontFamily="monospace" fontWeight="700" fill="currentColor" stroke="none">{error ? "ERROR" : "AST-001"}</text>
        {error ? <path d="M21 53h21l7-14 11 27 10-21 6 8h25" className="stroke-primary" strokeWidth="3" /> :
          [20,24,31,37,41,49,56,60,67,71,77,85,89,96,102].map((x,i) => <path key={x} d={`M${x} 38v27`} strokeLinecap="butt" strokeWidth={i%3+1} />)}
      </g>
    </svg>
  );
}
