"use client";

import { useRef, useState } from "react";
import { characterSchema, type Character } from "@uno/protocol";
import { CharacterFace, colors } from "./CharacterFace";

export function CharacterEditor({ face, onSave }: { face: Character; onSave: (face: Character) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(face);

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
      <div className="mx-auto my-3 size-[clamp(5rem,20dvh,9rem)]"><CharacterFace face={draft} /></div>
      <div role="group" aria-label="Character color" className="mb-3 flex justify-between gap-1">
        {characterSchema.shape.color.options.map(color =>
          <button key={color} type="button" aria-label={color} title={color} aria-pressed={draft.color === color}
            style={{ backgroundColor: colors[color] }}
            className="aspect-square min-w-0 flex-1 rounded-full text-lg font-black text-black aria-pressed:ring-2 aria-pressed:ring-white"
            onClick={() => setDraft({ ...draft, color })}>{draft.color === color ? "✓" : null}</button>)}
      </div>
      {(["eyes", "nose", "mouth"] as const).map(part =>
        <label key={part} className="mb-2 flex items-center justify-between rounded-button bg-black/20 pl-3 text-sm font-bold capitalize">
          {part}
          <select value={draft[part]} className="w-3/5 rounded-button bg-uno-panel-light px-3 py-2 text-white"
            onChange={event => setDraft({ ...draft, [part]: event.target.value })}>
            {characterSchema.shape[part].options.map(option => <option key={option} className="bg-uno-panel">{option}</option>)}
          </select>
        </label>)}
      <div className="mt-4 flex gap-2 text-sm font-extrabold">
        <button type="button" className="rounded-button bg-white/10 px-4 hover:bg-white/20" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" className="flex-1 rounded-button bg-uno-accent py-3 text-[#423100]" onClick={() => { onSave(draft); dialog.current?.close(); }}>Save character</button>
      </div>
    </dialog>
  </>;
}
