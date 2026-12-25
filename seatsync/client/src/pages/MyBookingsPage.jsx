import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, Calendar, MapPin, Film } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import TicketModal from "../components/TicketModal";

export default function MyBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const { data } = await api.get("/bookings/me");
        setBookings(data.bookings);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load bookings.");
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center font-mono text-xs tracking-[0.22em] text-ivory-muted uppercase">
        Loading Your Ticket Wallet...
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-cinema-border pb-6">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.26em] text-brass uppercase">
            Patron Wallet
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-bold text-ivory sm:text-4xl">
            My Tickets
          </h1>
          <p className="mt-1 text-xs text-ivory-muted">
            Click any stub or select View Ticket to inspect or print your
            admission pass.
          </p>
        </div>

        <Link
          to="/"
          className="rounded-xs border border-cinema-border-strong bg-cinema-surface px-4 py-2 font-mono text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:border-brass hover:text-brass"
        >
          Browse Schedule
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-xs border border-velvet/60 bg-velvet/15 p-4 text-sm text-[#f6b8b3]">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-sm border border-dashed border-cinema-border-strong bg-cinema-surface/60 py-16 text-center">
          <Film className="mx-auto mb-3 h-10 w-10 text-ivory-faint" />
          <p className="font-serif text-xl font-semibold text-ivory">
            No tickets issued yet
          </p>
          <p className="mt-1.5 text-sm text-ivory-muted">
            Reserve seats from any upcoming engagement to collect your cinema
            stubs here.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xs bg-velvet px-5 py-2.5 text-xs font-bold tracking-[0.16em] text-ivory uppercase transition hover:bg-velvet-hover"
          >
            Explore Now Showing
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((b) => {
            const seatCount = b.seats?.length || 1;
            const admitLabel =
              seatCount === 1 ? "ADMIT ONE" : `ADMIT ${seatCount}`;

            return (
              <div
                key={b._id}
                onClick={() => setSelectedTicket(b)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedTicket(b);
                  }
                }}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-sm border border-cinema-border-strong bg-cinema-surface transition duration-200 hover:border-brass/70 hover:shadow-[0_14px_36px_rgba(0,0,0,0.5)] sm:flex-row"
              >
                {/* Left crimson vertical admission band */}
                <div className="flex items-center justify-between bg-velvet px-4 py-2 text-paper sm:w-11 sm:flex-col sm:justify-center sm:px-0 sm:py-4">
                  <span className="font-mono text-[10px] font-bold tracking-[0.26em] uppercase sm:-rotate-90 sm:whitespace-nowrap">
                    {admitLabel}
                  </span>
                  <span className="font-mono text-[10px] text-paper/80 sm:hidden">
                    {b.ticketCode}
                  </span>
                </div>

                {/* Main stub details */}
                <div className="flex-1 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-xs border border-sage/50 bg-sage/12 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#9fd7b6] uppercase">
                      Confirmed
                    </span>
                    <span className="font-mono text-xs font-semibold tracking-wider text-brass-bright">
                      {b.ticketCode}
                    </span>
                  </div>

                  <h2 className="mt-2 font-serif text-xl font-bold text-ivory transition group-hover:text-paper sm:text-2xl">
                    {b.eventTitle}
                  </h2>

                  <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-ivory-muted">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-brass" />
                      {new Date(b.eventDate).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-brass" />
                      {b.eventVenue}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 font-mono text-[10px] tracking-[0.16em] text-ivory-faint uppercase">
                      Seats:
                    </span>
                    {b.seats.map((seatNum) => (
                      <span
                        key={seatNum}
                        className="rounded-xs border border-brass/50 bg-brass/15 px-2 py-0.5 font-mono text-xs font-bold text-brass-bright"
                      >
                        {seatNum}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Perforated Divider with Punch Cutouts */}
                <div className="relative flex items-center justify-center sm:w-5 sm:flex-col">
                  <span className="hidden h-4 w-4 -translate-y-2 rounded-full border border-cinema-border-strong bg-cinema-bg sm:absolute sm:top-0 sm:left-1/2 sm:block sm:-translate-x-1/2" />
                  <span className="hidden h-4 w-4 translate-y-2 rounded-full border border-cinema-border-strong bg-cinema-bg sm:absolute sm:bottom-0 sm:left-1/2 sm:block sm:-translate-x-1/2" />
                  <div className="h-[1px] w-full border-t border-dashed border-cinema-border-strong sm:h-full sm:w-[1px] sm:border-t-0 sm:border-l" />
                </div>

                {/* Right Detachable Stub Summary & View Ticket CTA */}
                <div className="flex items-center justify-between gap-4 bg-cinema-elevated/70 px-5 py-4 sm:w-48 sm:flex-col sm:items-end sm:justify-between sm:py-6">
                  <div className="sm:text-right">
                    <p className="font-mono text-[10px] tracking-[0.18em] text-ivory-faint uppercase">
                      Total Paid
                    </p>
                    <p className="font-mono text-2xl font-bold text-ivory">
                      ${b.totalAmount}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-ivory-faint">
                      Issued {new Date(b.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTicket(b);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xs border border-brass bg-paper px-3.5 py-2 font-mono text-[11px] font-bold tracking-wider text-ink uppercase transition hover:bg-brass-bright"
                  >
                    <Ticket className="h-3.5 w-3.5 text-velvet" />
                    <span>View Ticket</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Physical Cinema Ticket Modal */}
      {selectedTicket && (
        <TicketModal
          booking={selectedTicket}
          patronName={user?.name}
          onClose={() => setSelectedTicket(null)}
        />
      )}
    </main>
  );
}
