import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  X,
  ArrowRight,
  Search,
  Clock,
  MapPin,
  Mail,
  Phone,
} from 'lucide-react';

const DEFAULT_EVENTS = [
  {
    id: 'event-1',
    month: 'DEC',
    day: '26',
    weekday: 'Sat',
    category: 'Worship',
    title: 'Sabbath Worship & Year-End Thanksgiving',
    time: '8:30 AM – 12:30 PM',
    location: 'Main Sanctuary, Newlife SDA Church',
  },
  {
    id: 'event-2',
    month: 'DEC',
    day: '31',
    weekday: 'Thu',
    category: 'Special',
    title: 'New Year Crossover Service',
    time: '9:00 PM – 1:00 AM',
    location: 'Main Sanctuary, Nairobi',
  },
  {
    id: 'event-3',
    month: 'JAN',
    day: '02',
    weekday: 'Sat',
    category: 'Worship',
    title: 'First Sabbath Prayer & Fasting',
    time: '8:45 AM – 3:00 PM',
    location: 'Main Sanctuary & Prayer Cells',
  },
  {
    id: 'event-4',
    month: 'JAN',
    day: '09',
    weekday: 'Sat',
    category: 'Clerk Desk',
    title: 'Clerk Desk Membership & Transfer Clinic',
    time: '1:30 PM – 3:30 PM',
    location: 'Church Clerk Office',
  },
  {
    id: 'event-5',
    month: 'JAN',
    day: '16',
    weekday: 'Sat',
    category: 'Fellowship',
    title: 'Prayer Cell Leaders Orientation',
    time: '2:00 PM – 4:30 PM',
    location: 'Fellowship Hall',
  },
  {
    id: 'event-6',
    month: 'JAN',
    day: '23',
    weekday: 'Sat',
    category: 'Special',
    title: 'Family Life & Child Dedication Sabbath',
    time: '9:00 AM – 12:30 PM',
    location: 'Main Sanctuary, Newlife SDA Church',
  },
];

const CATEGORIES = ['All', 'Worship', 'Fellowship', 'Clerk Desk', 'Special'];

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/#services' },
  { label: 'About', to: '/#about' },
  { label: 'Bulletins', to: '/bulletins' },
  { label: 'Events', to: '/events' },
  { label: 'Prayer Cells', to: '/prayer-cells' },
];

const Events = ({ events = DEFAULT_EVENTS }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const allEvents = events && events.length > 0 ? events : DEFAULT_EVENTS;

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEvents.filter((ev) => {
      const matchesCategory = activeCategory === 'All' || ev.category === activeCategory;
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.month.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [allEvents, searchQuery, activeCategory]);

  useEffect(() => {
    document.title = 'Upcoming Events — Newlife SDA Church Clerk Desk';
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
                const isActive = link.to === '/events';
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
                    link.to === '/events'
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
        <div className="border-b border-slate-200 pb-8">
          
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900">
            Upcoming events
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 max-w-2xl">
            Gatherings, services, and events you dont want to miss.
          </p>
        </div>

        {/* Filter Tabs + Search */}
        <div className="mt-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-[#FDFBF7] border border-slate-300 text-slate-700 hover:bg-white hover:border-emerald-600/50'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events or location..."
              className="w-full rounded-full bg-[#FDFBF7] border border-slate-300 pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        {/* 2-Column Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-[#FDFBF7] p-12 text-center text-slate-600">
            No upcoming events matched your filter.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {filteredEvents.map((ev) => (
              <article
                key={ev.id}
                className="flex items-center gap-5 rounded-2xl bg-[#FDFBF7] border border-slate-200/90 p-5 sm:p-7 shadow-xs hover:border-emerald-600/50 hover:shadow-md transition"
              >
                <div className="w-[76px] shrink-0 rounded-xl overflow-hidden border border-slate-200 text-center">
                  <div className="bg-red-600 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    {ev.month}
                  </div>
                  <div className="bg-white py-2.5">
                    <div className="font-serif text-2xl font-bold leading-none text-slate-900">
                      {ev.day}
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-500">{ev.weekday}</div>
                  </div>
                </div>

                <div className="min-w-0 space-y-1.5">
                  {ev.category && (
                    <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      {ev.category}
                    </span>
                  )}
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                    {ev.title}
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Clock size={15} className="text-red-600 shrink-0" />
                    <span>{ev.time}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin size={15} className="text-slate-500 shrink-0" />
                    <span className="truncate">{ev.location}</span>
                  </div>
                </div>
              </article>
            ))}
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
    </div>
  );
};

export default Events;