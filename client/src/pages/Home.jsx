import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/events?status=upcoming')
      .then((data) => setEvents(data.events || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section
        className="text-white py-12 px-4"
        style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #0f1838 100%)' }}
      >
        <div className="max-w-6xl mx-auto">
          <span
            className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3"
            style={{ backgroundColor: 'var(--gold)', color: '#1A1A1A' }}
          >
            SKIPS University, Ahmedabad
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Upcoming Campus Events
          </h1>
          <p className="mt-2 text-slate-200 max-w-2xl text-sm sm:text-base">
            Register for workshops, cultural nights, and tech summits. Instant QR tickets delivered to your account and email.
          </p>
        </div>
      </section>

      {/* Events Grid */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-80 animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
            No upcoming events at the moment. Check back soon!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev) => {
              const seatsLeft = Math.max(0, ev.capacity - ev.registeredCount);
              return (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}`}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                >
                  <div className="h-44 bg-slate-200 relative overflow-hidden">
                    {ev.posterUrl ? (
                      <img src={ev.posterUrl} alt={ev.title} className="w-full h-full object-cover" />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-white font-bold text-lg"
                        style={{ backgroundColor: 'var(--primary)' }}
                      >
                        {ev.title.slice(0, 24)}
                      </div>
                    )}
                    <span
                      className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold text-white shadow"
                      style={{ backgroundColor: ev.price === 0 ? '#15803d' : 'var(--accent)' }}
                    >
                      {ev.price === 0 ? 'FREE' : `₹${ev.price}`}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--accent)' }}>
                      {ev.category || 'Event'}
                    </div>
                    <h2 className="font-bold text-lg leading-snug mb-3" style={{ color: 'var(--primary)' }}>
                      {ev.title}
                    </h2>

                    <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" /> {ev.date}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400" /> {ev.time}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" /> {ev.venue}
                      </div>
                    </div>

                    <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className={seatsLeft > 0 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                        {seatsLeft > 0 ? `${seatsLeft} seats left` : 'Sold Out'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--primary)' }}>
                        <Ticket className="w-3.5 h-3.5" /> Book Now
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
