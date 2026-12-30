import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, QrCode, Award } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="no-print relative z-10 mt-auto border-t border-cyan-400/20 bg-[#050E24]/70 text-slate-300 backdrop-blur-2xl">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.5) 22%, rgba(34,211,238,0.85) 50%, rgba(236,72,153,0.45) 78%, transparent 100%)',
        }}
      />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-[#061826] shadow-md shadow-sky-500/20">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-white">
                Campus<span className="text-[#38BDF8]">Connect</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300/85">
              A unified college technical event platform where departments publish hackathons,
              workshops, and coding contests — complete with QR code attendance and verifiable PDF
              certificates.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5 text-xs font-semibold text-sky-100">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-[#163A50] px-3 py-1">
                <QrCode className="h-3.5 w-3.5 text-[#38BDF8]" /> Instant QR Check-In
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-[#163A50] px-3 py-1">
                <Award className="h-3.5 w-3.5 text-emerald-300" /> Verified PDF Certificates
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-[#163A50] px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#38BDF8]" /> Multi-Department RBAC
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300/85">
              <li>
                <Link to="/events" className="transition hover:text-[#38BDF8]">
                  Browse Events
                </Link>
              </li>
              <li>
                <Link to="/my-registrations" className="transition hover:text-[#38BDF8]">
                  My Registrations
                </Link>
              </li>
              <li>
                <Link to="/verify" className="transition hover:text-[#38BDF8]">
                  Verify Certificate
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Portals</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300/85">
              <li>
                <Link to="/register" className="transition hover:text-[#38BDF8]">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link to="/coordinator" className="transition hover:text-[#38BDF8]">
                  Coordinator Dashboard
                </Link>
              </li>
              <li>
                <Link to="/admin" className="transition hover:text-[#38BDF8]">
                  Admin Control Panel
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-sky-300/15 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} CampusConnect · Apex Institute of Technology.</p>
          <p>Built with React.js, Node.js, Express.js &amp; MySQL.</p>
        </div>
      </div>
    </footer>
  );
}
