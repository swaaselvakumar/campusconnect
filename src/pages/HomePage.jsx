import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Calendar,
  QrCode,
  Award,
  Building2,
  CheckCircle2,
  Users,
  Ticket,
  GraduationCap,
} from 'lucide-react';
import { api } from '../lib/api';
import EventCard from '../components/EventCard';

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [metaRes, eventsRes, deptRes] = await Promise.all([
          api.get('/events/meta/stats'),
          api.get('/events?status=upcoming&sort=date_asc'),
          api.get('/departments'),
        ]);
        if (!active) return;
        setStats(metaRes.data.stats);
        setFeaturedEvents((eventsRes.data.events || []).slice(0, 6));
        setDepartments(deptRes.data.departments || []);
      } catch {
        // Show graceful UI even if backend/database is initializing
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : '/events');
  };

  return (
    <div>
      {/* Full-Bleed Academic + Futuristic AI Hero Section */}
      <section className="relative overflow-hidden border-b border-cyan-400/20">
        <img
          src="/images/campus-hero.jpg"
          alt="Modern university campus with greenery and academic building"
          className="animate-hero-drift pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />

        {/* Deep Navy to Futuristic Electric Blue & Subtle Purple/Pink Edge Overlay */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(120deg, rgba(4, 11, 26, 0.88) 0%, rgba(7, 22, 48, 0.68) 52%, rgba(168, 85, 247, 0.22) 86%, rgba(236, 72, 153, 0.16) 100%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#040B1A]/90 to-transparent" />

        {/* Hero Content */}
        <div className="relative z-10 mx-auto flex min-h-[560px] max-w-7xl flex-col justify-center px-4 pb-28 pt-16 sm:min-h-[610px] sm:px-6 sm:pb-32 sm:pt-20 lg:min-h-[660px] lg:px-8">
          <div className="max-w-3xl">
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/35 bg-[#163A50]/70 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#BAE6FD] backdrop-blur-md">
              <GraduationCap className="h-3.5 w-3.5 text-[#38BDF8]" />
              CampusConnect · Official College Technical Events Portal
            </div>

            <h1 className="animate-fade-up-1 mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
              Discover, Compete &amp; Get Certified
            </h1>

            <p className="animate-fade-up-2 mt-4 max-w-2xl text-lg font-medium leading-relaxed text-[#7DD3FC] sm:text-xl">
              One Platform. Every Department. Endless Opportunities.
            </p>

            <p className="animate-fade-up-2 mt-3 max-w-xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
              Browse hackathons, workshops, coding contests, and research symposiums across all
              departments — complete with instant QR passes and verified PDF certificates.
            </p>

            {/* Primary CTA Buttons */}
            <div className="animate-fade-up-3 mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/events" className="btn-primary px-7 py-3.5 text-sm">
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="btn-secondary border-white/30 bg-white/10 px-6 py-3.5 backdrop-blur-md hover:bg-white/20"
              >
                Student Register
              </Link>
            </div>

            {/* Clean Quick Search Bar */}
            <form
              onSubmit={handleSearch}
              className="animate-fade-up-3 mt-7 flex max-w-xl flex-col gap-2 rounded-2xl border border-sky-300/30 bg-[#E8F3F8]/95 p-2 shadow-2xl shadow-slate-950/35 backdrop-blur-md sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#45677B]" />
                <input
                  type="text"
                  placeholder="Search hackathons, workshops, CSE, robotics..."
                  className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm font-medium text-[#0B2233] placeholder:text-[#557487] focus:outline-none"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary shrink-0 px-5">
                Search
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Overlapping Futuristic Stats Strip */}
      <section className="relative z-20 mx-auto -mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="card-dark grid grid-cols-2 gap-3 p-3 sm:gap-4 sm:p-4 lg:grid-cols-4">
          {[
            {
              label: 'Upcoming Events',
              value: stats?.upcoming_events ?? '—',
              icon: Calendar,
              to: '/events?status=upcoming',
            },
            {
              label: 'Departments',
              value: stats?.total_departments ?? '—',
              icon: Building2,
              to: '#departments',
              isHash: true,
            },
            {
              label: 'Registrations',
              value: stats?.total_registrations ?? '—',
              icon: Ticket,
              to: '/my-registrations',
            },
            {
              label: 'Certificates Issued',
              value: stats?.total_certificates ?? '—',
              icon: Award,
              to: '/verify',
            },
          ].map((s) => {
            const cardClasses =
              'group flex items-center gap-3.5 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-[#F0F9FF]/95 to-[#FFFFFF]/90 p-4 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-[#22D3EE] hover:shadow-[0_14px_30px_-8px_rgba(34,211,238,0.3)]';
            const inner = (
              <>
                <div className="stat-icon h-11 w-11 group-hover:scale-105">
                  <s.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-extrabold tabular-nums leading-none text-[#07192F]">
                    {s.value}
                  </p>
                  <p className="mt-1 truncate text-xs font-bold text-[#2B5272]">{s.label}</p>
                </div>
              </>
            );
            return s.isHash ? (
              <a
                key={s.label}
                href={departments.length > 0 ? s.to : '/events'}
                onClick={(e) => {
                  const el = document.getElementById('departments');
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    e.preventDefault();
                    navigate('/events');
                  }
                }}
                className={`${cardClasses} cursor-pointer`}
              >
                {inner}
              </a>
            ) : (
              <Link key={s.label} to={s.to} className={cardClasses}>
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Upcoming Technical Events */}
      <section id="upcoming-events" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
              Don&apos;t Miss Out
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              <Link to="/events?status=upcoming" className="transition hover:text-[#7DD3FC]">
                Upcoming Technical Events
              </Link>
            </h2>
            <p className="mt-1 text-sm text-sky-100/75">
              Hands-on workshops, hackathons, and competitions curated by campus departments.
            </p>
          </div>
          <Link to="/events" className="btn-secondary">
            View All Events <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 animate-pulse rounded-3xl bg-[#163A50]/70" />
            ))}
          </div>
        ) : featuredEvents.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        ) : (
          <div className="card mt-8 p-10 text-center">
            <Calendar className="mx-auto h-8 w-8 text-[#0284C7]" />
            <h3 className="mt-3 text-base font-bold text-[#0B2233]">
              No upcoming events loaded yet
            </h3>
            <p className="mt-1 text-sm text-[#3B5F75]">
              Explore the full events directory to view past highlights or check back shortly.
            </p>
            <Link to="/events" className="btn-primary mt-5">
              Browse Events Page <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Browse by Department (Dark Navy Section) */}
      {departments.length > 0 && (
        <section
          id="departments"
          className="border-y border-cyan-400/15 bg-[#051026]/55 backdrop-blur-sm"
        >
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                Multi-Department Ecosystem
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Explore by Department
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-sky-100/75">
                Every engineering and technology department hosts curated events throughout the semester.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((dept) => (
                <Link
                  key={dept.id}
                  to={`/events?department=${dept.code}`}
                  className="group flex items-start gap-4 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-[#F0F9FF]/95 to-[#FFFFFF]/90 p-5 text-[#07192F] shadow-xl shadow-slate-950/35 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#22D3EE] hover:shadow-[0_18px_36px_-10px_rgba(34,211,238,0.28)]"
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm"
                    style={{ backgroundColor: dept.accent_color || '#0284C7' }}
                  >
                    {dept.code}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-bold text-[#0B2233] group-hover:text-[#0284C7]">
                      {dept.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#3B5F75]">{dept.description}</p>
                    <div className="mt-2.5 flex items-center gap-3 text-[11px] font-bold text-[#2F5368]">
                      <span>{dept.event_count} events</span>
                      <span className="text-[#0284C7]">{dept.upcoming_count} upcoming →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How CampusConnect Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
            Seamless Workflow
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            From Registration to Verified Certificate
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Discover Events',
              desc: 'Filter upcoming hackathons, workshops, and coding contests across every college department.',
              icon: Calendar,
              to: '/events',
            },
            {
              step: '02',
              title: 'One-Click Register',
              desc: 'Book your seat instantaneously and receive a cryptographically signed QR entry pass.',
              icon: Ticket,
              to: '/register',
            },
            {
              step: '03',
              title: 'QR Code Attendance',
              desc: 'Coordinators scan your QR pass at the venue desk for instant, tamper-proof check-in.',
              icon: QrCode,
              to: '/my-registrations',
            },
            {
              step: '04',
              title: 'Download Certificate',
              desc: 'Verified PDF certificates with embedded verification QR codes unlock immediately.',
              icon: Award,
              to: '/verify',
            },
          ].map((item) => (
            <Link
              key={item.step}
              to={item.to}
              className="group card block p-6 transition duration-200 hover:-translate-y-1 hover:border-[#38BDF8] hover:shadow-sky-500/20"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-[#061826] shadow-sm">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-extrabold text-[#7EA3B8] group-hover:text-[#0284C7]">
                  {item.step}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B2233] group-hover:text-[#0284C7]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#355A70]">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Midnight Teal Campus CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-cyan-400/30 bg-[#071A36]/75 px-6 py-14 text-center text-white shadow-2xl backdrop-blur-xl sm:px-12 sm:py-16">
          <img
            src="/images/campus-hero.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-15"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#040B1A]/85 via-[#071A36]/70 to-purple-900/40" />
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#22D3EE]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 h-56 w-56 rounded-full bg-pink-500/20 blur-3xl" />
          <div className="relative z-10 mx-auto max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#102B3F]/60 px-3.5 py-1 text-xs font-semibold text-[#BAE6FD] backdrop-blur-sm">
              <Users className="h-3.5 w-3.5 text-[#38BDF8]" /> Ready to participate?
            </div>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Create your student account today
            </h2>
            <p className="mt-3 text-sm text-sky-100/85 sm:text-base">
              Track every technical event you attend, keep all QR passes in one pocket, and showcase
              verifiable certificates on your resume.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary px-6 py-3">
                <CheckCircle2 className="h-4 w-4" /> Register as Student
              </Link>
              <Link to="/verify" className="btn-secondary px-6 py-3">
                Verify a Certificate
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
