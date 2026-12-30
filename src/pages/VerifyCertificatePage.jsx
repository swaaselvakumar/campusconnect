import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Search,
  ShieldX,
  Download,
  Loader2,
  Award,
  Calendar,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { api, getCertificateDownloadUrl } from '../lib/api';
import { formatDate } from '../lib/utils';

export default function VerifyCertificatePage() {
  const { code: urlCode } = useParams();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(urlCode || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const verify = useCallback(async (targetCode) => {
    const clean = String(targetCode || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const { data } = await api.get(`/certificates/verify/${encodeURIComponent(clean)}`);
      setResult(data.certificate);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          'No certificate found with that ID. Please double-check the code.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (urlCode) {
      setInputCode(urlCode.toUpperCase());
      verify(urlCode);
    }
  }, [urlCode, verify]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    if (!clean) return;
    navigate(`/verify/${encodeURIComponent(clean)}`);
    verify(clean);
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] pb-20">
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
        <div className="relative z-10 mx-auto max-w-3xl px-4 pb-20 pt-14 text-center sm:px-6">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/35 bg-[#102B3F]/70 px-4 py-1.5 text-xs font-semibold text-[#BAE6FD] backdrop-blur-md">
            <ShieldCheck className="h-3.5 w-3.5 text-[#38BDF8]" />
            Official Institutional Verification Registry
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Verify Certificate Authenticity
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-blue-100/90 sm:text-base">
            Enter the unique Certificate ID printed below the QR code on any CampusConnect PDF
            certificate to confirm its validity.
          </p>
        </div>
      </section>

      <div className="relative z-20 mx-auto -mt-10 max-w-3xl px-4 sm:px-6">
        {/* Search Form */}
        <form
          onSubmit={handleSubmit}
          className="card flex flex-col gap-3 p-3.5 shadow-xl shadow-slate-900/10 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 font-mono text-sm font-bold uppercase tracking-wider text-[#0B1F3A] placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none"
              placeholder="e.g. CN26-2026-AARAV01"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary shrink-0 px-7">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Verify ID
          </button>
        </form>

        {/* Valid Result */}
        {result && (
          <div className="card mt-8 overflow-hidden border-emerald-200 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#0B1F3A] to-emerald-700 px-6 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <BadgeCheck className="h-6 w-6 text-emerald-300" />
                </div>
                <div>
                  <p className="text-sm font-extrabold">Authentic Verified Certificate</p>
                  <p className="font-mono text-xs text-emerald-100">{result.certificate_code}</p>
                </div>
              </div>
              <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-bold capitalize">
                {result.certificate_type}
              </span>
            </div>

            <div className="p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Awarded To
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">{result.student_name}</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {result.roll_number && `Roll No: ${result.roll_number}`}
                {result.student_department && ` · ${result.student_department}`}
              </p>

              <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Award className="mt-0.5 h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-[11px] font-bold uppercase text-slate-400">Event</p>
                    <p className="text-sm font-bold text-[#0B1F3A]">{result.event_title}</p>
                    <p className="text-xs text-slate-500">{result.event_category}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Building2 className="mt-0.5 h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-[11px] font-bold uppercase text-slate-400">Host Department</p>
                    <p className="text-sm font-bold text-[#0B1F3A]">{result.host_department}</p>
                    <p className="text-xs text-slate-500">Coordinator: {result.coordinator_name}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-[11px] font-bold uppercase text-slate-400">Event Date</p>
                    <p className="text-sm font-bold text-[#0B1F3A]">{formatDate(result.event_date)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <BadgeCheck className="mt-0.5 h-4 w-4 text-emerald-600" />
                  <div>
                    <p className="text-[11px] font-bold uppercase text-slate-400">Issued On</p>
                    <p className="text-sm font-bold text-[#0B1F3A]">{formatDate(result.issued_at)}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <a
                  href={getCertificateDownloadUrl(result.certificate_code)}
                  className="btn-primary"
                >
                  <Download className="h-4 w-4" /> Download Official PDF
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Error Result */}
        {error && (
          <div className="card mt-8 border-rose-200 bg-rose-50/80 p-8 text-center">
            <ShieldX className="mx-auto h-10 w-10 text-rose-500" />
            <h3 className="mt-3 text-lg font-extrabold text-rose-900">Verification Failed</h3>
            <p className="mt-1 text-sm text-rose-700">{error}</p>
          </div>
        )}

        {/* Sample ID hint & trust strip */}
        {!result && !error && (
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { title: 'Tamper-Proof ID', desc: 'Every issued certificate carries a unique verified registry code.' },
              { title: 'QR Code Linked', desc: 'Scan directly from the PDF to open this verification page.' },
              { title: 'Instant PDF Copy', desc: 'Verified records allow immediate download of the official PDF.' },
            ].map((item) => (
              <div key={item.title} className="card p-5 text-center">
                <p className="text-sm font-extrabold text-[#0B1F3A]">{item.title}</p>
                <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        )}

        {!result && !error && (
          <div className="mt-6 text-center text-xs text-sky-100/80">
            Try a seeded demo ID:{' '}
            <button
              type="button"
              onClick={() => {
                setInputCode('CN26-2026-AARAV01');
                navigate('/verify/CN26-2026-AARAV01');
              }}
              className="font-mono font-bold text-[#38BDF8] hover:underline"
            >
              CN26-2026-AARAV01
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
