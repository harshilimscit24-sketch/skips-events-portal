import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { Download, Plus, Trash2, Edit2, Mail, Ban, Users, Calendar, IndianRupee, CheckCircle } from 'lucide-react';

const emptyEvent = {
  title: '',
  description: '',
  posterUrl: '',
  date: '',
  time: '10:00 AM',
  venue: '',
  price: 0,
  capacity: 100,
  maxTicketsPerUser: 3,
  registrationDeadline: '',
  status: 'upcoming',
  category: 'General',
};

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState({ totalEvents: 0, totalRegistrations: 0, totalRevenue: 0, checkInsToday: 0 });
  const [eventStats, setEventStats] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [registrations, setRegistrations] = useState([]);
  const [regSummary, setRegSummary] = useState({ total: 0, checkedIn: 0, pending: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [volunteers, setVolunteers] = useState([]);
  const [volForm, setVolForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [showEventModal, setShowEventModal] = useState(false);

  const loadDashboard = async () => {
    const [dash, evRes] = await Promise.all([
      apiRequest('/api/admin/dashboard'),
      apiRequest('/api/events'),
    ]);
    setStats(dash.stats);
    setEventStats(dash.eventStats || []);
    const evList = evRes.events || [];
    setEvents(evList);
    if (!selectedEventId && evList.length > 0) setSelectedEventId(evList[0]._id);
  };

  const loadRegistrations = async (evId = selectedEventId) => {
    if (!evId) return;
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    const data = await apiRequest(`/api/admin/events/${evId}/registrations?${params}`);
    setRegistrations(data.tickets || []);
    setRegSummary(data.summary || { total: 0, checkedIn: 0, pending: 0 });
  };

  const loadVolunteers = async () => {
    const data = await apiRequest('/api/admin/volunteers');
    setVolunteers(data.volunteers || []);
  };

  useEffect(() => {
    loadDashboard().catch(console.error);
  }, []);

  useEffect(() => {
    if (tab === 'registrations' && selectedEventId) loadRegistrations();
    if (tab === 'volunteers') loadVolunteers();
  }, [tab, selectedEventId, statusFilter]);

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    const payload = {
      ...eventForm,
      price: Number(eventForm.price),
      capacity: Number(eventForm.capacity),
      maxTicketsPerUser: Number(eventForm.maxTicketsPerUser),
      registrationDeadline: new Date(eventForm.registrationDeadline || eventForm.date).toISOString(),
    };
    if (editingId) {
      await apiRequest(`/api/events/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await apiRequest('/api/events', { method: 'POST', body: JSON.stringify(payload) });
    }
    setShowEventModal(false);
    setEditingId(null);
    setEventForm(emptyEvent);
    loadDashboard();
  };

  const handleDeleteEvent = async (id) => {
    if (!confirm('Delete this event?')) return;
    await apiRequest(`/api/events/${id}`, { method: 'DELETE' });
    loadDashboard();
  };

  const handleExportCsv = async () => {
    const res = await apiRequest(`/api/admin/events/${selectedEventId}/export`, { rawResponse: true });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registrations-${selectedEventId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCancelTicket = async (id) => {
    if (!confirm('Cancel this ticket?')) return;
    await apiRequest(`/api/admin/tickets/${id}/cancel`, { method: 'POST' });
    loadRegistrations();
    loadDashboard();
  };

  const handleResendEmail = async (id) => {
    const res = await apiRequest(`/api/admin/tickets/${id}/resend`, { method: 'POST' });
    alert(res.message);
  };

  const handleCreateVolunteer = async (e) => {
    e.preventDefault();
    await apiRequest('/api/admin/volunteers', { method: 'POST', body: JSON.stringify(volForm) });
    setVolForm({ name: '', email: '', phone: '', password: '' });
    loadVolunteers();
  };

  const handleDeleteVolunteer = async (id) => {
    await apiRequest(`/api/admin/volunteers/${id}`, { method: 'DELETE' });
    loadVolunteers();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: 'var(--primary)' }}>
            Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500">SKIPS University Event Management</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['overview', 'events', 'registrations', 'volunteers'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                tab === t ? 'text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
              style={tab === t ? { backgroundColor: 'var(--primary)' } : {}}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Events', value: stats.totalEvents, icon: Calendar },
              { label: 'Registrations', value: stats.totalRegistrations, icon: Users },
              { label: 'Revenue (INR)', value: `₹${stats.totalRevenue}`, icon: IndianRupee },
              { label: 'Check-Ins Today', value: stats.checkInsToday, icon: CheckCircle },
            ].map((card) => (
              <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                  <span>{card.label}</span>
                  <card.icon className="w-4 h-4" />
                </div>
                <div className="text-2xl font-extrabold" style={{ color: 'var(--primary)' }}>
                  {card.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="font-bold text-base mb-4" style={{ color: 'var(--primary)' }}>
              Event Registration &amp; Attendance Breakdown
            </h2>
            <div className="space-y-4">
              {eventStats.map((ev) => {
                const regPct = ev.capacity ? Math.min(100, Math.round((ev.registered / ev.capacity) * 100)) : 0;
                const checkPct = ev.registered ? Math.min(100, Math.round((ev.checkedIn / ev.registered) * 100)) : 0;
                return (
                  <div key={ev._id} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{ev.title}</span>
                      <span className="text-slate-500">
                        {ev.checkedIn} checked-in / {ev.registered} registered (cap {ev.capacity})
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                      <div className="h-full bg-emerald-600" style={{ width: `${Math.round((ev.checkedIn / (ev.capacity || 1)) * 100)}%` }} title="Checked-in" />
                      <div className="h-full" style={{ width: `${Math.max(0, regPct - Math.round((ev.checkedIn / (ev.capacity || 1)) * 100))}%`, backgroundColor: 'var(--primary)' }} title="Registered" />
                    </div>
                    <div className="text-[11px] text-slate-400">Attendance rate: {checkPct}%</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* EVENTS TAB */}
      {tab === 'events' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setEditingId(null);
                setEventForm(emptyEvent);
                setShowEventModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Plus className="w-4 h-4" /> Create Event
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Date &amp; Venue</th>
                  <th className="p-3.5">Price</th>
                  <th className="p-3.5">Seats</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev._id}>
                    <td className="p-3.5 font-semibold" style={{ color: 'var(--primary)' }}>{ev.title}</td>
                    <td className="p-3.5 text-slate-600">{ev.date} &bull; {ev.venue}</td>
                    <td className="p-3.5">{ev.price === 0 ? 'Free' : `₹${ev.price}`}</td>
                    <td className="p-3.5">{ev.registeredCount} / {ev.capacity}</td>
                    <td className="p-3.5 capitalize">{ev.status}</td>
                    <td className="p-3.5 text-right space-x-2">
                      <button
                        onClick={() => {
                          setEditingId(ev._id);
                          setEventForm({
                            ...ev,
                            registrationDeadline: ev.registrationDeadline ? ev.registrationDeadline.slice(0, 10) : ev.date,
                          });
                          setShowEventModal(true);
                        }}
                        className="p-1.5 text-slate-600 hover:text-[var(--primary)] cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => handleDeleteEvent(ev._id)}
                        className="p-1.5 text-red-600 hover:text-red-800 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REGISTRATIONS & LIVE ATTENDANCE TAB */}
      {tab === 'registrations' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-sm">
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white"
            >
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>{ev.title}</option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, ticket ID..."
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm flex-1 min-w-[180px]"
            />
            <button
              onClick={() => loadRegistrations()}
              className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer"
            >
              Search
            </button>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white"
            >
              <option value="all">All Status</option>
              <option value="valid">Not Checked-In (Valid)</option>
              <option value="used">Checked-In (Used)</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>

          {/* Live attendance summary */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-white rounded-xl border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Total</div>
              <div className="text-lg font-extrabold">{regSummary.total}</div>
            </div>
            <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-3">
              <div className="text-xs text-emerald-700">Checked-In</div>
              <div className="text-lg font-extrabold text-emerald-800">{regSummary.checkedIn}</div>
            </div>
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-3">
              <div className="text-xs text-amber-700">Not Yet</div>
              <div className="text-lg font-extrabold text-amber-800">{regSummary.pending}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-3">Participant</th>
                  <th className="p-3">Enrollment / College</th>
                  <th className="p-3">Ticket ID</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((t) => (
                  <tr key={t._id}>
                    <td className="p-3">
                      <div className="font-semibold">{t.userId?.name}</div>
                      <div className="text-slate-500">{t.userId?.email}</div>
                    </td>
                    <td className="p-3">{t.userId?.enrollmentOrCollege}</td>
                    <td className="p-3 font-mono text-[11px]">{t.ticketId.slice(0, 12)}...</td>
                    <td className="p-3 uppercase font-bold">{t.status}</td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => handleResendEmail(t._id)}
                        title="Resend Email"
                        className="p-1.5 text-slate-600 hover:text-[var(--primary)] cursor-pointer"
                      >
                        <Mail className="w-4 h-4 inline" />
                      </button>
                      {t.status !== 'cancelled' && (
                        <button
                          onClick={() => handleCancelTicket(t._id)}
                          title="Cancel Ticket"
                          className="p-1.5 text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <Ban className="w-4 h-4 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VOLUNTEERS TAB */}
      {tab === 'volunteers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <form onSubmit={handleCreateVolunteer} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit">
            <h2 className="font-bold text-sm" style={{ color: 'var(--primary)' }}>Add Gate Volunteer</h2>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={volForm.name}
              onChange={(e) => setVolForm({ ...volForm, name: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={volForm.email}
              onChange={(e) => setVolForm({ ...volForm, email: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={volForm.phone}
              onChange={(e) => setVolForm({ ...volForm, phone: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={volForm.password}
              onChange={(e) => setVolForm({ ...volForm, password: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-white font-bold text-xs cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              Create Volunteer
            </button>
          </form>

          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="font-bold text-sm mb-3" style={{ color: 'var(--primary)' }}>Active Volunteers</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {volunteers.map((v) => (
                <div key={v._id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-bold">{v.name}</div>
                    <div className="text-slate-500">{v.email}</div>
                  </div>
                  <button
                    onClick={() => handleDeleteVolunteer(v._id)}
                    className="text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* EVENT MODAL */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEvent}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="font-bold text-lg" style={{ color: 'var(--primary)' }}>
              {editingId ? 'Edit Event' : 'Create Event'}
            </h2>
            <input
              type="text"
              required
              placeholder="Event Title"
              value={eventForm.title}
              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Description"
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="url"
              placeholder="Poster Image URL"
              value={eventForm.posterUrl}
              onChange={(e) => setEventForm({ ...eventForm, posterUrl: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={eventForm.date}
                onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Time (e.g. 10:00 AM)"
                value={eventForm.time}
                onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Venue"
              value={eventForm.venue}
              onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-500">Price (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={eventForm.price}
                  onChange={(e) => setEventForm({ ...eventForm, price: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Capacity</label>
                <input
                  type="number"
                  min={1}
                  value={eventForm.capacity}
                  onChange={(e) => setEventForm({ ...eventForm, capacity: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Deadline</label>
                <input
                  type="date"
                  required
                  value={eventForm.registrationDeadline}
                  onChange={(e) => setEventForm({ ...eventForm, registrationDeadline: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                Save Event
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
