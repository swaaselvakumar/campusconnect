import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Calendar, X } from 'lucide-react';
import { api } from '../lib/api';
import { EVENT_CATEGORIES } from '../lib/utils';
import EventCard from '../components/EventCard';
import { EmptyState } from '../components/LoadingState';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [department, setDepartment] = useState(searchParams.get('department') || 'all');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [fee, setFee] = useState('all');
  const [sort, setSort] = useState('date_asc');

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setDepartment(searchParams.get('department') || 'all');
    setCategory(searchParams.get('category') || 'all');
    setStatus(searchParams.get('status') || 'all');
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/departments')
      .then((res) => setDepartments(res.data.departments || []))
      .catch(() => {});
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (department !== 'all') params.set('department', department);
      if (category !== 'all') params.set('category', category);
      if (status !== 'all') params.set('status', status);
      if (fee !== 'all') params.set('fee', fee);
      params.set('sort', sort);

      const { data } = await api.get(`/events?${params.toString()}`);
      setEvents(data.events || []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [search, department, category, status, fee, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const clearFilters = () => {
    setSearch('');
    setDepartment('all');
    setCategory('all');
    setStatus('all');
    setFee('all');
    setSort('date_asc');
    setSearchParams({});
  };

  const hasFilters =
    search.trim() || department !== 'all' || category !== 'all' || status !== 'all' || fee !== 'all';

  return (
    <div className="pb-16">
      {/* Futuristic AI Network Banner Header */}
      <section className="relative overflow-hidden border-b border-cyan-400/20 bg-[#050E24]/55 text-white backdrop-blur-md">
        <img
          src="/images/campus-hero.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-15"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(110deg, rgba(4, 11, 26, 0.85) 0%, rgba(7, 26, 54, 0.65) 60%, rgba(168, 85, 247, 0.22) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                Campus Directory
              </p>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Technical Events
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-sky-100/85">
                Browse workshops, hackathons, coding contests, and symposiums across all departments.
              </p>
            </div>
            {!loading && (
              <span className="inline-flex w-fit items-center rounded-full border border-[#38BDF8]/35 bg-[#102B3F]/75 px-3.5 py-1.5 text-xs font-bold text-[#BAE6FD] backdrop-blur-sm">
                {events.length} event{events.length === 1 ? '' : 's'} available
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="relative z-20 mx-auto -mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Filters Card */}
      <div className="card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search event title, venue, department..."
              className="input-field pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <select
              className="input-field"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.code}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              className="input-field"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select className="input-field" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="date_asc">Soonest First</option>
              <option value="popular">Most Popular</option>
              <option value="newest">Recently Added</option>
              <option value="date_desc">Latest Date</option>
            </select>
          </div>
        </div>

        {/* Fee Pills & Reset */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Fee:
            </span>
            {[
              { id: 'all', label: 'All' },
              { id: 'free', label: 'Free Events' },
              { id: 'paid', label: 'Paid Events' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFee(item.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  fee === item.id
                    ? 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-[#061826]'
                    : 'bg-[#D3E8F2] text-[#163A50] hover:bg-[#BFE0EE]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
            >
              <X className="h-3.5 w-3.5" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-3xl bg-[#163A50]/70" />
          ))}
        </div>
      ) : events.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyState
            icon={Calendar}
            title="No matching events found"
            description="Try widening your search query or clearing your active department/category filters."
            action={
              hasFilters && (
                <button type="button" onClick={clearFilters} className="btn-primary">
                  Reset All Filters
                </button>
              )
            }
          />
        </div>
      )}
      </div>
    </div>
  );
}
