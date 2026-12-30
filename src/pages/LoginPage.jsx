import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Mail, Lock, Loader2, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getApiError } from '../lib/api';

const DEMO_ACCOUNTS = [
  {
    label: 'Student',
    email: 'student@campusconnect.edu',
    pass: 'Student@123',
    badge: 'bg-sky-100 text-sky-800 border border-sky-200',
  },
  {
    label: 'Dept. Coordinator (CSE)',
    email: 'cse.coordinator@campusconnect.edu',
    pass: 'Coord@123',
    badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  },
  {
    label: 'Admin',
    email: 'admin@campusconnect.edu',
    pass: 'Admin@123',
    badge: 'bg-[#102B3F] text-[#7DD3FC] border border-[#163A50]',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.full_name.split(' ')[0]}!`);
      const from = location.state?.from?.pathname;
      if (from) return navigate(from, { replace: true });
      if (user.role === 'admin') return navigate('/admin', { replace: true });
      if (user.role === 'coordinator') return navigate('/coordinator', { replace: true });
      navigate('/my-registrations', { replace: true });
    } catch (err) {
      toast.error(getApiError(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] px-4 py-12 sm:px-6 lg:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-sky-300/25 bg-[#E8F3F8] shadow-2xl shadow-slate-950/45 md:grid-cols-12">
        {/* Campus Photo Brand Side */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#163A50] p-10 text-white md:col-span-5 md:flex">
          <img
            src="/images/campus-hero.jpg"
            alt="CampusConnect University Campus"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(155deg, rgba(4, 11, 26, 0.88) 0%, rgba(7, 26, 54, 0.78) 55%, rgba(168, 85, 247, 0.35) 88%, rgba(236, 72, 153, 0.22) 100%)',
            }}
          />

          <Link to="/" className="relative z-10 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-[#061826]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight">
              Campus<span className="text-[#38BDF8]">Connect</span>
            </span>
          </Link>

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#102B3F]/65 px-3 py-1 text-[11px] font-semibold text-[#BAE6FD] backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-[#38BDF8]" /> Secure Academic SSO
            </div>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight">
              Welcome back to your campus events hub.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-sky-100/90">
              One sign-in for students, department coordinators, and administrators to manage events,
              QR passes, attendance, and certificates.
            </p>
          </div>

          <p className="relative z-10 text-xs text-sky-200/75">
            Apex Institute of Technology · Technical Events Portal
          </p>
        </div>

        {/* Icy Blue Form Side */}
        <div className="p-7 text-[#0B2233] sm:p-10 md:col-span-7">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0284C7]">Account Access</p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0B2233] sm:text-3xl">
            Sign in to CampusConnect
          </h1>
          <p className="mt-1.5 text-sm text-[#3B5F75]">
            New student?{' '}
            <Link to="/register" className="font-bold text-[#0284C7] hover:underline">
              Create your student account
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="label-text">College Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#45677B]" />
                <input
                  type="email"
                  required
                  className="input-field pl-10"
                  placeholder="you@campusconnect.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label-text">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#45677B]" />
                <input
                  type="password"
                  required
                  className="input-field pl-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Sign In
            </button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-7 rounded-2xl border border-[#BFE0EE] bg-[#D7EAF3] p-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#264A60]">
              <Sparkles className="h-3.5 w-3.5 text-[#0284C7]" /> Quick Fill Demo Accounts
            </p>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#B8D9E8] bg-[#F2F9FC] px-3.5 py-2.5 text-left text-xs transition hover:border-[#0EA5E9] hover:bg-white"
                >
                  <div>
                    <span className={`inline-block rounded-md px-2 py-0.5 font-bold ${acc.badge}`}>
                      {acc.label}
                    </span>
                    <p className="mt-1 font-mono text-[11px] text-[#3B5F75]">{acc.email}</p>
                  </div>
                  <span className="font-bold text-[#0284C7]">Fill →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
