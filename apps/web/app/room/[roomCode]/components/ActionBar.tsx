"use client";

export function ActionBar({ isMyTurn, hasNoMoves, drewThisTurn, canCallUno, unoMode, offenderName, unoPending, onDraw, onCallUno, disabled }: { isMyTurn: boolean; hasNoMoves: boolean; drewThisTurn: boolean; canCallUno: boolean; unoMode: "normal" | "urgent" | "catch"; offenderName?: string; unoPending: boolean; onDraw: () => void; onCallUno: () => void; disabled?: boolean }) {
  return (
    <div className="mx-auto grid w-full max-w-xl grid-cols-[repeat(2,minmax(0,1fr))] gap-2 [@media(max-height:479px)_and_(orientation:landscape)]:grid-cols-1">
      <button data-testid="draw-action" type="button" onClick={onDraw} disabled={disabled || !isMyTurn} className={`min-h-11 rounded-button bg-uno-blue px-2 text-sm font-extrabold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-45 ${hasNoMoves ? "animate-[legal-pulse_1.6s_ease-in-out_infinite] motion-reduce:animate-none" : ""}`}>{drewThisTurn ? "Pass" : "Draw card"}</button>
      <button
        data-testid="call-uno"
        type="button"
        onClick={onCallUno}
        disabled={!canCallUno}
        aria-busy={unoPending}
        aria-label={unoMode === "catch" ? `${offenderName} did not call UNO` : undefined}
        className={`flex h-11 min-w-0 items-center justify-center gap-1 rounded-button px-2 text-sm font-extrabold shadow-lg disabled:cursor-not-allowed disabled:opacity-45 aria-busy:opacity-75 aria-busy:shadow-inner ${unoMode === "catch" ? "bg-red-600 text-xs text-white sm:text-sm [@media(max-height:479px)_and_(orientation:landscape)]:flex-col [@media(max-height:479px)_and_(orientation:landscape)]:gap-0 [@media(max-height:479px)_and_(orientation:landscape)]:text-[10px]" : unoMode === "urgent" ? "bg-uno-accent text-[#493600]" : "bg-[#0a3458] text-white"} ${unoMode !== "normal" && !unoPending ? "animate-pulse motion-reduce:animate-none" : ""}`}
      >
        {unoMode === "catch" ? <><span data-testid="uno-offender-name" className="min-w-0 max-w-full truncate">{offenderName}</span><span className="shrink-0 whitespace-nowrap">did not call UNO</span></> : unoMode === "urgent" ? "Call UNO now" : "Call UNO"}
      </button>
    </div>
  );
}
