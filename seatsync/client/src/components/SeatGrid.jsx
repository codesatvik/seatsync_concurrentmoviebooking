const ROWS = ["A", "B", "C", "D", "E", "F"];

export default function SeatGrid({
  seats,
  currentUserId,
  busySeat,
  onSeatClick,
}) {
  const getSeatState = (seat) => {
    if (seat.status === "booked") return "booked";
    if (seat.status === "locked") {
      return String(seat.lockedBy) === String(currentUserId)
        ? "locked_by_me"
        : "locked_by_other";
    }
    return "available";
  };

  const stateClasses = {
    available:
      "border-sage/70 bg-[#1a2620] text-[#a9ddc0] hover:border-sage-bright hover:bg-sage hover:text-[#11100e] cursor-pointer",
    locked_by_me:
      "border-brass-bright bg-brass text-[#1b1713] font-bold shadow-[0_4px_14px_rgba(212,160,74,0.28)] hover:bg-brass-bright cursor-pointer",
    locked_by_other:
      "seat-hatch border-cinema-border-strong bg-cinema-elevated text-ivory-faint cursor-not-allowed",
    booked:
      "border-[#852720] bg-[#4c1713] text-[#c77b75] cursor-not-allowed",
  };

  const seatBaseBar = {
    available: "bg-sage/60 group-hover:bg-[#11100e]/40",
    locked_by_me: "bg-[#1b1713]/40",
    locked_by_other: "bg-cinema-border-strong",
    booked: "bg-[#852720]/80",
  };

  return (
    <div className="rounded-sm border border-cinema-border bg-cinema-surface p-5 sm:p-8">
      {/* Curved Cinema Projection Screen */}
      <div className="mb-9 flex flex-col items-center">
        <div className="relative w-4/5 max-w-lg">
          <div className="h-2.5 w-full rounded-t-[100%] border-t-2 border-paper/90 bg-gradient-to-b from-paper/35 to-transparent shadow-[0_-4px_26px_rgba(244,238,225,0.22)]" />
          <div className="mx-auto h-6 w-11/12 bg-gradient-to-b from-paper/[0.07] to-transparent" />
        </div>
        <span className="-mt-3 font-mono text-[10px] font-semibold tracking-[0.32em] text-ivory-faint uppercase">
          Main Screen · Front of Auditorium
        </span>
      </div>

      {/* Seat Rows */}
      <div className="space-y-3 overflow-x-auto pb-2">
        {ROWS.map((rowLabel) => {
          const rowSeats = seats
            .filter((s) => s.row === rowLabel)
            .sort((a, b) => a.number - b.number);

          if (rowSeats.length === 0) return null;
          const isVip = rowSeats[0].tier === "VIP";

          return (
            <div key={rowLabel}>
              {/* Subtle divider between VIP front section and Standard rows */}
              {rowLabel === "C" && (
                <div className="my-4 flex items-center gap-3 px-4">
                  <div className="h-[1px] flex-1 bg-cinema-border" />
                  <span className="font-mono text-[9px] tracking-[0.26em] text-ivory-faint uppercase">
                    Standard Seating
                  </span>
                  <div className="h-[1px] flex-1 bg-cinema-border" />
                </div>
              )}

              <div className="flex items-center justify-center gap-2 sm:gap-3">
                <div className="flex w-16 shrink-0 items-center justify-end gap-1.5 pr-1">
                  {isVip && (
                    <span className="rounded-xs border border-brass/50 bg-brass/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-brass-bright uppercase">
                      VIP
                    </span>
                  )}
                  <span className="font-mono text-xs font-semibold text-ivory-faint">
                    {rowLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {rowSeats.map((seat, idx) => {
                    const state = getSeatState(seat);
                    const isBusy = busySeat === seat.seatNumber;
                    const disabled =
                      isBusy ||
                      state === "booked" ||
                      state === "locked_by_other";

                    return (
                      <button
                        key={seat.seatNumber}
                        type="button"
                        disabled={disabled}
                        onClick={() => onSeatClick(seat, state)}
                        title={`${seat.seatNumber} (${seat.tier} · $${seat.price}) — ${state.replaceAll("_", " ")}`}
                        className={`group relative flex h-10 w-10 flex-col items-center justify-center rounded-t-lg rounded-b-xs border font-mono text-[11px] font-semibold transition sm:h-11 sm:w-11 ${
                          idx === 4 ? "ml-4 sm:ml-7" : ""
                        } ${stateClasses[state]} ${isBusy ? "animate-pulse opacity-60" : ""}`}
                      >
                        <span className="-mt-0.5 leading-none">
                          {seat.seatNumber}
                        </span>
                        {/* Theater seat cushion base indicator */}
                        <span
                          className={`mt-1 h-[3px] w-5 rounded-full transition ${seatBaseBar[state]}`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Right row label for auditorium symmetry */}
                <div className="hidden w-6 shrink-0 pl-1 sm:block">
                  <span className="font-mono text-xs font-semibold text-ivory-faint">
                    {rowLabel}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Auditorium Legend */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-cinema-border pt-5 text-xs text-ivory-muted">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t-md rounded-b-xs border border-sage/70 bg-[#1a2620]" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t-md rounded-b-xs border border-brass-bright bg-brass" />
          <span>Your Hold</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="seat-hatch h-4 w-4 rounded-t-md rounded-b-xs border border-cinema-border-strong bg-cinema-elevated" />
          <span>Held by Another</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t-md rounded-b-xs border border-[#852720] bg-[#4c1713]" />
          <span>Sold / Booked</span>
        </div>
      </div>
    </div>
  );
}
