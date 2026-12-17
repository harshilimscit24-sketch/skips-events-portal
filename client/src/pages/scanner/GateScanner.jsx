import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { apiRequest } from '../../api/client';
import { QrCode, Camera, CameraOff, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';

const playBeep = (success) => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = success ? 880 : 220;
    osc.type = success ? 'sine' : 'sawtooth';
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    osc.start();
    osc.stop(ctx.currentTime + (success ? 0.15 : 0.35));
  } catch {
    // AudioContext blocked
  }
  if (navigator.vibrate) {
    navigator.vibrate(success ? 120 : [150, 80, 150]);
  }
};

export default function GateScanner() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [scanning, setScanning] = useState(false);
  const [manualId, setManualId] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const scannerRef = useRef(null);
  const cooldownRef = useRef(false);

  useEffect(() => {
    apiRequest('/api/events')
      .then((data) => {
        const list = data.events || [];
        setEvents(list);
        if (list.length > 0) setSelectedEventId(list[0]._id);
      })
      .catch(console.error);

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const verifyPayload = async ({ qrToken, ticketId }) => {
    if (!selectedEventId || cooldownRef.current) return;
    cooldownRef.current = true;
    try {
      const res = await apiRequest('/api/tickets/scan', {
        method: 'POST',
        body: JSON.stringify({ eventId: selectedEventId, qrToken, ticketId }),
      });
      setScanResult(res);
      playBeep(res.result === 'VALID');
    } catch (err) {
      setScanResult({ result: 'INVALID', message: err.message });
      playBeep(false);
    } finally {
      setTimeout(() => {
        cooldownRef.current = false;
      }, 2200);
    }
  };

  const startCamera = async () => {
    if (scanning) return;
    try {
      const html5Qr = new Html5Qrcode('qr-reader');
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          verifyPayload({ qrToken: decodedText });
        },
        () => {}
      );
      setScanning(true);
    } catch (err) {
      alert('Camera error: ' + err);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current?.isScanning) {
      await scannerRef.current.stop();
    }
    setScanning(false);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualId.trim()) return;
    verifyPayload({ ticketId: manualId.trim() });
    setManualId('');
  };

  const overlayStyle = (result) => {
    if (result === 'VALID') return 'bg-emerald-600 text-white';
    if (result === 'WRONG_EVENT' || result === 'CANCELLED') return 'bg-amber-500 text-white';
    return 'bg-red-600 text-white';
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <div className="flex items-center gap-2 mb-4">
        <QrCode className="w-6 h-6" style={{ color: 'var(--primary)' }} />
        <h1 className="text-xl font-extrabold" style={{ color: 'var(--primary)' }}>
          Gate QR Scanner
        </h1>
      </div>

      {/* Event Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-4 shadow-sm">
        <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase">
          Select Event for Gate Check-In
        </label>
        <select
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-medium bg-white"
        >
          {events.map((ev) => (
            <option key={ev._id} value={ev._id}>
              {ev.title} ({ev.date})
            </option>
          ))}
        </select>
      </div>

      {/* Camera Box */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-4 shadow-sm">
        <div id="qr-reader" className="w-full rounded-xl overflow-hidden bg-slate-900 min-h-[260px]" />
        <div className="mt-3 flex gap-2">
          {!scanning ? (
            <button
              onClick={startCamera}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl text-white font-bold text-sm cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Camera className="w-4 h-4" /> Start Camera Scanner
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 text-white font-bold text-sm cursor-pointer"
            >
              <CameraOff className="w-4 h-4" /> Stop Camera
            </button>
          )}
        </div>
      </div>

      {/* Manual Fallback */}
      <form onSubmit={handleManualSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex gap-2">
        <input
          type="text"
          value={manualId}
          onChange={(e) => setManualId(e.target.value)}
          placeholder="Manual Ticket ID fallback..."
          className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl text-white font-semibold text-sm cursor-pointer"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          Verify
        </button>
      </form>

      {/* Full-screen Result Overlay */}
      {scanResult && (
        <div
          onClick={() => setScanResult(null)}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center cursor-pointer ${overlayStyle(
            scanResult.result
          )}`}
        >
          {scanResult.result === 'VALID' ? (
            <CheckCircle2 className="w-20 h-20 mb-4" />
          ) : scanResult.result === 'WRONG_EVENT' || scanResult.result === 'CANCELLED' ? (
            <AlertTriangle className="w-20 h-20 mb-4" />
          ) : (
            <XCircle className="w-20 h-20 mb-4" />
          )}

          <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-2">
            {scanResult.message}
          </h2>

          {scanResult.attendee && (
            <div className="mt-3 bg-black/20 rounded-2xl p-4 max-w-sm w-full text-sm space-y-1">
              <div className="font-bold text-lg">{scanResult.attendee.name}</div>
              <div>{scanResult.attendee.enrollmentOrCollege}</div>
              {scanResult.ticketType && <div className="font-semibold">Type: {scanResult.ticketType}</div>}
              {scanResult.checkedInAt && scanResult.result === 'ALREADY_USED' && (
                <div className="text-xs opacity-90 pt-1">
                  First scanned: {new Date(scanResult.checkedInAt).toLocaleString()}
                </div>
              )}
            </div>
          )}

          <p className="mt-8 text-xs uppercase tracking-widest opacity-80">
            Tap anywhere to dismiss
          </p>
        </div>
      )}
    </div>
  );
}
