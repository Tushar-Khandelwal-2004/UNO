"use client";

import { useRef, useState } from "react";
import { characterSchema, type Character } from "@uno/protocol";
import { CharacterFace, colors } from "./CharacterFace";

export function CharacterEditor({ face, onSave }: { face: Character; onSave: (face: Character) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(face);

  function cycle(part: keyof Character, direction: number) {
    const options: readonly string[] = characterSchema.shape[part].options;
    const index = options.indexOf(draft[part]);
    setDraft({ ...draft, [part]: options[(index + direction + options.length) % options.length] });
  }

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
      <h2 id="character-title" className="text-xl font-extrabold">Your character</h2>
      <div className="relative my-3 rounded-button bg-[radial-gradient(ellipse,#355979,#162434)] p-2">
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="w-[58%] max-w-48"><CharacterFace face={draft} /></div>
        </div>
        {(["color", "eyes", "nose", "mouth"] as const).map(part =>
          <div key={part} className="relative flex h-12 items-center justify-between">
            {[-1, 1].map(direction =>
              <button key={direction} type="button" aria-label={`${direction < 0 ? "Previous" : "Next"} ${part}`}
                className="grid size-11 place-items-center rounded-lg text-white hover:bg-white/10 hover:text-uno-accent active:scale-90"
                onClick={() => cycle(part, direction)}>
                <svg aria-hidden="true" viewBox="0 0 24 20" className={direction < 0 ? "w-6" : "w-6 rotate-180"}>
                  <path fill="currentColor" d="M0 10 11 0v6h13v8H11v6Z" />
                </svg>
                <span className="text-[10px] font-bold uppercase">{part}</span>
              </button>)}
          </div>)}
        <span className="sr-only" aria-live="polite">{draft.color}, {draft.eyes} eyes, {draft.nose} nose, {draft.mouth} mouth</span>
      </div>
      <div role="group" aria-label="Character color" className="mb-3 flex justify-between gap-1">
        {characterSchema.shape.color.options.map(color =>
          <button key={color} type="button" aria-label={color} title={color} aria-pressed={draft.color === color}
            style={{ backgroundColor: colors[color] }}
            className="aspect-square min-w-0 flex-1 rounded-full text-lg font-black text-black aria-pressed:ring-2 aria-pressed:ring-white"
            onClick={() => setDraft({ ...draft, color })}>{draft.color === color ? "✓" : null}</button>)}
      </div>
      <button type="button" onClick={shuffle} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">
        <span aria-hidden="true">🎲</span> Randomize
      </button>
      <div className="mt-4 flex gap-2 text-sm font-extrabold">
        <button type="button" className="rounded-button bg-white/10 px-4 hover:bg-white/20" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" className="flex-1 rounded-button bg-uno-accent py-3 text-[#423100]" onClick={() => { onSave(draft); dialog.current?.close(); }}>Save character</button>
      </div>
    </dialog>
  </>;
}
