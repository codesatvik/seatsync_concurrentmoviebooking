import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { X, Printer, Copy, Check, Film, Ticket } from "lucide-react";

function TicketBarcode({ code = "SS-2026-00000000" }) {
  const bars = useMemo(() => {
    const result = [];
    let x = 4;
    // Start guard bars
    result.push({ x, w: 2, h: 46 });
    x += 4;
    result.push({ x, w: 1, h: 46 });
    x += 3;

    for (let i = 0; i < code.length; i++) {
      const charCode = code.charCodeAt(i);
      const pattern = [
        ((charCode >> 0) & 1) ? 2.5 : 1.2,
        ((charCode >> 1) & 1) ? 2 : 1.2,
        ((charCode >> 2) & 1) ? 3 : 1.4,
        ((charCode >> 3) & 1) ? 1.8 : 1.1,
      ];
      for (let p = 0; p < pattern.length; p++) {
        const w = pattern[p];
        if (p % 2 === 0) {
          result.push({ x, w, h: 40 });
        }
        x += w + 1.1;
      }
    }

    // End guard bars
    result.push({ x, w: 1, h: 46 });
    x += 3;
    result.push({ x, w: 2, h: 46 });
    x += 6;

    return { rects: result, totalWidth: Math.ceil(x) };
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${bars.totalWidth} 48`}
      className="h-12 w-full max-w-[210px]"
      aria-label={`Barcode for ${code}`}
      role="img"
    >
      {bars.rects.map((bar, idx) => (
        <rect
          key={idx}
          x={bar.x}
          y={1}
          width={bar.w}
          height={bar.h}
          fill="#1B1713"
        />
      ))}
    </svg>
  );
}

export default function TicketModal({
  booking,
  patronName,
  onClose,
  showAllTicketsLink = false,
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!booking) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [booking, onClose]);

  if (!booking) return null;

  const eventDate = new Date(booking.eventDate);
  const formattedDate = eventDate.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const formattedTime = eventDate.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const bookedDate = booking.createdAt
    ? new Date(booking.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

  const seatCount = booking.seats?.length || 1;
  const admitLabel = seatCount === 1 ? "ADMIT ONE" : `ADMIT ${seatCount}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(booking.ticketCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Ticket ${booking.ticketCode}`}
    >
      <div
        className="w-full max-w-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar above physical ticket */}
        <div className="mb-3 flex items-center justify-between text-xs text-ivory-muted">
          <div className="flex items-center gap-2 font-mono tracking-widest uppercase">
            <Film className="h-3.5 w-3.5 text-brass" />
            <span>Official Admission Ticket</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded border border-cinema-border bg-cinema-surface px-2.5 py-1 text-ivory-muted transition hover:border-cinema-border-strong hover:text-ivory"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* Physical Two-Part Cinema Ticket */}
        <div
          id="printable-ticket"
          className="relative flex flex-col overflow-hidden rounded-sm shadow-[0_28px_70px_rgba(0,0,0,0.75)] md:flex-row"
        >
          {/* LEFT: Main Ticket Body */}
          <div className="ticket-paper relative flex-1 text-ink">
            {/* Crimson Velvet Top Marquee Strip */}
            <div className="flex items-center justify-between border-b-2 border-[#7f1d17] bg-[#a8261e] px-5 py-3 text-[#f6efe0]">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-xs border border-[#e6b865]/50 bg-[#7f1d17] font-serif text-xs font-bold text-[#e6b865]">
                  S
                </span>
                <div>
                  <p className="font-mono text-[10px] tracking-[0.26em] text-[#f6efe0]/80 uppercase">
                    SeatSync Box Office
                  </p>
                  <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#f5d08a] uppercase">
                    {admitLabel}
                  </p>
                </div>
              </div>

              <div className="text-right font-mono">
                <p className="text-[10px] tracking-[0.18em] text-[#f6efe0]/75 uppercase">
                  Serial No.
                </p>
                <p className="text-xs font-bold tracking-wider text-white">
                  {booking.ticketCode}
                </p>
              </div>
            </div>

            {/* Inner Printed Ticket Content */}
            <div className="relative px-6 py-5 sm:px-7 sm:py-6">
              {/* Subtle double inner frame lines */}
              <div className="pointer-events-none absolute inset-3 border border-[#1b1713]/12" />

              {/* Vintage Rubber Stamp Watermark */}
              <div className="pointer-events-none absolute right-6 bottom-5 -rotate-12 select-none rounded-xs border-2 border-[#a8261e]/35 px-2.5 py-1 text-center font-mono text-[10px] font-bold tracking-[0.22em] text-[#a8261e]/40 uppercase">
                Admitted · Verified
              </div>

              {/* Screening Header */}
              <div className="relative">
                <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#8a682e] uppercase">
                  Reserved Seating · Presentation
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold leading-tight text-[#1b1713] sm:text-3xl">
                  {booking.eventTitle}
                </h2>
              </div>

              {/* Dotted Rule */}
              <div className="my-4 border-t border-dashed border-[#1b1713]/25" />

              {/* Structured Box Office Details Grid */}
              <div className="relative grid grid-cols-2 gap-x-5 gap-y-3.5 text-xs">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#6b6052] uppercase">
                    Date
                  </p>
                  <p className="mt-0.5 font-semibold text-[#1b1713]">
                    {formattedDate}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#6b6052] uppercase">
                    Showtime
                  </p>
                  <p className="mt-0.5 font-mono font-bold text-[#1b1713]">
                    {formattedTime}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#6b6052] uppercase">
                    Venue / Hall
                  </p>
                  <p className="mt-0.5 font-semibold text-[#1b1713]">
                    {booking.eventVenue}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#6b6052] uppercase">
                    Ticket Holder
                  </p>
                  <p className="mt-0.5 font-semibold text-[#1b1713]">
                    {patronName || "Guest Patron"}
                  </p>
                </div>
              </div>

              {/* Seat Assignment & Price Footer */}
              <div className="relative mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#1b1713]/20 pt-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#6b6052] uppercase">
                    Seat Assignment
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {booking.seats.map((seat) => (
                      <span
                        key={seat}
                        className="inline-flex min-w-[2.4rem] items-center justify-center rounded-xs border border-[#1b1713] bg-[#1b1713] px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-[#f6efe0]"
                      >
                        {seat}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#6b6052] uppercase">
                    Total Paid
                  </p>
                  <p className="font-mono text-2xl font-bold leading-none text-[#1b1713]">
                    ${booking.totalAmount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* PERFORATED TEAR DIVIDER WITH SEMICIRCULAR PUNCH NOTCHES */}
          <div className="relative flex items-center justify-center bg-[#efe5d0] md:w-6 md:flex-col">
            {/* Desktop top/bottom semicircular punch-outs */}
            <span className="hidden h-5 w-5 -translate-y-2.5 rounded-full bg-[#090807] md:absolute md:top-0 md:left-1/2 md:block md:-translate-x-1/2" />
            <span className="hidden h-5 w-5 translate-y-2.5 rounded-full bg-[#090807] md:absolute md:bottom-0 md:left-1/2 md:block md:-translate-x-1/2" />
            {/* Mobile left/right semicircular punch-outs */}
            <span className="absolute left-0 top-1/2 h-5 w-5 -translate-x-2.5 -translate-y-1/2 rounded-full bg-[#090807] md:hidden" />
            <span className="absolute right-0 top-1/2 h-5 w-5 translate-x-2.5 -translate-y-1/2 rounded-full bg-[#090807] md:hidden" />

            {/* Dashed tear line */}
            <div className="h-[1px] w-full border-t-2 border-dashed border-[#1b1713]/30 md:h-full md:w-[1px] md:border-t-0 md:border-l-2" />
          </div>

          {/* RIGHT: Detachable Ticket Stub */}
          <div className="ticket-paper relative flex flex-col justify-between bg-[#efe5d0] px-5 py-5 text-ink md:w-56">
            <div>
              <div className="flex items-center justify-between border-b border-[#1b1713]/20 pb-2">
                <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#a8261e] uppercase">
                  Keep Stub
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#5f5549]">
                  {admitLabel}
                </span>
              </div>

              <p className="mt-3 line-clamp-2 font-serif text-sm font-bold text-[#1b1713]">
                {booking.eventTitle}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#5f5549]">
                {formattedDate} · {formattedTime}
              </p>

              <div className="mt-3">
                <p className="font-mono text-[9px] tracking-[0.18em] text-[#6b6052] uppercase">
                  Seats
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold tracking-wider text-[#1b1713]">
                  {booking.seats.join(", ")}
                </p>
              </div>
            </div>

            {/* Barcode & Serial Footer */}
            <div className="mt-5 flex flex-col items-center border-t border-dashed border-[#1b1713]/25 pt-3.5">
              <TicketBarcode code={booking.ticketCode} />
              <p className="mt-1.5 font-mono text-[11px] font-bold tracking-[0.14em] text-[#1b1713]">
                {booking.ticketCode}
              </p>
              <p className="mt-0.5 font-mono text-[9px] tracking-wider text-[#6b6052] uppercase">
                Issued {bookedDate}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-sm bg-velvet px-4 py-2 text-xs font-semibold tracking-wider text-ivory uppercase transition hover:bg-velvet-hover"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save Ticket</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-sm border border-cinema-border-strong bg-cinema-surface px-3.5 py-2 text-xs font-medium text-ivory transition hover:border-brass hover:text-brass"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-sage-bright" />
                  <span>Code Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          {showAllTicketsLink && (
            <Link
              to="/bookings"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-brass underline-offset-4 hover:underline"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>View All My Tickets</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
