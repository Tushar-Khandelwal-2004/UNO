"use client";

import { useState, type CSSProperties } from "react";

const cards = [
  { value: 2, face: "#2069cc", ink: "#174e9c", x: -0.75, y: 0.16, angle: -20 },
  { value: 5, face: "#198454", ink: "#10633e", x: -0.38, y: 0.04, angle: -10 },
  { value: 7, face: "#de303f", ink: "#b8192e", x: 0, y: 0, angle: 0 },
  { value: 9, face: "#efb82f", ink: "#805000", x: 0.38, y: 0.04, angle: 10 },
  { value: 3, face: "#2069cc", ink: "#174e9c", x: 0.75, y: 0.16, angle: 20 },
];

export function LandingFan({ compact, raised = false }: { compact: boolean; raised?: boolean }) {
  const [spread, setSpread] = useState(false);

  return (
    <div
      aria-hidden="true"
      data-landing-fan
      onPointerUp={(event) => {
        if (event.pointerType !== "mouse") setSpread((current) => !current);
      }}
      className={`relative mx-auto ${raised ? "w-full max-w-[440px]" : "w-[min(66vw,440px)]"} touch-manipulation overflow-y-clip select-none ${compact ? "[--fan-card:clamp(36px,min(16vw,14dvh),92px)] [@media(max-height:400px)_and_(max-width:559px)]:[--fan-card:32px]" : "[--fan-card:clamp(72px,17vw,148px)]"} ${spread ? "[--fan-spread:1.17] [--fan-lift:-7px]" : "[--fan-spread:1] [--fan-lift:0px]"} hover:[--fan-spread:1.17] hover:[--fan-lift:-7px]`}
    >
      {cards.map(({ value, face, ink, x, y, angle }, index) => (
        <div
          key={value}
          data-landing-card
          style={{
            "--fan-x": x,
            "--fan-y": y,
            "--fan-angle": `${angle}deg`,
            "--fan-delay": `${800 + index * 85}ms`,
            "--drift-delay": `${1550 + index * 145}ms`,
          } as CSSProperties}
          className={`absolute ${raised ? "bottom-[12%]" : "bottom-[calc(var(--fan-card)*-.47)]"} left-1/2 w-(--fan-card) -translate-x-1/2 [animation:landing-card-in_690ms_var(--fan-delay)_cubic-bezier(.2,.75,.25,1)_both] motion-reduce:animate-none`}
        >
          <div className="origin-[50%_86%] [transform:translate(calc(var(--fan-card)*var(--fan-x)*var(--fan-spread)),calc(var(--fan-card)*var(--fan-y)_+_var(--fan-lift)))_rotate(calc(var(--fan-angle)*var(--fan-spread)))] transition-transform duration-300 ease-out motion-reduce:transition-none">
            <svg viewBox="0 0 100 145" className="block w-full drop-shadow-[0_12px_18px_#0009] motion-safe:[animation:landing-card-drift_5s_var(--drift-delay)_ease-in-out_infinite]">
              <rect x="2" y="2" width="96" height="141" rx="11" fill={face} stroke="#f8f6ef" strokeWidth="4" />
              <ellipse cx="50" cy="72.5" rx="32" ry="49" transform="rotate(25 50 72.5)" fill="#f8f6ef" />
              <g fill={value === 9 ? "#513000" : "#fff"} fontSize="17" fontWeight="900" textAnchor="middle">
                <text x="14" y="24">{value}</text>
                <text x="14" y="24" transform="rotate(180 50 72.5)">{value}</text>
              </g>
              <text x="50" y="74" fill={ink} fontSize="63" fontWeight="900" textAnchor="middle" dominantBaseline="central" transform="rotate(11 50 74)">{value}</text>
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}
