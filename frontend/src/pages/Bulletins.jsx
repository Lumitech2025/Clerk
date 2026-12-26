import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/api';
import {
  Menu,
  X,
  ArrowRight,
  Calendar,
  Download,
  Search,
  MapPin,
  Mail,
  Phone,
  FileText,
  Eye,
  ExternalLink,
  Loader2,
} from 'lucide-react';

const FALLBACK_THUMBNAIL = '/newlife church.jpeg';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/#services' },
  { label: 'About', to: '/#about' },
  { label: 'Bulletins', to: '/bulletins' },
  { label: 'Events', to: '/events' },
  { label: 'Prayer Cells', to: '/prayer-cells' },
];

const getBulletinId = (b) => b.id ?? b._id;
const getSabbathDate = (b) => b.sabbath_date || b.sabbathDate || '';
const getFileUrl = (b) => b.file_url || b.fileUrl || b.file || '';
const getFileName = (b) => b.file_name || b.fileName || 'bulletin.pdf';
const getThumbnailUrl = (b) =>
  b.thumbnail_url || b.thumbnailUrl || b.thumbnail || FALLBACK_THUMBNAIL;

const formatDisplayDate = (rawDate) => {
  if (!rawDate) return 'Sabbath Bulletin';
  const parsed = new Date(`${rawDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const revokeBlobUrl = (url) => {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

const Bulletins = ({ bulletins: propBulletins }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('');

  const [bulletins, setBulletins] = useState(
    Array.isArray(propBulletins) ? propBulletins : []
  );
  const [isLoading, setIsLoading] = useState(!Array.isArray(propBulletins));
  const [errorMessage, setErrorMessage] = useState('');

  // Preview Modal State
  const [selectedBulletin, setSelectedBulletin] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const fetchBulletins = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await API.get('/bulletins/', {
        params: {
          year: selectedYear || undefined,
          page_size: 100,
        },
      });
      const payload = response.data;
      const rows = Array.isArray(payload)
        ? payload
        : payload?.results || payload?.data || [];
      setBulletins(rows);
    } catch (err) {
      console.error('Failed to fetch public bulletins:', err);
      setErrorMessage('Unable to load bulletins right now. Please try again shortly.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    if (Array.isArray(propBulletins)) {
      setBulletins(propBulletins);
      setIsLoading(false);
      return;
    }
    fetchBulletins();
  }, [propBulletins, fetchBulletins]);

  // Blob-backed PDF preview for modal
  useEffect(() => {
    if (!selectedBulletin) {
      setPreviewUrl((prev) => {
        revokeBlobUrl(prev);
        return '';
      });
      setIsPreviewLoading(false);
      return;
    }

    let active = true;
    let objectUrl = '';

    const loadPdfPreview = async () => {
      const rawUrl = getFileUrl(selectedBulletin);
      if (!rawUrl) {
        setPreviewUrl('');
        setIsPreviewLoading(false);
        return;
      }

      setIsPreviewLoading(true);
      try {
        const res = await fetch(rawUrl, { credentials: 'include' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const isPdf = blob.type.includes('pdf') || rawUrl.toLowerCase().includes('.pdf');
        if (!isPdf) throw new Error('Response is not a PDF');
        objectUrl = URL.createObjectURL(blob);
        if (active) setPreviewUrl(objectUrl);
      } catch {
        if (active) setPreviewUrl(rawUrl);
      } finally {
        if (active) setIsPreviewLoading(false);
      }
    };

    loadPdfPreview();

    return () => {
      active = false;
      revokeBlobUrl(objectUrl);
    };
  }, [selectedBulletin]);

  const sortedBulletins = useMemo(() => {
    return [...bulletins].sort((a, b) =>
      getSabbathDate(b).localeCompare(getSabbathDate(a))
    );
  }, [bulletins]);

  const latestBulletin = useMemo(
    () => sortedBulletins.find((b) => b.is_latest || b.isLatest) || sortedBulletins[0],
    [sortedBulletins]
  );

  const filteredBulletins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedBulletins.filter((b) => {
      const title = b.title || 'Sabbath Bulletin';
      const rawDate = getSabbathDate(b);
      const formatted = formatDisplayDate(rawDate).toLowerCase();
      const matchesYear = !selectedYear || rawDate.startsWith(selectedYear);
      const matchesSearch =
        !q ||
        title.toLowerCase().includes(q) ||
        rawDate.toLowerCase().includes(q) ||
        formatted.includes(q);
      return matchesYear && matchesSearch;
    });
  }, [sortedBulletins, searchQuery, selectedYear]);

  useEffect(() => {
    document.title = 'Weekly Bulletins — Newlife SDA Church Clerk Desk';
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-slate-900 font-['Plus_Jakarta_Sans',sans-serif] antialiased pt-[76px] sm:pt-[88px] lg:pt-[96px]">
      {/* TOP NAVIGATION BAR */}
      <header
        className={`fixed top-0 inset-x-0 z-50 w-full transition-all duration-300 border-b ${
          isScrolled
            ? 'bg-[#FDFBF7]/95 backdrop-blur-md border-slate-200/90 shadow-sm'
            : 'bg-[#FDFBF7] border-slate-200/70'
        }`}
      >
        <div className="w-full px-4 sm:px-8 xl:px-12">
          <div className="flex items-center justify-between h-[76px] sm:h-[88px] lg:h-[96px] gap-3 sm:gap-6">
            <Link
              to="/"
              className="flex items-center shrink-0 focus:outline-none py-1 active:scale-[0.98] transition h-full"
            >
              <img
                src="/newlife2.jpeg"
                alt="Newlife SDA Church Clerk Desk"
                className="max-h-12 sm:max-h-18 lg:max-h-22 w-auto object-contain mix-blend-multiply"
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-3 xl:gap-5">
              {NAV_LINKS.map((link) => {
                const isActive = link.to === '/bulletins';
                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    className={`relative px-3 py-2.5 text-[16px] xl:text-[17px] font-semibold rounded-xl transition-all duration-200 whitespace-nowrap ${
                      isActive
                        ? 'text-emerald-800 bg-emerald-100/80 shadow-xs ring-1 ring-emerald-600/20'
                        : 'text-slate-700 hover:text-emerald-800 hover:bg-emerald-50/90'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden lg:flex items-center shrink-0">
              <Link
                to="/login"
                className="flex items-center gap-2 px-7 py-3.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-base font-semibold transition shadow-xs whitespace-nowrap"
              >
                <span>Staff Portal</span>
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="flex lg:hidden items-center gap-2">
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <span>Staff Portal</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-800 cursor-pointer"
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-[#FDFBF7] shadow-lg">
            <div className="px-4 py-4 space-y-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-3 text-base font-semibold rounded-xl ${
                    link.to === '/bulletins'
                      ? 'text-emerald-800 bg-emerald-50'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12 py-8 sm:py-14">
        <div className="border-b border-slate-200 pb-6 sm:pb-8">
          
          <h1 className="mt-2 font-serif text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900">
            Weekly Bulletins
          </h1>
          
        </div>

        {isLoading ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-[#FDFBF7] py-16 text-center text-slate-600">
            <div className="inline-flex items-center gap-2.5">
              <Loader2 size={22} className="animate-spin text-emerald-700" />
              <span>Loading published bulletins...</span>
            </div>
          </div>
        ) : errorMessage ? (
          <div className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-800 space-y-3">
            <p className="font-medium">{errorMessage}</p>
            <button
              type="button"
              onClick={fetchBulletins}
              className="inline-flex items-center justify-center rounded-full bg-rose-700 hover:bg-rose-800 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Featured Latest Bulletin */}
            {latestBulletin && !searchQuery.trim() && !selectedYear && (
              <section className="mt-8 sm:mt-10 rounded-2xl bg-[#FDFBF7] border border-slate-200/90 overflow-hidden shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-12 items-center">
                  <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:h-full min-h-[220px] bg-slate-200 overflow-hidden">
                    <img
                      src={encodeURI(getThumbnailUrl(latestBulletin))}
                      alt={latestBulletin.title || 'Latest Sabbath Bulletin'}
                      onError={(e) => {
                        if (
                          e.currentTarget.src !==
                          `${window.location.origin}${encodeURI(FALLBACK_THUMBNAIL)}`
                        ) {
                          e.currentTarget.src = FALLBACK_THUMBNAIL;
                        }
                      }}
                      className="h-full w-full object-cover object-top"
                    />
                    <span className="absolute top-3 left-3 sm:top-4 sm:left-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-xs">
                      Latest Issue
                    </span>
                  </div>

                  <div className="md:col-span-7 p-5 sm:p-8 lg:p-10 space-y-4">
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-700">
                      <Calendar size={16} />
                      <span>{formatDisplayDate(getSabbathDate(latestBulletin))}</span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-4xl font-bold text-slate-900 leading-tight">
                      {latestBulletin.title || 'Sabbath Bulletin'}
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                      Access this Sabbath's worship schedule, announcements, and ministry
                      updates from the Newlife SDA Church Clerk Desk.
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedBulletin(latestBulletin)}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 hover:bg-slate-800 px-6 py-3 text-sm sm:text-base font-semibold text-white transition cursor-pointer"
                      >
                        <Eye size={18} />
                        <span>Preview Bulletin</span>
                      </button>
                      <a
                        href={getFileUrl(latestBulletin)}
                        download={getFileName(latestBulletin)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 px-6 py-3 text-sm sm:text-base font-semibold text-white transition shadow-xs"
                      >
                        <Download size={18} />
                        <span>Download PDF</span>
                      </a>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Archive Search & Year Filter Header */}
            <div className="mt-10 sm:mt-12 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  aria-label="Filter bulletins by year"
                  className="rounded-full bg-[#FDFBF7] border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 focus:border-emerald-700 focus:outline-none cursor-pointer"
                >
                  <option value="">All Years</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                </select>

                <div className="relative w-full sm:w-80">
                  <Search
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by date or title..."
                    className="w-full rounded-full bg-[#FDFBF7] border border-slate-300 pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Bulletins Grid */}
            {filteredBulletins.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-[#FDFBF7] p-12 text-center text-slate-600">
                No bulletins found for the current filter.
              </div>
            ) : (
              <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {filteredBulletins.map((bulletin, idx) => {
                  const id = getBulletinId(bulletin) ?? idx;
                  const rawDate = getSabbathDate(bulletin);
                  const fileUrl = getFileUrl(bulletin);
                  const isLatest =
                    Boolean(bulletin.is_latest || bulletin.isLatest) ||
                    (idx === 0 && !searchQuery.trim() && !selectedYear);

                  return (
                    <article
                      key={id}
                      className="group flex flex-col justify-between rounded-2xl bg-[#FDFBF7] border border-slate-200/90 overflow-hidden shadow-xs hover:border-emerald-600/60 hover:shadow-md transition-all duration-200"
                    >
                      <div>
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200">
                          <img
                            src={encodeURI(getThumbnailUrl(bulletin))}
                            alt={bulletin.title || `Bulletin ${rawDate}`}
                            onError={(e) => {
                              if (
                                e.currentTarget.src !==
                                `${window.location.origin}${encodeURI(FALLBACK_THUMBNAIL)}`
                              ) {
                                e.currentTarget.src = FALLBACK_THUMBNAIL;
                              }
                            }}
                            className="h-full w-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                          />
                          {isLatest && (
                            <span className="absolute top-3 left-3 rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-xs">
                              Latest
                            </span>
                          )}
                        </div>

                        <div className="p-4 sm:p-5 space-y-2 text-center">
                          <div className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600">
                            <Calendar size={15} className="text-emerald-700 shrink-0" />
                            <span>{formatDisplayDate(rawDate)}</span>
                          </div>
                          <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900 leading-snug line-clamp-2">
                            {bulletin.title || 'Sabbath Bulletin'}
                          </h3>
                        </div>
                      </div>

                      <div className="px-4 sm:px-5 pb-4 sm:pb-5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBulletin(bulletin)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <Eye size={15} />
                          <span>Preview</span>
                        </button>
                        <a
                          href={fileUrl}
                          download={getFileName(bulletin)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white hover:bg-emerald-700 text-slate-800 hover:text-white border border-slate-300 hover:border-emerald-700 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
                        >
                          <Download size={15} />
                          <span>Download</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* PREVIEW MODAL */}
      {selectedBulletin && (
        <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full h-[90vh] sm:h-[85vh] border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-slate-900 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between text-white gap-3 shrink-0">
              <div className="min-w-0">
                <span className="text-[11px] sm:text-xs font-bold text-emerald-400 uppercase tracking-wider block truncate">
                  Sabbath Date: {formatDisplayDate(getSabbathDate(selectedBulletin))}
                </span>
                <h3 className="font-bold text-sm sm:text-lg mt-0.5 truncate">
                  {selectedBulletin.title || 'Sabbath Bulletin'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBulletin(null)}
                aria-label="Close preview"
                className="text-slate-400 hover:text-white cursor-pointer p-1 shrink-0"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 bg-slate-100 relative">
              {isPreviewLoading ? (
                <div className="h-full flex items-center justify-center gap-2.5 text-slate-600">
                  <Loader2 size={22} className="animate-spin text-emerald-700" />
                  <span>Loading PDF preview...</span>
                </div>
              ) : (
                <iframe
                  src={previewUrl || getFileUrl(selectedBulletin)}
                  title={selectedBulletin.title || 'Bulletin Preview'}
                  className="w-full h-full border-none"
                />
              )}
            </div>

            <div className="p-3 sm:p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 shrink-0">
              <a
                href={getFileUrl(selectedBulletin)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition"
              >
                <ExternalLink size={15} />
                <span>Open in New Tab</span>
              </a>
              <a
                href={getFileUrl(selectedBulletin)}
                download={getFileName(selectedBulletin)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition"
              >
                <Download size={15} />
                <span>Download PDF</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* DARK FOOTER */}
      <footer className="w-full bg-slate-950 text-slate-300 border-t border-slate-800/80">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12 py-10 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="inline-flex items-center rounded-xl bg-[#FDFBF7] px-3 py-2">
                <img
                  src="/newlife2.jpeg"
                  alt="Newlife SDA Church Clerk Desk"
                  className="h-9 w-auto object-contain mix-blend-multiply"
                />
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Newlife SDA Church Clerk Desk — supporting member care, transfers, bulletins, and
                fellowship cells.
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Pages</h3>
              <ul className="space-y-2">
                {NAV_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="hover:text-emerald-400 transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5 text-sm text-slate-400">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Contact</h3>
              <div className="flex items-center gap-2">
                <MapPin size={15} className="text-emerald-400 shrink-0" />
                <span>Newlife SDA Church, Nairobi, Kenya</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={15} className="text-emerald-400 shrink-0" />
                <span>clerk@newlifesda.org</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={15} className="text-emerald-400 shrink-0" />
                <span>+254 700 000 000</span>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-800/90 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
            <p>© {new Date().getFullYear()} Newlife SDA Church — Clerk Desk.</p>
            <p>Faithful Records • Orderly Governance</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Bulletins;