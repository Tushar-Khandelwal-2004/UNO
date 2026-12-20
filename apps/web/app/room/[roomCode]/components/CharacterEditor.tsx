"use client";

import { useRef, useState } from "react";
import { characterSchema, type Character } from "@uno/protocol";
import { CharacterFace, colors, Eyes, Mouth } from "./CharacterFace";

export function CharacterEditor({ face, onSave }: { face: Character; onSave: (face: Character) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(face);

  const [part, setPart] = useState<"eyes" | "nose" | "mouth">("eyes");

  function shuffle() {
    const pick = <T,>(values: readonly T[]) => values[Math.floor(Math.random() * values.length)]!;
    const { color, eyes, nose, mouth } = characterSchema.shape;
    setDraft({ color: pick(color.options), eyes: pick(eyes.options), nose: pick(nose.options), mouth: pick(mouth.options) });
  }

  return <>
    <button type="button" aria-label="Edit character" aria-haspopup="dialog"
      className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 p-1 font-bold text-white hover:bg-white/20 sm:absolute sm:right-0 sm:pr-3"
      onClick={() => { setDraft(face); dialog.current?.showModal(); }}>
      <span className="size-6"><CharacterFace face={face} /></span>
      <span className="hidden sm:inline">Edit character</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="mr-1 size-4 sm:hidden" fill="currentColor"><path d="M3 17v4h4L21 7l-4-4z" /></svg>
    </button>
    <dialog ref={dialog} aria-labelledby="character-title" className="m-auto max-h-[92dvh] w-[min(23rem,94vw)] overflow-y-auto rounded-panel border border-white/15 bg-[#263036] p-4 text-center text-white shadow-panel backdrop:bg-black/70">
      <div className="flex items-center justify-between">
        <h2 id="character-title" className="text-lg font-extrabold">Your character</h2>
        <button type="button" aria-label="Randomize" title="Randomize" onClick={shuffle}
          className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3" />
          </svg>
        </button>
      </div>
      <div className="mx-auto my-3 size-[clamp(5rem,24dvh,10rem)]">
        <CharacterFace face={draft} />
      </div>
      <span className="sr-only" aria-live="polite">{draft.color}, {draft.eyes} eyes, {draft.nose} nose, {draft.mouth} mouth</span>
      <div role="group" aria-label="Character color" className="mb-3 flex justify-between gap-1">
        {characterSchema.shape.color.options.map(color =>
          <button key={color} type="button" aria-label={color} title={color} aria-pressed={draft.color === color}
            style={{ backgroundColor: colors[color] }}
            className="aspect-square min-w-0 flex-1 rounded-full text-lg font-black text-black aria-pressed:ring-2 aria-pressed:ring-white"
            onClick={() => setDraft({ ...draft, color })}>{draft.color === color ? "✓" : null}</button>)}
      </div>
      <div role="group" aria-label="Feature" className="mb-2 flex rounded-button bg-black/20 p-1">
        {(["eyes", "nose", "mouth"] as const).map(name =>
          <button key={name} type="button" aria-pressed={part === name} onClick={() => setPart(name)}
            className="flex-1 rounded-lg py-2 text-sm font-bold capitalize text-uno-muted aria-pressed:bg-white/15 aria-pressed:text-white">{name}</button>)}
      </div>
      <div role="group" aria-label={part + " styles"} className={`grid min-h-[5.5rem] gap-1.5 ${part === "nose" ? "grid-cols-4" : "grid-cols-6 grid-rows-2"}`}>
        {characterSchema.shape[part].options.map(option =>
          <button key={option} type="button" aria-label={option} title={option} aria-pressed={draft[part] === option}
            onClick={() => setDraft({ ...draft, [part]: option })}
            className="grid place-items-center rounded-lg bg-[#a8bacc] p-1 hover:bg-white aria-pressed:bg-uno-accent aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-white">
            {part === "nose" ? <span className="w-full max-w-14"><CharacterFace face={{ ...draft, nose: option as Character["nose"] }} /></span> :
              <svg aria-hidden="true" viewBox={part === "eyes" ? "2 4 20 12" : "3 12 18 11"} className="w-full" fill="#191528">
                {part === "eyes" ? <Eyes style={option as Character["eyes"]} /> : <Mouth style={option as Character["mouth"]} />}
              </svg>}
          </button>)}
      </div>
      <div className="mt-4 flex gap-2 text-sm font-extrabold">
        <button type="button" className="rounded-button bg-white/10 px-4 hover:bg-white/20" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" className="flex-1 rounded-button bg-uno-accent py-3 text-[#423100]" onClick={() => { onSave(draft); dialog.current?.close(); }}>Save character</button>
      </div>
    </dialog>
  </>;
}
