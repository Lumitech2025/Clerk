import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/api';
import {
  Menu,
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  UserPlus,
  Check,
  MapPin,
  Mail,
  Phone,
  Loader2,
} from 'lucide-react';

const CELLS_PER_PAGE = 9;

const ZONE_BADGE_STYLES = {
  A: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  B: 'bg-amber-50 text-amber-800 border-amber-200',
  C: 'bg-sky-50 text-sky-800 border-sky-200',
};

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/#services' },
  { label: 'About', to: '/#about' },
  { label: 'Bulletins', to: '/bulletins' },
  { label: 'Events', to: '/#events' },
  { label: 'Prayer Cells', to: '/prayer-cells' },
];

const normalizeCell = (cell, index) => {
  const id = cell.id ?? cell._id ?? `cell-${index + 1}`;
  const zone = (cell.zone || '').toUpperCase();
  return {
    id,
    number: String(index + 1).padStart(2, '0'),
    name: cell.name || 'Unnamed Prayer Cell',
    leader: cell.leader || 'Unassigned',
    zone,
    zoneLabel: cell.zone_display || (zone ? `Zone ${zone}` : ''),
    pastorLabel: cell.pastor_in_charge_display || cell.pastor_in_charge || '',
  };
};

const PrayerCells = ({ prayerCells: propCells, onJoinPrayerCell }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const [fetchedCells, setFetchedCells] = useState([]);
  const [isLoading, setIsLoading] = useState(!propCells);
  const [loadError, setLoadError] = useState('');

  const [selectedZone, setSelectedZone] = useState('');
  const [cellSearch, setCellSearch] = useState('');
  const [cellPage, setCellPage] = useState(0);
  const [joinedCellIds, setJoinedCellIds] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [joinForm, setJoinForm] = useState({
    fullName: '',
    phone: '',
    email: '',
  });
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [joinSubmitted, setJoinSubmitted] = useState(false);

  const loadPrayerCells = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await API.get('/prayer-cells/', {
        params: { page_size: 200 },
      });
      const payload = response.data;
      const rows = Array.isArray(payload)
        ? payload
        : payload?.results || payload?.data || [];
      setFetchedCells(rows);
    } catch (err) {
      console.error('Failed to fetch public prayer cells:', err);
      setLoadError('Unable to load prayer cells right now. Please try again shortly.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (Array.isArray(propCells) && propCells.length > 0) {
      setIsLoading(false);
      return;
    }
    loadPrayerCells();
  }, [propCells, loadPrayerCells]);

  const allCells = useMemo(() => {
    const source = Array.isArray(propCells) && propCells.length > 0 ? propCells : fetchedCells;
    return source.map(normalizeCell);
  }, [propCells, fetchedCells]);

  const matchingCells = useMemo(() => {
    const q = cellSearch.trim().toLowerCase();
    return allCells.filter((cell) => {
      if (selectedZone && cell.zone !== selectedZone) return false;
      if (!q) return true;
      return (
        cell.name.toLowerCase().includes(q) ||
        cell.leader.toLowerCase().includes(q) ||
        cell.zoneLabel.toLowerCase().includes(q) ||
        String(cell.number).includes(q)
      );
    });
  }, [allCells, selectedZone, cellSearch]);

  const totalCellPages = Math.max(1, Math.ceil(matchingCells.length / CELLS_PER_PAGE));
  const safeCellPage = Math.min(cellPage, totalCellPages - 1);

  const paginatedCells = useMemo(() => {
    const start = safeCellPage * CELLS_PER_PAGE;
    return matchingCells.slice(start, start + CELLS_PER_PAGE);
  }, [matchingCells, safeCellPage]);

  useEffect(() => {
    document.title = 'Prayer Cells — Newlife SDA Church Clerk Desk';
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const openJoinModal = (cell) => {
    setSelectedCell(cell);
    setJoinSubmitted(false);
    setJoinError('');
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCell) return;

    setIsJoining(true);
    setJoinError('');

    const joinPayload = {
      prayer_cell: selectedCell.id,
      cellId: selectedCell.id,
      cellName: selectedCell.name,
      leader: selectedCell.leader,
      full_name: joinForm.fullName.trim(),
      fullName: joinForm.fullName.trim(),
      phone: joinForm.phone.trim(),
      email: joinForm.email.trim(),
    };

    try {
      if (onJoinPrayerCell) {
        await onJoinPrayerCell(joinPayload);
      } else {
        await API.post('/prayer-cells/join/', joinPayload);
      }

      setJoinedCellIds((prev) =>
        prev.includes(selectedCell.id) ? prev : [...prev, selectedCell.id]
      );
      setJoinSubmitted(true);
      setJoinForm({ fullName: '', phone: '', email: '' });
    } catch (err) {
      console.error('Failed to submit prayer cell join request:', err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        'Could not submit your request. Please check your details and try again.';
      setJoinError(typeof msg === 'string' ? msg : 'Could not submit your request.');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-slate-900 font-['Plus_Jakarta_Sans',sans-serif] antialiased pt-[88px] lg:pt-[96px]">
      {/* TOP NAVIGATION BAR */}
      <header
        className={`fixed top-0 inset-x-0 z-50 w-full transition-all duration-300 border-b ${
          isScrolled
            ? 'bg-[#FDFBF7]/95 backdrop-blur-md border-slate-200/90 shadow-sm'
            : 'bg-[#FDFBF7] border-slate-200/70'
        }`}
      >
        <div className="w-full px-4 sm:px-8 xl:px-12">
          <div className="flex items-center justify-between h-[88px] lg:h-[96px] gap-6">
            <Link
              to="/"
              className="flex items-center shrink-0 focus:outline-none py-1 active:scale-[0.98] transition h-full"
            >
              <img
                src="/newlife2.jpeg"
                alt="Newlife SDA Church Clerk Desk"
                className="max-h-18 sm:max-h-20 lg:max-h-22 w-auto object-contain mix-blend-multiply"
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-3 xl:gap-5">
              {NAV_LINKS.map((link) => {
                const isActive = link.to === '/prayer-cells';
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

            <div className="flex lg:hidden items-center gap-2.5">
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <span>Staff Portal</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-800 cursor-pointer"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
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
                    link.to === '/prayer-cells'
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
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12 py-12 sm:py-16">
        <div className="border-b border-slate-200 pb-8 text-center">
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900">
            Prayer Cells
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Connect with a local prayer cell near you.
          </p>
        </div>

        {/* Search, Zone Filter + Pagination Controls */}
        <div className="mt-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-lg">
              <Search
                size={19}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={cellSearch}
                onChange={(e) => {
                  setCellSearch(e.target.value);
                  setCellPage(0);
                }}
                placeholder="Search prayer cell name, zone, or leader..."
                className="w-full rounded-full bg-[#FDFBF7] border border-slate-300 pl-12 pr-5 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-[#FDFBF7] p-1 rounded-full border border-slate-300 w-fit">
              {[
                { key: '', label: 'All Zones' },
                { key: 'A', label: 'Zone A' },
                { key: 'B', label: 'Zone B' },
                { key: 'C', label: 'Zone C' },
              ].map((tab) => (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => {
                    setSelectedZone(tab.key);
                    setCellPage(0);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    selectedZone === tab.key
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            <span className="text-sm font-semibold text-slate-600">
              Page {safeCellPage + 1} of {totalCellPages}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous prayer cells"
                disabled={safeCellPage === 0}
                onClick={() => setCellPage((prev) => Math.max(0, prev - 1))}
                className="p-2.5 rounded-full bg-[#FDFBF7] hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none border border-slate-300 text-slate-800 transition cursor-pointer"
              >
                <ChevronLeft size={19} />
              </button>
              <button
                type="button"
                aria-label="Next prayer cells"
                disabled={safeCellPage >= totalCellPages - 1}
                onClick={() => setCellPage((prev) => Math.min(totalCellPages - 1, prev + 1))}
                className="p-2.5 rounded-full bg-[#FDFBF7] hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none border border-slate-300 text-slate-800 transition cursor-pointer"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
        </div>

        {/* Prayer Cell Cards */}
        {isLoading ? (
          <div className="mt-10 rounded-2xl bg-[#FDFBF7] border border-slate-200 py-16 text-center text-slate-600">
            <div className="inline-flex items-center gap-2.5">
              <Loader2 size={22} className="animate-spin text-emerald-700" />
              <span>Loading prayer cells...</span>
            </div>
          </div>
        ) : loadError ? (
          <div className="mt-10 rounded-2xl bg-[#FDFBF7] border border-rose-200 py-12 px-6 text-center space-y-4">
            <p className="text-rose-800 font-medium">{loadError}</p>
            <button
              type="button"
              onClick={loadPrayerCells}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : paginatedCells.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-[#FDFBF7] border border-dashed border-slate-300 py-14 text-center text-slate-500">
            No prayer cells match your search or zone filter.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {paginatedCells.map((cell) => {
              const isJoined = joinedCellIds.includes(cell.id);
              const badgeStyle =
                ZONE_BADGE_STYLES[cell.zone] || 'bg-slate-100 text-slate-700 border-slate-200';

              return (
                <article
                  key={cell.id}
                  className="flex flex-col justify-between min-h-[260px] rounded-2xl bg-[#FDFBF7] border border-slate-200/90 p-7 sm:p-8 shadow-xs hover:border-emerald-600/60 hover:shadow-md transition-all duration-200"
                >
                  <div className="space-y-4">
                    {cell.zoneLabel && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeStyle}`}
                      >
                        <MapPin size={12} />
                        {cell.zoneLabel}
                      </span>
                    )}

                    <h2 className="font-serif text-2xl sm:text-[28px] font-bold text-slate-900 leading-snug">
                      {cell.name}
                    </h2>

                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-800">Leader:</span> {cell.leader}
                    </p>
                  </div>

                  <div className="mt-7 pt-5 border-t border-slate-200/80">
                    <button
                      type="button"
                      onClick={() => openJoinModal(cell)}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm sm:text-base font-semibold transition cursor-pointer ${
                        isJoined
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {isJoined ? <Check size={18} /> : <UserPlus size={18} />}
                      <span>{isJoined ? 'Joined' : 'Join Cell'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* DARK FOOTER */}
      <footer className="w-full bg-slate-950 text-slate-300 border-t border-slate-800/80">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12 py-12">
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

      {/* JOIN PRAYER CELL MODAL */}
      {selectedCell && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-cell-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FDFBF7] border border-slate-200 p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {selectedCell.zoneLabel || `Cell ${selectedCell.number}`}
                </p>
                <h3 id="join-cell-title" className="font-serif text-2xl font-bold text-slate-900">
                  Join {selectedCell.name}
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">Leader: {selectedCell.leader}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {joinSubmitted ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900">
                  Your request to join <strong>{selectedCell.name}</strong> has been recorded for
                  the Clerk Desk.
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCell(null)}
                  className="w-full rounded-full bg-emerald-700 hover:bg-emerald-800 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleJoinSubmit} className="space-y-3.5">
                {joinError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm text-rose-800">
                    {joinError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={joinForm.fullName}
                    onChange={(e) => setJoinForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={joinForm.phone}
                    onChange={(e) => setJoinForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={joinForm.email}
                    onChange={(e) => setJoinForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedCell(null)}
                    className="flex-1 rounded-full border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isJoining}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 py-2.5 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                  >
                    {isJoining && <Loader2 size={16} className="animate-spin" />}
                    <span>Confirm Join</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PrayerCells;