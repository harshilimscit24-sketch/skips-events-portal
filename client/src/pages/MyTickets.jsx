import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { jsPDF } from 'jspdf';
import { Download, FileText, Calendar, MapPin } from 'lucide-react';

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/tickets/my')
      .then((data) => setTickets(data.tickets || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const downloadPng = (ticket) => {
    const a = document.createElement('a');
    a.href = ticket.qrDataUrl;
    a.download = `SKIPS-Ticket-${ticket.ticketId.slice(0, 8)}.png`;
    a.click();
  };

  const downloadPdf = (ticket) => {
    const doc = new jsPDF({ unit: 'mm', format: 'a5' });
    doc.setFillColor(27, 42, 92);
    doc.rect(0, 0, 148, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text('SKIPS Events Portal', 14, 14);
    doc.setFontSize(9);
    doc.setTextColor(212, 160, 23);
    doc.text('SKIPS University, Ahmedabad', 14, 21);

    doc.setTextColor(26, 26, 26);
    doc.setFontSize(14);
    doc.text(ticket.eventId?.title || 'Event Ticket', 14, 42, { maxWidth: 120 });
    doc.setFontSize(10);
    doc.text(`Date: ${ticket.eventId?.date || ''}  |  Time: ${ticket.eventId?.time || ''}`, 14, 56);
    doc.text(`Venue: ${ticket.eventId?.venue || ''}`, 14, 63);
    doc.text(`Type: ${ticket.ticketType}  |  Status: ${ticket.status.toUpperCase()}`, 14, 70);

    doc.addImage(ticket.qrDataUrl, 'PNG', 39, 80, 70, 70);
    doc.setFontSize(8);
    doc.text(`Ticket ID: ${ticket.ticketId}`, 14, 160);

    doc.save(`SKIPS-Ticket-${ticket.ticketId.slice(0, 8)}.pdf`);
  };

  const statusBadge = (status) => {
    if (status === 'valid') return 'bg-emerald-100 text-emerald-800';
    if (status === 'used') return 'bg-slate-200 text-slate-700';
    return 'bg-red-100 text-red-700';
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-extrabold mb-1" style={{ color: 'var(--primary)' }}>
        My Tickets
      </h1>
      <p className="text-sm text-slate-500 mb-6">
        Show your QR code at the event gate for entry.
      </p>

      {loading ? (
        <div className="text-slate-500 text-sm">Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
          You haven&apos;t booked any tickets yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tickets.map((t) => (
            <div key={t._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex-shrink-0 text-center">
                <img src={t.qrDataUrl} alt="QR" className="w-36 h-36 rounded-xl border border-slate-200 p-1 bg-white" />
                <div className="mt-1.5 font-mono text-[10px] text-slate-400">{t.ticketId.slice(0, 13)}...</div>
              </div>

              <div className="flex-1 w-full">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${statusBadge(t.status)}`}>
                    {t.status}
                  </span>
                  <span className="text-xs font-medium text-slate-500">{t.ticketType}</span>
                </div>

                <h2 className="font-bold text-base leading-snug mb-2" style={{ color: 'var(--primary)' }}>
                  {t.eventId?.title || 'Event'}
                </h2>

                <div className="text-xs text-slate-600 space-y-1 mb-4">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {t.eventId?.date} &bull; {t.eventId?.time}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {t.eventId?.venue}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => downloadPng(t)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> PNG
                  </button>
                  <button
                    onClick={() => downloadPdf(t)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--primary)' }}
                  >
                    <FileText className="w-3.5 h-3.5" /> PDF
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
