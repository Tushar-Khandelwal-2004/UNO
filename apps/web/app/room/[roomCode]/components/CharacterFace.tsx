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

export function CharacterFace({ face }: { face: Character }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="block size-full" fill="#251e32" stroke="#251e32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="50" cy="50" r="48" fill={colors[face.color]} />
      <path d="M6 52Q49 121 94 52A44 44 0 0 1 6 52" opacity=".14" stroke="none" />
      <path d="M21 24Q28 16 38 14" stroke="white" opacity=".55" fill="none" />
      <path d="M17 58h8m50 0h8" stroke="#e7455d" opacity=".5" strokeWidth="8" />
      {face.eyes === "Cool" ? <path d="M12 32H88L84 46Q69 60 58 46L54 37H46L42 46Q31 60 16 46Z" /> :
        [30, 70].map(x => face.eyes === "Happy" || (face.eyes === "Wink" && x === 70)
          ? <path key={x} d={`M${x - 9} 42q9 -14 18 0`} fill="none" strokeWidth="6" />
          : <g key={x}><ellipse cx={x} cy="40" rx="11" ry="13" fill="white" /><circle cx={x + 1} cy="42" r="5" /><circle cx={x + 3} cy="39" r="2" fill="white" stroke="none" /></g>)}
      {face.nose === "Button" && <ellipse cx="50" cy="54" rx="7" ry="5" fill="#ff946b" strokeWidth="3" />}
      {face.nose === "Pointy" && <path d="M51 44l-7 13h11" fill="none" />}
      {face.nose === "Tiny" && <circle cx="50" cy="54" r="2" />}
      {face.mouth === "Smile" && <path d="M32 66q18 21 36 0" fill="none" strokeWidth="5" />}
      {face.mouth === "Smirk" && <path d="M38 73q21 2 29 -10" fill="none" strokeWidth="5" />}
      {face.mouth === "Surprised" && <ellipse cx="50" cy="73" rx="8" ry="10" />}
      {face.mouth === "Grin" && <><path d="M29 64h42C67 90 33 90 29 64Z" fill="white" /><path d="M34 73h32" strokeWidth="3" /></>}
    </svg>
  );
}
