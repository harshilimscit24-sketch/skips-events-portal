import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { Ticket, LogOut, ShieldCheck, QrCode, Menu, X } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-5 text-sm font-medium">
          <Link to="/" className="text-slate-700 hover:text-[var(--primary)]">Events</Link>
          {user && (
            <Link to="/my-tickets" className="flex items-center gap-1.5 text-slate-700 hover:text-[var(--primary)]">
              <Ticket className="w-4 h-4" /> My Tickets
            </Link>
          )}
          {(user?.role === 'admin' || user?.role === 'volunteer') && (
            <Link to="/scanner" className="flex items-center gap-1.5 text-[var(--accent)] font-semibold">
              <QrCode className="w-4 h-4" /> Gate Scanner
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" className="flex items-center gap-1.5 text-[var(--primary)] font-semibold">
              <ShieldCheck className="w-4 h-4" /> Admin
            </Link>
          )}
          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <span className="text-xs text-slate-500">Hi, {user.name.split(' ')[0]}</span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="px-3 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100">
                Log in
              </Link>
              <Link
                to="/signup"
                className="px-4 py-1.5 rounded-lg text-white font-semibold"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                Sign up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden p-2 text-slate-700" onClick={() => setOpen(!open)}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 py-3 space-y-2 text-sm font-medium">
          <Link to="/" onClick={() => setOpen(false)} className="block py-2 text-slate-700">Events</Link>
          {user && (
            <Link to="/my-tickets" onClick={() => setOpen(false)} className="block py-2 text-slate-700">
              My Tickets
            </Link>
          )}
          {(user?.role === 'admin' || user?.role === 'volunteer') && (
            <Link to="/scanner" onClick={() => setOpen(false)} className="block py-2 text-[var(--accent)] font-semibold">
              Gate Scanner
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" onClick={() => setOpen(false)} className="block py-2 text-[var(--primary)] font-semibold">
              Admin Portal
            </Link>
          )}
          {user ? (
            <button onClick={handleLogout} className="w-full text-left py-2 text-red-600">
              Logout ({user.name})
            </button>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link to="/login" onClick={() => setOpen(false)} className="flex-1 text-center py-2 rounded-lg border border-slate-300">
                Log in
              </Link>
              <Link
                to="/signup"
                onClick={() => setOpen(false)}
                className="flex-1 text-center py-2 rounded-lg text-white"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
