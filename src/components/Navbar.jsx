import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  GraduationCap,
  Calendar,
  Ticket,
  ShieldCheck,
  LayoutDashboard,
  QrCode,
  LogOut,
  User,
  ChevronDown,
  BadgeCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../lib/utils';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
      isActive
        ? 'bg-[#22D3EE]/[0.18] text-[#22D3EE] ring-1 ring-[#22D3EE]/40 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
        : 'text-slate-200 hover:bg-white/10 hover:text-white'
    }`;

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'coordinator'
      ? '/coordinator'
      : '/my-registrations';

  return (
    <header className="no-print sticky top-0 z-40 border-b border-cyan-400/20 bg-[#050E24]/60 shadow-[0_6px_30px_rgba(34,211,238,0.08)] backdrop-blur-2xl">
      {/* Glowing bottom accent hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-80"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.55) 20%, rgba(34,211,238,0.85) 50%, rgba(236,72,153,0.45) 80%, transparent 100%)',
        }}
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-[#061826] shadow-md shadow-sky-500/25">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-white">
              Campus<span className="text-[#38BDF8]">Connect</span>
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-widest text-sky-200/60 sm:block">
              Technical Events Hub
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/events" className={navLinkClass}>
            <Calendar className="h-4 w-4" />
            Events
          </NavLink>
          <NavLink to="/verify" className={navLinkClass}>
            <BadgeCheck className="h-4 w-4" />
            Verify Cert
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/my-registrations" className={navLinkClass}>
              <Ticket className="h-4 w-4" />
              My Registrations
            </NavLink>
          )}
          {user?.role === 'coordinator' && (
            <NavLink to="/coordinator" className={navLinkClass}>
              <QrCode className="h-4 w-4" />
              Coordinator
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" />
              Admin Panel
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="btn-secondary !py-2">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary !py-2">
                Student Register
              </Link>
            </>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-xl border border-sky-300/25 bg-[#163A50] py-1.5 pl-1.5 pr-3 text-left transition hover:border-[#38BDF8]/60 hover:bg-[#1D4B66]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-xs font-extrabold text-[#061826]">
                  {getInitials(user.full_name)}
                </div>
                <div className="hidden max-w-[140px] lg:block">
                  <p className="truncate text-xs font-bold text-white">{user.full_name}</p>
                  <p className="truncate text-[11px] font-medium capitalize text-sky-200/80">
                    {user.role}
                    {user.department_code ? ` · ${user.department_code}` : ''}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-sky-200/70" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-[#BFE0EE] bg-[#E8F3F8] p-1.5 text-[#0B2233] shadow-2xl">
                    <div className="border-b border-[#C5DFE9] px-3 py-2">
                      <p className="truncate text-sm font-bold text-[#0B2233]">{user.full_name}</p>
                      <p className="truncate text-xs text-[#45677B]">{user.email}</p>
                    </div>
                    <Link
                      to={dashboardPath}
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#163A50] hover:bg-[#D4E9F2]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#0284C7]" />
                      My Dashboard
                    </Link>
                    <Link
                      to="/my-registrations"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#163A50] hover:bg-[#D4E9F2]"
                    >
                      <Ticket className="h-4 w-4 text-[#0284C7]" />
                      My Registrations
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#163A50] hover:bg-[#D4E9F2]"
                    >
                      <User className="h-4 w-4 text-[#0284C7]" />
                      Profile Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-[#C5DFE9] px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100/80"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/25 bg-[#163A50] text-white hover:bg-[#1D4B66] md:hidden"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-cyan-400/20 bg-[#050E24]/90 px-4 pb-5 pt-3 shadow-2xl backdrop-blur-2xl md:hidden">
          <nav className="flex flex-col gap-1">
            <NavLink to="/events" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Calendar className="h-4 w-4" /> Events
            </NavLink>
            <NavLink to="/verify" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <BadgeCheck className="h-4 w-4" /> Verify Certificate
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink
                  to="/my-registrations"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <Ticket className="h-4 w-4" /> My Registrations
                </NavLink>
                {user?.role === 'coordinator' && (
                  <NavLink
                    to="/coordinator"
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    <QrCode className="h-4 w-4" /> Coordinator Dashboard
                  </NavLink>
                )}
                {user?.role === 'admin' && (
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    <ShieldCheck className="h-4 w-4" /> Admin Dashboard
                  </NavLink>
                )}
                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <User className="h-4 w-4" /> Profile
                </NavLink>
              </>
            )}
          </nav>

          <div className="mt-4 border-t border-sky-300/15 pt-4">
            {!isAuthenticated ? (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-xs font-extrabold text-[#061826]">
                    {getInitials(user.full_name)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{user.full_name}</p>
                    <p className="text-xs capitalize text-sky-200/80">{user.role}</p>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn-danger !py-2">
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
