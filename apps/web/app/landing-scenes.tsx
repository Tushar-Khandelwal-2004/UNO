const colors = { red: "#f13a43", yellow: "#ffdb34", green: "#0bb96c", blue: "#258be8" };

export function Card({ color, value }: { color: keyof typeof colors; value: number }) {
  return (
    <svg viewBox="0 0 90 126" aria-hidden="true">
      <rect x="1" y="1" width="88" height="124" rx="12" fill={colors[color]} stroke="white" strokeWidth="2" />
      <ellipse cx="45" cy="63" rx="26" ry="40" fill="white" transform="rotate(25 45 63)" />
      <text x="45" y="78" fill={colors[color]} stroke="#0c1014" strokeWidth="1.2" paintOrder="stroke" fontSize="43" fontWeight="700" textAnchor="middle">{value}</text>
      <g fill="#0c1014" fontSize="17" fontWeight="700">
        <text x="8" y="22">{value}</text>
        <text x="8" y="22" transform="rotate(180 45 63)">{value}</text>
      </g>
    </svg>
  );
}

export function CardFan() {
  return (
    <div className="arcade-fan" aria-hidden="true">
      <Card color="blue" value={2} /><Card color="green" value={5} /><Card color="yellow" value={9} /><Card color="red" value={7} />
    </div>
  );
}

export function TableScene() {
  return (
    <figure className="arcade-demo arcade-table-scene" data-arcade-loop aria-hidden="true">
      <div className="arcade-demo-top arcade-label"><span>◷ Your turn</span><span>Discard</span></div>
      <div className="arcade-discard"><Card color="red" value={5} /><div className="arcade-landed"><Card color="yellow" value={5} /></div></div>
      <div className="arcade-hand">
        <div className="arcade-locked"><Card color="blue" value={2} /><span className="arcade-chip">Locked</span></div>
        <div><Card color="red" value={8} /></div>
        <div className="arcade-moving"><Card color="yellow" value={5} /></div>
        <div><Card color="green" value={3} /></div>
        <div><Card color="red" value={7} /></div>
      </div>
    </figure>
  );
}

export function CatchScene() {
  return (
    <figure className="arcade-demo arcade-catch-scene" data-arcade-loop aria-hidden="true">
      <div className="arcade-catch-seat"><span className="arcade-label">Sam</span><span>1 card</span><span className="arcade-missed arcade-label">UNO missed</span></div>
      <span className="arcade-catch-button arcade-label">Sam did not call UNO</span>
      <span className="arcade-catch-penalty arcade-chip">+4</span>
    </figure>
  );
}
