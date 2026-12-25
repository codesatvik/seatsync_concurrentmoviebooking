import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Ticket,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import SeatGrid from "../components/SeatGrid";
import CountdownTimer from "../components/CountdownTimer";
import TicketModal from "../components/TicketModal";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function EventDetailPage() {
  const { id: eventId } = useParams();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busySeat, setBusySeat] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [connected, setConnected] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [showTicketModal, setShowTicketModal] = useState(false);

  const fetchEvent = useCallback(async () => {
    try {
      const { data } = await api.get(`/events/${eventId}`);
      setEvent(data.event);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load event.",
      });
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join_event", eventId);
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("seat_updated", (payload) => {
      if (payload.eventId !== eventId || !Array.isArray(payload.seats)) return;

      const updatedMap = new Map(payload.seats.map((s) => [s.seatNumber, s]));

      setEvent((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          seats: prev.seats.map((seat) =>
            updatedMap.has(seat.seatNumber)
              ? { ...seat, ...updatedMap.get(seat.seatNumber) }
              : seat
          ),
        };
      });
    });

    return () => {
      socket.emit("leave_event", eventId);
      socket.disconnect();
    };
  }, [eventId]);

  const myLockedSeats = useMemo(() => {
    if (!event || !user) return [];
    return event.seats.filter(
      (s) => s.status === "locked" && String(s.lockedBy) === String(user.id)
    );
  }, [event, user]);

  const earliestExpiry = useMemo(() => {
    const times = myLockedSeats
      .map((s) => (s.lockExpiresAt ? new Date(s.lockExpiresAt).getTime() : null))
      .filter(Boolean);
    return times.length > 0 ? new Date(Math.min(...times)).toISOString() : null;
  }, [myLockedSeats]);

  const totalPrice = useMemo(
    () => myLockedSeats.reduce((sum, s) => sum + s.price, 0),
    [myLockedSeats]
  );

  const handleSeatClick = async (seat, state) => {
    setFeedback(null);
    setConfirmedBooking(null);
    setShowTicketModal(false);
    setBusySeat(seat.seatNumber);

    try {
      if (state === "available") {
        await api.post(`/events/${eventId}/seats/lock`, {
          seatNumber: seat.seatNumber,
        });
      } else if (state === "locked_by_me") {
        await api.post(`/events/${eventId}/seats/release`, {
          seatNumber: seat.seatNumber,
        });
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "Seat could not be updated. Please try again.";
      setFeedback({ type: "error", text: msg });
      if (err.response?.status === 409) {
        fetchEvent();
      }
    } finally {
      setBusySeat(null);
    }
  };

  const handleConfirmBooking = async () => {
    if (myLockedSeats.length === 0) return;
    setFeedback(null);
    setConfirming(true);

    try {
      const { data } = await api.post("/bookings/confirm", {
        eventId,
        seatNumbers: myLockedSeats.map((s) => s.seatNumber),
      });
      setConfirmedBooking(data.booking);
      setFeedback({
        type: "success",
        text: `Booking confirmed! Your ticket ${data.booking.ticketCode} is ready.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err.response?.data?.message ||
          "Could not confirm booking. Locks may have expired.",
      });
      fetchEvent();
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center font-mono text-xs tracking-[0.22em] text-ivory-muted uppercase">
        Opening Auditorium Seat Map...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <p className="text-[#f6b8b3]">Screening not found.</p>
        <Link to="/" className="mt-4 inline-block text-sm text-brass underline">
          Return to Box Office
        </Link>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header Bar */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-cinema-border pb-6">
        <div>
          <Link
            to="/"
            className="mb-3 inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-ivory-muted uppercase transition hover:text-brass"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Box Office
          </Link>
          <h1 className="font-serif text-3xl font-bold text-ivory sm:text-4xl">
            {event.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ivory-muted">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-brass" />
              {new Date(event.date).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brass" />
              {event.venue}
            </span>
          </div>
        </div>

        <div
          className={`flex items-center gap-2 rounded-xs border px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.14em] uppercase ${
            connected
              ? "border-sage/50 bg-sage/10 text-[#9fd7b6]"
              : "border-velvet/60 bg-velvet/15 text-[#f6b8b3]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "animate-pulse bg-sage-bright" : "bg-velvet"
            }`}
          />
          <span>{connected ? "Live Auditorium" : "Reconnecting"}</span>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xs border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-velvet/60 bg-velvet/15 text-[#f6b8b3]"
              : "border-sage/50 bg-sage/12 text-[#b8e6ca]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>

          {confirmedBooking && (
            <button
              type="button"
              onClick={() => setShowTicketModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xs border border-brass bg-brass px-3 py-1 font-mono text-xs font-bold tracking-wider text-ink uppercase transition hover:bg-brass-bright"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>View Ticket</span>
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SeatGrid
            seats={event.seats}
            currentUserId={user?.id}
            busySeat={busySeat}
            onSeatClick={handleSeatClick}
          />
        </div>

        {/* Box Office Order Slip / Checkout Docket */}
        <aside className="flex flex-col justify-between rounded-sm border border-cinema-border bg-cinema-surface p-6">
          <div>
            <div className="border-b border-cinema-border pb-4">
              <p className="font-mono text-[10px] tracking-[0.24em] text-brass uppercase">
                Box Office Slip
              </p>
              <h2 className="mt-1 font-serif text-xl font-bold text-ivory">
                Your Reservation
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ivory-muted">
                Click green seats to hold for 5 minutes. Click gold seats to
                release your hold.
              </p>
            </div>

            {earliestExpiry && (
              <div className="mt-4">
                <CountdownTimer
                  expiresAt={earliestExpiry}
                  onExpire={() => {
                    setFeedback({
                      type: "error",
                      text: "Your seat hold expired. Refreshing auditorium availability...",
                    });
                    fetchEvent();
                  }}
                />
              </div>
            )}

            <div className="mt-5">
              {myLockedSeats.length === 0 ? (
                <div className="rounded-xs border border-dashed border-cinema-border-strong bg-cinema-bg/50 py-9 text-center font-mono text-xs tracking-wider text-ivory-faint uppercase">
                  No seats held yet
                </div>
              ) : (
                <ul className="space-y-2">
                  {myLockedSeats.map((seat) => (
                    <li
                      key={seat.seatNumber}
                      className="flex items-center justify-between rounded-xs border border-cinema-border bg-cinema-bg/75 px-3.5 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-xs bg-brass px-2 py-0.5 font-mono text-xs font-bold text-ink">
                          {seat.seatNumber}
                        </span>
                        <span className="font-mono text-[11px] tracking-wider text-ivory-muted uppercase">
                          {seat.tier}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-ivory">
                        ${seat.price}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-dashed border-cinema-border-strong pt-5">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="font-mono text-xs tracking-[0.16em] text-ivory-muted uppercase">
                Total Due
              </span>
              <span className="font-mono text-2xl font-bold text-ivory">
                ${totalPrice}
              </span>
            </div>

            <button
              type="button"
              disabled={myLockedSeats.length === 0 || confirming}
              onClick={handleConfirmBooking}
              className="w-full rounded-xs bg-velvet px-4 py-3 text-xs font-bold tracking-[0.18em] text-ivory uppercase transition hover:bg-velvet-hover disabled:cursor-not-allowed disabled:bg-cinema-elevated disabled:text-ivory-faint"
            >
              {confirming
                ? "Issuing Ticket..."
                : `Confirm & Issue Ticket (${myLockedSeats.length} ${
                    myLockedSeats.length === 1 ? "seat" : "seats"
                  })`}
            </button>

            {confirmedBooking && (
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowTicketModal(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xs border border-brass bg-brass/15 px-4 py-2.5 font-mono text-xs font-bold tracking-wider text-brass-bright uppercase transition hover:bg-brass hover:text-ink"
                >
                  <Ticket className="h-4 w-4" />
                  <span>View Ticket ({confirmedBooking.ticketCode})</span>
                </button>
                <Link
                  to="/bookings"
                  className="block text-center text-xs text-ivory-muted underline-offset-4 hover:text-ivory hover:underline"
                >
                  Go to My Ticket Wallet
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Physical Cinema Ticket Modal */}
      {showTicketModal && confirmedBooking && (
        <TicketModal
          booking={confirmedBooking}
          patronName={user?.name}
          onClose={() => setShowTicketModal(false)}
          showAllTicketsLink
        />
      )}
    </main>
  );
}
