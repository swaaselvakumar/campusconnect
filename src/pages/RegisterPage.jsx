import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2, CheckCircle2, ArrowRight, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    department_id: '',
    roll_number: '',
    year_of_study: '3',
    phone: '',
  });

  useEffect(() => {
    api
      .get('/departments')
      .then((res) => {
        const list = res.data.departments || [];
        setDepartments(list);
        if (list.length > 0) setForm((f) => ({ ...f, department_id: String(list[0].id) }));
      })
      .catch(() => {});
  }, []);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register({
        ...form,
        department_id: Number(form.department_id),
        year_of_study: Number(form.year_of_study),
      });
      toast.success('Account created! Welcome to CampusConnect.');
      navigate('/events', { replace: true });
    } catch (err) {
      toast.error(getApiError(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] px-4 py-12 sm:px-6 lg:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-sky-300/25 bg-[#E8F3F8] shadow-2xl shadow-slate-950/45 md:grid-cols-12">
        {/* Campus Photo Side */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#163A50] p-9 text-white md:col-span-5 md:flex">
          <img
            src="/images/campus-hero.jpg"
            alt="CampusConnect Modern Campus"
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
              <UserPlus className="h-3.5 w-3.5 text-[#38BDF8]" /> Free Student Account
            </div>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight">
              Your passport to every campus tech event.
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-sky-100">
              {[
                'One-click registration for any department event',
                'Instant cryptographically signed QR entry passes',
                'Automated attendance & verifiable PDF certificates',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 text-xs text-sky-200/75">
            Apex Institute of Technology · Open to all enrolled students
          </p>
        </div>

        {/* Icy Blue Form Side */}
        <div className="p-7 text-[#0B2233] sm:p-10 md:col-span-7">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0284C7]">
            Student Onboarding
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0B2233] sm:text-3xl">
            Student Registration
          </h1>
          <p className="mt-1.5 text-sm text-[#3B5F75]">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#0284C7] hover:underline">
              Sign in here
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Full Name *</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Aarav Patel"
                value={form.full_name}
                onChange={(e) => setField('full_name', e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">College Email *</label>
              <input
                type="email"
                required
                className="input-field"
                placeholder="aarav.patel@campusconnect.edu"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Roll Number *</label>
              <input
                type="text"
                required
                className="input-field font-mono uppercase"
                placeholder="23CS042"
                value={form.roll_number}
                onChange={(e) => setField('roll_number', e.target.value.toUpperCase())}
              />
            </div>

            <div>
              <label className="label-text">Year of Study *</label>
              <select
                className="input-field"
                value={form.year_of_study}
                onChange={(e) => setField('year_of_study', e.target.value)}
              >
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
                <option value="5">5th Year / PG</option>
              </select>
            </div>

            <div>
              <label className="label-text">Department *</label>
              <select
                required
                className="input-field"
                value={form.department_id}
                onChange={(e) => setField('department_id', e.target.value)}
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Phone Number</label>
              <input
                type="tel"
                className="input-field"
                placeholder="9876543210"
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                className="input-field"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                Create Student Account
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
