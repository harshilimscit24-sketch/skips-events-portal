import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Calendar, Clock, MapPin, Users, CheckCircle2 } from 'lucide-react';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [bookedTickets, setBookedTickets] = useState(null);

  useEffect(() => {
    apiRequest(`/api/events/${id}`)
      .then((data) => setEvent(data.event))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleBook = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setError('');
    setBooking(true);

    try {
      if (event.price === 0) {
        const data = await apiRequest('/api/tickets/book-free', {
          method: 'POST',
          body: JSON.stringify({ eventId: event._id, quantity }),
        });
        setBookedTickets(data.tickets);
      } else {
        const order = await apiRequest('/api/payments/create-order', {
          method: 'POST',
          body: JSON.stringify({ eventId: event._id, quantity }),
        });

        const options = {
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'SKIPS University, Ahmedabad',
          description: `${event.title} (${quantity}x)`,
          order_id: order.orderId,
          prefill: {
            name: user.name,
            email: user.email,
            contact: user.phone,
          },
          theme: { color: '#1B2A5C' },
          handler: async (response) => {
            try {
              const verified = await apiRequest('/api/payments/verify', {
                method: 'POST',
                body: JSON.stringify(response),
              });
              setBookedTickets(verified.tickets);
            } catch (err) {
              setError(err.message);
            }
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBooking(false);
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto p-6 text-slate-500">Loading event...</div>;
  if (!event) return <div className="max-w-4xl mx-auto p-6 text-red-600">{error || 'Event not found'}</div>;

  const seatsLeft = Math.max(0, event.capacity - event.registeredCount);
  const maxQty = Math.min(event.maxTicketsPerUser || 5, seatsLeft || 1);

  if (bookedTickets) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl border border-emerald-200 p-6 text-center shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
          <h1 className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>
            Booking Confirmed!
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your {bookedTickets.length} ticket(s) for <strong>{event.title}</strong> are ready.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {bookedTickets.map((t, i) => (
              <div key={t.ticketId} className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                <div className="text-xs font-bold text-slate-500 mb-2">TICKET #{i + 1}</div>
                <img src={t.qrDataUrl} alt="Ticket QR" className="w-40 h-40 mx-auto rounded-lg bg-white p-1" />
                <div className="mt-2 font-mono text-[11px] text-slate-500 break-all">{t.ticketId}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => navigate('/my-tickets')}
              className="px-5 py-2.5 rounded-xl text-white font-semibold text-sm cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              View in My Tickets
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        {event.posterUrl && (
          <img src={event.posterUrl} alt={event.title} className="w-full h-56 sm:h-72 object-cover" />
        )}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100" style={{ color: 'var(--primary)' }}>
              {event.category}
            </span>
            <span
              className="text-sm font-bold px-3 py-1 rounded-full text-white"
              style={{ backgroundColor: event.price === 0 ? '#15803d' : 'var(--accent)' }}
            >
              {event.price === 0 ? 'FREE ENTRY' : `₹${event.price} / ticket`}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--primary)' }}>
            {event.title}
          </h1>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5 p-4 rounded-xl bg-slate-50 text-xs sm:text-sm text-slate-700">
            <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-slate-400" /> {event.date}</div>
            <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-slate-400" /> {event.time}</div>
            <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /> {event.venue}</div>
            <div className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-400" /> {seatsLeft} seats left</div>
          </div>

          <p className="text-slate-700 leading-relaxed whitespace-pre-line text-sm sm:text-base">
            {event.description}
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-sm font-semibold text-slate-700">Quantity:</label>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                disabled={seatsLeft === 0}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              {event.price > 0 && (
                <span className="text-sm font-bold text-slate-800">
                  Total: ₹{event.price * quantity}
                </span>
              )}
            </div>

            <button
              onClick={handleBook}
              disabled={booking || seatsLeft === 0 || event.status !== 'upcoming'}
              className="px-6 py-3 rounded-xl text-white font-bold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {seatsLeft === 0
                ? 'Sold Out'
                : booking
                ? 'Processing...'
                : event.price === 0
                ? 'Book Free Ticket'
                : `Pay ₹${event.price * quantity} & Book`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
