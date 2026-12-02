"use client";

export function ActionBar({ isMyTurn, hasNoMoves, drewThisTurn, canCallUno, unoLabel, onDraw, onCallUno, disabled }: { isMyTurn: boolean; hasNoMoves: boolean; drewThisTurn: boolean; canCallUno: boolean; unoLabel: string; onDraw: () => void; onCallUno: () => void; disabled?: boolean }) {
  return (
    <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-2 [@media(max-height:479px)_and_(orientation:landscape)]:grid-cols-1">
      <button data-testid="draw-action" type="button" onClick={onDraw} disabled={disabled || !isMyTurn} className={`min-h-11 rounded-button bg-uno-blue px-2 text-sm font-extrabold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-45 ${hasNoMoves ? "animate-[legal-pulse_1.6s_ease-in-out_infinite] motion-reduce:animate-none" : ""}`}>{drewThisTurn ? "Pass" : "Draw card"}</button>
      <button data-testid="call-uno" type="button" onClick={onCallUno} disabled={disabled || !canCallUno} className={`min-h-11 rounded-button bg-[#0a3458] px-2 text-sm font-extrabold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-45 ${unoLabel.startsWith("UNO!") ? "bg-uno-accent text-[#493600]" : ""}`}>{unoLabel}</button>
    </div>
  );
}
