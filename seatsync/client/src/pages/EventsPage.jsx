import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, ArrowRight, Film, Music, Mic } from "lucide-react";
import api from "../api/axios";

const CATEGORY_THEMES = {
  "Movie Premiere": {
    tag: "70MM PREMIERE",
    accentBar: "bg-velvet",
    badge: "border-velvet/60 bg-velvet/20 text-[#f3b5b0]",
    bannerBg:
      "bg-gradient-to-br from-[#3a120f] via-[#1f1310] to-[#171411]",
    icon: Film,
  },
  Concert: {
    tag: "LIVE STAGE",
    accentBar: "bg-brass",
    badge: "border-brass/50 bg-brass/15 text-brass-bright",
    bannerBg:
      "bg-gradient-to-br from-[#352611] via-[#1f1912] to-[#171411]",
    icon: Music,
  },
  "Tech Conference": {
    tag: "MAIN HALL",
    accentBar: "bg-sage",
    badge: "border-sage/50 bg-sage/15 text-[#9fd7b6]",
    bannerBg:
      "bg-gradient-to-br from-[#16281e] via-[#181b17] to-[#171411]",
    icon: Mic,
  },
};

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const { data } = await api.get("/events");
        setEvents(data.events);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load events.");
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center font-mono text-xs tracking-[0.22em] text-ivory-muted uppercase">
        Loading Box Office Schedule...
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Editorial Cinema Marquee Header */}
      <div className="mb-10 border-b border-cinema-border pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.28em] text-brass uppercase">
              Now Showing &amp; Live Engagements
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-ivory sm:text-5xl">
              Box Office Schedule
            </h1>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-xs text-ivory-muted">
              {events.length} {events.length === 1 ? "ENGAGEMENT" : "ENGAGEMENTS"} ON SALE
            </p>
            <p className="mt-0.5 text-xs text-ivory-faint">
              Select a screening to enter the live auditorium map
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xs border border-velvet/60 bg-velvet/15 p-4 text-sm text-[#f6b8b3]">
          {error}
        </div>
      )}

      {/* Cinema Playbill Cards */}
      <div className="grid gap-7 md:grid-cols-3">
        {events.map((event, index) => {
          const theme = CATEGORY_THEMES[event.category] || {
            tag: event.category.toUpperCase(),
            accentBar: "bg-brass",
            badge: "border-cinema-border-strong bg-cinema-elevated text-ivory-muted",
            bannerBg: "bg-gradient-to-br from-[#26211b] to-[#171411]",
            icon: Film,
          };
          const IconComponent = theme.icon;
          const occupancyPct =
            event.totalSeats > 0
              ? Math.round((event.availableCount / event.totalSeats) * 100)
              : 0;
          const billingNumber = String(index + 1).padStart(2, "0");

          const dateObj = new Date(event.date);
          const shortDate = dateObj.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          });
          const shortTime = dateObj.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          });

          return (
            <article
              key={event._id}
              className="group flex flex-col justify-between overflow-hidden rounded-sm border border-cinema-border bg-cinema-surface transition duration-200 hover:border-brass/60 hover:shadow-[0_18px_40px_rgba(0,0,0,0.55)]"
            >
              <div>
                {/* Cinema Poster Top Band */}
                <div
                  className={`relative overflow-hidden border-b border-cinema-border px-5 py-5 ${theme.bannerBg}`}
                >
                  {/* Subtle top film-frame perforations */}
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-xs border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.16em] uppercase ${theme.badge}`}
                    >
                      <IconComponent className="h-3 w-3" />
                      {theme.tag}
                    </span>
                    <span className="font-mono text-xs font-semibold tracking-widest text-ivory-faint">
                      NO. {billingNumber}
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl font-bold leading-snug text-ivory transition group-hover:text-paper">
                    {event.title}
                  </h2>

                  <div className="mt-3 flex items-center justify-between font-mono text-xs">
                    <span className="text-ivory-muted">{shortDate} · {shortTime}</span>
                    <span className="font-semibold text-brass-bright">
                      ${event.minPrice}–${event.maxPrice}
                    </span>
                  </div>
                </div>

                {/* Playbill Details Body */}
                <div className="p-5">
                  <p className="line-clamp-3 text-sm leading-relaxed text-ivory-muted">
                    {event.description}
                  </p>

                  <div className="mt-5 space-y-2 border-t border-cinema-border pt-4 text-xs text-ivory-muted">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-brass" />
                      <span>
                        {dateObj.toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-brass" />
                      <span>{event.venue}</span>
                    </div>
                  </div>

                  {/* Seat Availability Meter */}
                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[11px]">
                      <span className="text-ivory-faint uppercase">
                        House Availability
                      </span>
                      <span className="font-semibold text-ivory">
                        {event.availableCount} / {event.totalSeats} seats
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-xs bg-cinema-bg">
                      <div
                        className={`h-full transition-all ${
                          occupancyPct > 40
                            ? "bg-sage"
                            : occupancyPct > 15
                            ? "bg-brass"
                            : "bg-velvet"
                        }`}
                        style={{ width: `${occupancyPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer CTA */}
              <div className="border-t border-cinema-border bg-cinema-elevated/60 p-4">
                <Link
                  to={`/events/${event._id}`}
                  className="flex items-center justify-between rounded-xs bg-velvet px-4 py-2.5 text-xs font-bold tracking-[0.16em] text-ivory uppercase transition hover:bg-velvet-hover"
                >
                  <span>Select Seats</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
