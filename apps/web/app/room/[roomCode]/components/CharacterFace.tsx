import { characterSchema, type Character, type PublicPlayer } from "@uno/protocol";

export const colors: Record<Character["color"], string> = {
  Gold: "#ffce43", Coral: "#ff796a", Peach: "#ffb880", Mint: "#56e0ba",
  Sky: "#65caff", Lilac: "#ba9bff", Rose: "#ff91c1", Lime: "#bcdf53",
};

export function characterFor(player: PublicPlayer): Character {
  const palette = characterSchema.shape.color.options;
  return player.character ?? {
    color: palette[parseInt(player.id.slice(0, 4), 16) % palette.length] ?? "Gold",
    eyes: "Round", nose: "Button", mouth: "Smile",
  };
}

const mouths = {
  Smile: "M8 15h2v1h4v-1h2v2h-2v1h-4v-1H8z",
  Grin: "M7 15h10v3h-2v1H9v-1H7z",
  Surprised: "M10 15h4v4h-4z",
  Smirk: "M9 16h5v-1h2v2h-2v1H9z",
};

function Eyes({ style }: { style: Character["eyes"] }) {
  if (style === "Cool") return <>
    <path d="M3 8h18v2h-1v2h-6v-2h-4v2H4v-2H3z" />
    <path fill="#99eaff" d="M5 9h3v1H5zm10 0h3v1h-3z" />
  </>;
  return [4, 13].map(x =>
    <g key={x} transform={`translate(${x} 6)`}>
      {style === "Happy" || (style === "Wink" && x === 13) ?
        <path d="M0 5V3h2V2h3v1h2v2H5V4H2v1z" /> :
        <>
          <path d="M1 0h5v1h1v5H6v1H1V6H0V1h1z" />
          <rect x="1" y="1" width="5" height="5" fill="white" />
          <path d="M3 2h2v3H2V3h1z" />
        </>}
    </g>);
}

export function CharacterFace({ face }: { face: Character }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="block size-full" shapeRendering="crispEdges" fill="#191528">
      <path d="M7 0h10v1h3v2h2v4h1v11h-1v3h-2v2h-6v-2h-4v2H4v-2H2v-3H1V7h1V3h2V1h3z" />
      <path fill={colors[face.color]} d="M7 1h10v1h3v2h1v4h1v10h-1v2h-2v2h-4v-2H9v2H5v-2H3v-2H2V8h1V4h2V2h2z" />
      <path opacity=".2" d="M2 16h2v2h3v1h10v-1h3v-2h2v2h-1v2h-2v2h-4v-2H9v2H5v-2H3v-2H2z" />
      <path fill="white" opacity=".55" d="M5 4h2V3h5v1H7v1H5z" />
      <Eyes style={face.eyes} />
      <path fill="#fa526c" opacity=".65" d="M3 13h4v1H3zm14 0h4v1h-4z" />
      {face.nose === "Button" && <><path d="M10 12h4v2h-4z" /><path fill="#ff987d" d="M11 12h2v1h-2z" /></>}
      {face.nose === "Pointy" && <path d="M11 11h1v2h2v1h-4v-2h1z" />}
      {face.nose === "Tiny" && <path d="M11 13h2v1h-2z" />}
      <path d={mouths[face.mouth]} />
      {face.mouth === "Grin" && <><path fill="white" d="M8 15h8v1H8z" /><path fill="#ff6388" d="M10 17h4v1h-4z" /></>}
    </svg>
  );
}
