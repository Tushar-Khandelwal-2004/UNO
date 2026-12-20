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
  Tongue: "M6 15h12v2h-3v3H9v-3H6z",
  Fangs: "M6 15h12v4H6z",
  Kiss: "M10 14h4v1h1v3h-1v1h-4v-1h3v-1h-2v-1h2v-1h-3z",
  Wobbly: "M5 16h2v-1h3v2h3v-2h3v1h3v2h-4v-1h-1v2H9v-2H8v1H5z",
  Bunny: "M6 15h12v1h-3v4H9v-4H6z",
  Gasp: "M8 15h8v1h1v4H7v-4h1z",
  Cat: "M6 15h2v2h3v-2h2v2h3v-2h2v3h-2v1h-4v-1h-1v1H8v-1H6z",
  Drool: "M6 15h12v3H6z",
};

export function Mouth({ style }: { style: Character["mouth"] }) {
  return <>
    <path d={mouths[style]} />
    {style === "Grin" && <><path fill="white" d="M8 15h8v1H8z" /><path fill="#ff6388" d="M10 17h4v1h-4z" /></>}
    {style === "Tongue" && <path fill="#ff587a" d="M10 16h2v2h1v-2h1v4h-4z" />}
    {style === "Fangs" && <path fill="white" d="M7 15h3v2H9v1H8v-1H7zm7 0h3v2h-1v1h-1v-1h-1z" />}
    {style === "Bunny" && <path fill="white" d="M10 16h2v3h-2zm3 0h1v3h-1z" />}
    {style === "Gasp" && <path fill="#ff6388" d="M9 19v-1h6v1z" />}
    {style === "Drool" && <path fill="#72faff" d="M13 17h4v4h-2v-3h-2z" />}
  </>;
}

function Eye({ style, right }: { style: Character["eyes"]; right: boolean }) {
  switch (style) {
    case "Hearts": return <path fill="#e31250" d="M1 0h2v1h1V0h2v1h1v3H6v1H5v1H4v1H3V6H2V5H1V4H0V1h1z" />;
    case "Dizzy": return <path d="M0 0h7v7H0V2h5v3H2V4h2V3H1v3h5V1H0z" />;
    case "Sleepy": return <path d="M0 3h7v2H5v1H2V5H0z" />;
    case "Stars": return <path fill="#fff687" stroke="#432237" strokeWidth=".7" d="M3 0h1v2h3v2H5v1h1v2H4V6H3v1H1V5h1V4H0V2h3z" />;
    case "Knocked out": return <path d="M0 0h2v1h1v1h1V1h1V0h2v2H6v1H5v1h1v1h1v2H5V6H4V5H3v1H2v1H0V5h1V4h1V3H1V2H0z" />;
    case "Tears": return <><path fill="#27afff" d="M1 4h4v5H1z" /><path d="M0 2h7v2H0z" /></>;
    case "Furious": return <><path fill="white" d="M0 2h6v4H0z" /><path d="M0 0h2v1h2v1h3v2H5v2H3V3H1V2H0z" /></>;
  }
  if (style === "Happy" || (style === "Wink" && right)) return <path d="M0 5V3h2V2h3v1h2v2H5V4H2v1z" />;
  return <>
    <path d="M1 0h5v1h1v5H6v1H1V6H0V1h1z" />
    <rect x="1" y="1" width="5" height="5" fill="white" />
    <path d={style === "Crossed" ? "M4 2h2v4H4z" : "M3 2h2v3H2V3h1z"} />
  </>;
}

export function Eyes({ style }: { style: Character["eyes"] }) {
  if (style === "Cool") return <>
    <path d="M3 8h18v2h-1v2h-6v-2h-4v2H4v-2H3z" />
    <path fill="#99eaff" d="M5 9h3v1H5zm10 0h3v1h-3z" />
  </>;
  return <>
    <g transform="translate(4 6)"><Eye style={style} right={false} /></g>
    <g transform="translate(20 6) scale(-1 1)"><Eye style={style} right /></g>
  </>;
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
      <Mouth style={face.mouth} />
    </svg>
  );
}
