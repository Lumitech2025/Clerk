import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Calendar,
  Download,
  Search,
  UserPlus,
  Check,
  Clock,
  MapPin,
  Mail,
  Phone,
} from 'lucide-react';

const SERVICE_CARDS = [
  {
    id: 'service-transfer-requests',
    title: 'Transfer Requests',
    href: '#service-transfer-requests',
    description: 'Initiate your incoming and outgoing membership transfer requests.',
  },
  {
    id: 'service-baptism',
    title: 'Baptism',
    href: '#service-baptism',
    description: 'Submit baptismal requests.',
  },
  {
    id: 'service-child-dedication',
    title: 'Child Dedication',
    href: '#service-child-dedication',
    description: 'Submit your baby dedication requests.',
  },
  {
    id: 'service-wedding-notification',
    title: 'Wedding Notification',
    href: '#service-wedding-notification',
    description: 'Register your wedding notification requests.',
  },
];

const DEFAULT_BULLETINS = [
  {
    id: 'bulletin-latest',
    title: 'Sabbath Bulletin — 26th December 2026',
    date: '26th December 2026',
    thumbnail: '/newlife church.jpeg',
    downloadUrl: '/bulletins/2026-12-26-sabbath-bulletin.pdf',
    fileName: 'Newlife-SDA-Bulletin-26-Dec-2026.pdf',
    isLatest: true,
  },
  {
    id: 'bulletin-2',
    title: 'Sabbath Bulletin — 19th December 2026',
    date: '19th December 2026',
    thumbnail: '/nyangolo.png',
    downloadUrl: '/bulletins/2026-12-19-sabbath-bulletin.pdf',
    fileName: 'Newlife-SDA-Bulletin-19-Dec-2026.pdf',
    isLatest: false,
  },
  {
    id: 'bulletin-3',
    title: 'Sabbath Bulletin — 12th December 2026',
    date: '12th December 2026',
    thumbnail: '/newlife church.jpeg',
    downloadUrl: '/bulletins/2026-12-12-sabbath-bulletin.pdf',
    fileName: 'Newlife-SDA-Bulletin-12-Dec-2026.pdf',
    isLatest: false,
  },
  {
    id: 'bulletin-4',
    title: 'Sabbath Bulletin — 5th December 2026',
    date: '5th December 2026',
    thumbnail: '/nyangolo.png',
    downloadUrl: '/bulletins/2026-12-05-sabbath-bulletin.pdf',
    fileName: 'Newlife-SDA-Bulletin-05-Dec-2026.pdf',
    isLatest: false,
  },
];

const PRAYER_CELL_NAMES = [
  'Bethel Cell',
  'Zion Cell',
  'Moriah Cell',
  'Hermon Cell',
  'Carmel Cell',
  'Sharon Cell',
  'Gilead Cell',
  'Canaan Cell',
  'Goshen Cell',
  'Salem Cell',
  'Ephraim Cell',
  'Judea Cell',
  'Galilee Cell',
  'Nazareth Cell',
  'Bethany Cell',
  'Olivet Cell',
  'Tabor Cell',
  'Sinai Cell',
  'Beersheba Cell',
  'Peniel Cell',
  'Nebo Cell',
  'Pisgah Cell',
  'Kedesh Cell',
  'Hebron Cell',
  'Shiloh Cell',
  'Mizpah Cell',
  'Gilgal Cell',
  'Engedi Cell',
  'Emmaus Cell',
  'Marana Cell',
];

const PRAYER_CELL_LEADERS = [
  'Elder Peter Kamau',
  'Deaconess Grace Wanjiku',
  'Elder Samuel Ochieng',
  'Sister Mary Njeri',
  'Brother Joseph Mutua',
  'Deaconess Esther Moraa',
  'Elder David Kiprop',
  'Sister Faith Achieng',
  'Brother Daniel Mwangi',
  'Deaconess Ruth Nyambura',
  'Elder Paul Otieno',
  'Sister Naomi Chebet',
  'Brother Stephen Maina',
  'Deaconess Lydia Karanja',
  'Elder James Wambua',
  'Sister Rachel Adhiambo',
  'Brother Timothy Njoroge',
  'Deaconess Tabitha Mutisya',
  'Elder Moses Kariuki',
  'Sister Beatrice Atieno',
  'Brother Caleb Kibet',
  'Deaconess Sarah Muthoni',
  'Elder John Onyango',
  'Sister Rebecca Wangari',
  'Brother Philip Kiplagat',
  'Deaconess Martha Nekesa',
  'Elder Simon Githuku',
  'Sister Deborah Akinyi',
  'Brother Mark Kimani',
  'Deaconess Hannah Cherono',
];

const DEFAULT_PRAYER_CELLS = Array.from({ length: 30 }, (_, i) => ({
  id: `cell-${i + 1}`,
  number: String(i + 1).padStart(2, '0'),
  name: PRAYER_CELL_NAMES[i],
  leader: PRAYER_CELL_LEADERS[i],
}));

const CELLS_PER_PAGE = 10;

const DEFAULT_EVENTS = [
  {
    id: 'event-1',
    month: 'DEC',
    day: '26',
    weekday: 'Sat',
    title: 'Sabbath Worship & Year-End Thanksgiving',
    time: '8:30 AM – 12:30 PM',
    location: 'Main Sanctuary, Newlife SDA Church',
  },
  {
    id: 'event-2',
    month: 'DEC',
    day: '31',
    weekday: 'Thu',
    title: 'New Year Crossover Service',
    time: '9:00 PM – 1:00 AM',
    location: 'Main Sanctuary, Nairobi',
  },
  {
    id: 'event-3',
    month: 'JAN',
    day: '02',
    weekday: 'Sat',
    title: 'First Sabbath Prayer & Fasting',
    time: '8:45 AM – 3:00 PM',
    location: 'Main Sanctuary & Prayer Cells',
  },
  {
    id: 'event-4',
    month: 'JAN',
    day: '09',
    weekday: 'Sat',
    title: 'Clerk Desk Membership & Transfer Clinic',
    time: '1:30 PM – 3:30 PM',
    location: 'Church Clerk Office',
  },
];

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  {
    label: 'Our Services',
    href: '#services',
    children: SERVICE_CARDS.map((card) => ({
      label: card.title,
      href: card.href,
    })),
  },
  {
    label: 'About',
    to: '/who-we-are',
    children: [
      { label: 'Who We Are', to: '/who-we-are' },
      { label: 'Leadership', to: '/leadership' },
    ],
  },
  { label: 'Bulletins', to: '/bulletins' },
  { label: 'Events', to: '/events' },
  { label: 'Prayer Cells', to: '/prayer-cells' },
];

const HERO_SLIDES = [
  {
    id: 'services',
    title: 'Serving You With Clarity & Care.',
    description: 'Access our services in one click',
    primaryCta: { label: 'Our Services', href: '#services' },
  },
  {
    id: 'bulletins-events',
    title: 'Weekly Bulletins & Church Events.',
    description: 'Access Sabbath bulletins and upcoming events.',
    primaryCta: { label: 'View Bulletins', to: '/bulletins' },
  },
  {
    id: 'prayer-cells',
    title: 'Grow. Serve. Belong.',
    description: 'Join a prayer cell, serve in ministry, and connect with fellow members.',
    primaryCta: { label: 'Explore Prayer Cells', to: '/prayer-cells' },
  },
];

const LandingPage = ({
  bulletins = DEFAULT_BULLETINS,
  prayerCells = DEFAULT_PRAYER_CELLS,
  events = DEFAULT_EVENTS,
  onJoinPrayerCell,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDesktopDropdown, setOpenDesktopDropdown] = useState(null);
  const [openMobileDropdown, setOpenMobileDropdown] = useState(null);
  const [activeSection, setActiveSection] = useState('/');
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  const [cellSearch, setCellSearch] = useState('');
  const [cellPage, setCellPage] = useState(0);
  const [joinedCellIds, setJoinedCellIds] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [joinForm, setJoinForm] = useState({
    fullName: '',
    phone: '',
    email: '',
  });
  const [joinSubmitted, setJoinSubmitted] = useState(false);

  const [showAllEvents, setShowAllEvents] = useState(false);

  const visibleBulletins = (bulletins && bulletins.length > 0 ? bulletins : DEFAULT_BULLETINS).slice(
    0,
    4
  );

  const allCells = prayerCells && prayerCells.length > 0 ? prayerCells : DEFAULT_PRAYER_CELLS;

  const matchingCells = useMemo(() => {
    const q = cellSearch.trim().toLowerCase();
    if (!q) return allCells;
    return allCells.filter(
      (cell) =>
        cell.name.toLowerCase().includes(q) ||
        cell.leader.toLowerCase().includes(q) ||
        String(cell.number).includes(q)
    );
  }, [allCells, cellSearch]);

  const totalCellPages = Math.max(1, Math.ceil(matchingCells.length / CELLS_PER_PAGE));
  const safeCellPage = Math.min(cellPage, totalCellPages - 1);

  const paginatedCells = useMemo(() => {
    const start = safeCellPage * CELLS_PER_PAGE;
    return matchingCells.slice(start, start + CELLS_PER_PAGE);
  }, [matchingCells, safeCellPage]);

  const allEvents = events && events.length > 0 ? events : DEFAULT_EVENTS;
  const visibleEvents = showAllEvents ? allEvents : allEvents.slice(0, 4);

  useEffect(() => {
    document.title = 'Newlife SDA Church — Clerk Desk';
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (heroPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroPaused]);

  const handleAnchorScroll = (href) => {
    const isServiceTarget = href.startsWith('#service-');
    setActiveSection(isServiceTarget ? '#services' : href);
    setMobileMenuOpen(false);
    setOpenDesktopDropdown(null);
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openJoinModal = (cell) => {
    setSelectedCell(cell);
    setJoinSubmitted(false);
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCell) return;

    if (onJoinPrayerCell) {
      await onJoinPrayerCell({
        cellId: selectedCell.id,
        cellName: selectedCell.name,
        leader: selectedCell.leader,
        ...joinForm,
      });
    }

    setJoinedCellIds((prev) => (prev.includes(selectedCell.id) ? prev : [...prev, selectedCell.id]));
    setJoinSubmitted(true);
    setJoinForm({ fullName: '', phone: '', email: '' });
  };

  const currentSlide = HERO_SLIDES[activeSlide];

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-slate-900 font-['Plus_Jakarta_Sans',sans-serif] antialiased pt-[88px] lg:pt-[96px]">
      {/* SECTION A: FROZEN TOP NAVIGATION BAR */}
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
              onClick={() => setActiveSection('/')}
              className="flex items-center shrink-0 focus:outline-none py-1 active:scale-[0.98] transition h-full"
            >
              <img
                src="/newlife2.jpeg"
                alt="Newlife SDA Church Clerk Desk"
                className="max-h-36 sm:max-h-30 lg:max-h-24 w-auto object-contain mix-blend-multiply"
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-3 xl:gap-5">
              {NAV_LINKS.map((link) => {
                const isActive = activeSection === (link.to || link.href);
                const linkClasses = `relative px-3 py-2.5 text-[16px] xl:text-[17px] font-semibold rounded-xl transition-all duration-200 whitespace-nowrap active:scale-[0.97] ${
                  isActive
                    ? 'text-emerald-800 bg-emerald-100/80 shadow-xs ring-1 ring-emerald-600/20 after:content-[""] after:absolute after:left-3 after:right-3 after:-bottom-1 after:h-0.5 after:bg-emerald-700 after:rounded-full'
                    : 'text-slate-700 hover:text-emerald-800 hover:bg-emerald-50/90 hover:-translate-y-0.5'
                }`;

                if (link.children) {
                  const isDropdownOpen = openDesktopDropdown === link.label;
                  return (
                    <div
                      key={link.label}
                      className="relative"
                      onMouseEnter={() => setOpenDesktopDropdown(link.label)}
                      onMouseLeave={() => setOpenDesktopDropdown(null)}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (link.href) {
                            handleAnchorScroll(link.href);
                          } else {
                            setOpenDesktopDropdown((prev) =>
                              prev === link.label ? null : link.label
                            );
                          }
                        }}
                        className={`flex items-center gap-1.5 cursor-pointer ${linkClasses}`}
                      >
                        <span>{link.label}</span>
                        <ChevronDown
                          size={17}
                          className={`transition-transform duration-200 ${
                            isDropdownOpen ? 'rotate-180 text-emerald-700' : ''
                          }`}
                        />
                      </button>

                      {isDropdownOpen && (
                        <div className="absolute left-0 top-full pt-2 w-60 z-50">
                          <div className="bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 overflow-hidden">
                            {link.children.map((child) =>
                              child.to ? (
                                <Link
                                  key={child.label}
                                  to={child.to}
                                  onClick={() => setOpenDesktopDropdown(null)}
                                  className="block px-4 py-2.5 text-[15px] font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                                >
                                  {child.label}
                                </Link>
                              ) : (
                                <a
                                  key={child.label}
                                  href={child.href}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleAnchorScroll(child.href);
                                  }}
                                  className="block px-4 py-2.5 text-[15px] font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                                >
                                  {child.label}
                                </a>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => setActiveSection(link.to)}
                    className={linkClasses}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden lg:flex items-center shrink-0">
              <Link
                to="/login"
                className="flex items-center gap-2 px-7 py-3.5 rounded-full bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-base font-semibold transition shadow-xs whitespace-nowrap"
              >
                <span>Staff Portal</span>
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="flex lg:hidden items-center gap-2.5">
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <span>Staff Portal</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-emerald-50 hover:border-emerald-300 active:scale-[0.97] transition cursor-pointer"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-[#FDFBF7] shadow-lg">
            <div className="px-4 py-4 space-y-1">
              {NAV_LINKS.map((link) => {
                if (link.children) {
                  const isOpen = openMobileDropdown === link.label;
                  return (
                    <div key={link.label} className="rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMobileDropdown((prev) => (prev === link.label ? null : link.label))
                        }
                        className="w-full flex items-center justify-between px-4 py-3 text-base font-semibold text-slate-800 hover:bg-emerald-50/70 rounded-xl transition cursor-pointer"
                      >
                        <span>{link.label}</span>
                        <ChevronDown
                          size={18}
                          className={`transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="pl-6 pr-2 pb-2 space-y-1">
                          {link.children.map((child) =>
                            child.to ? (
                              <Link
                                key={child.label}
                                to={child.to}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block px-3 py-2 text-[15px] font-medium text-slate-600 hover:text-emerald-700 hover:bg-white rounded-lg transition"
                              >
                                {child.label}
                              </Link>
                            ) : (
                              <a
                                key={child.label}
                                href={child.href}
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleAnchorScroll(child.href);
                                }}
                                className="block px-3 py-2 text-[15px] font-medium text-slate-600 hover:text-emerald-700 hover:bg-white rounded-lg transition"
                              >
                                {child.label}
                              </a>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => {
                      setActiveSection(link.to);
                      setMobileMenuOpen(false);
                    }}
                    className={`block px-4 py-3 text-base font-semibold rounded-xl transition ${
                      activeSection === link.to
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <div className="pt-3 mt-3 border-t border-slate-200">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-700 text-white text-base font-semibold hover:bg-emerald-800 transition"
                >
                  <span>Staff Portal</span>
                  <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* SECTION B: HERO CAROUSEL */}
      <section
        id="home"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative w-full min-h-[540px] sm:min-h-[600px] lg:min-h-[660px] flex items-center overflow-hidden bg-slate-950 scroll-mt-24"
      >
        <img
          src={encodeURI('/newlife church.jpeg')}
          alt="Newlife SDA Church, Nairobi sanctuary exterior"
          className="absolute inset-0 h-full w-full object-cover object-center scale-[1.01]"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-emerald-950/45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-slate-950/30"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 xl:px-12 py-16 sm:py-24">
          <div key={currentSlide.id} className="max-w-2xl space-y-6">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08] drop-shadow-sm">
              {currentSlide.title}
            </h1>

            <p className="text-base sm:text-lg lg:text-xl text-slate-100 leading-relaxed max-w-xl drop-shadow-xs">
              {currentSlide.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {currentSlide.primaryCta.to ? (
                <Link
                  to={currentSlide.primaryCta.to}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-base font-semibold shadow-lg shadow-emerald-950/50 transition"
                >
                  <span>{currentSlide.primaryCta.label}</span>
                  <ArrowRight size={19} />
                </Link>
              ) : (
                <a
                  href={currentSlide.primaryCta.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchorScroll(currentSlide.primaryCta.href);
                  }}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-base font-semibold shadow-lg shadow-emerald-950/50 transition"
                >
                  <span>{currentSlide.primaryCta.label}</span>
                  <ArrowRight size={19} />
                </a>
              )}
            </div>
          </div>

          <div className="mt-10 flex items-center justify-between gap-4 max-w-2xl">
            <div className="flex items-center gap-2.5" role="tablist" aria-label="Hero highlights">
              {HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSlide}
                  aria-label={`Slide ${idx + 1}: ${slide.title}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === activeSlide
                      ? 'w-9 bg-emerald-400'
                      : 'w-2.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous hero slide"
                onClick={() =>
                  setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                }
                className="p-2.5 rounded-full bg-slate-950/65 hover:bg-slate-900 border border-white/25 text-white transition cursor-pointer"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next hero slide"
                onClick={() => setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
                className="p-2.5 rounded-full bg-slate-950/65 hover:bg-slate-900 border border-white/25 text-white transition cursor-pointer"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C: CLERK DESK WELCOME */}
      <section
        id="clerk-desk"
        className="w-full bg-[#FDFBF7] py-16 sm:py-24 border-y border-slate-200/80 scroll-mt-24"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-md">
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src="/nyangolo.png"
                    alt="Isaac Nyangolo, Church Clerk at Newlife SDA Church Nairobi"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-3 text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-red-600">
                <span className="h-[2px] w-7 bg-red-600 shrink-0" />
                <span>Welcome to Newlife SDA Church Clerk Desk</span>
              </div>

              <h2 className="font-serif text-4xl sm:text-5xl lg:text-[50px] font-bold tracking-tight text-slate-900 leading-[1.12]">
                Faithful Records, Orderly Governance
              </h2>

              <div className="space-y-4 text-lg sm:text-xl text-slate-600 leading-relaxed">
                <p>
                  We safeguard the church's official membership records, process transfers,
                  and record voted actions for church board and business meetings with accuracy and
                  confidentiality.
                </p>
                <p>
                  Working alongside pastors, elders, and the conference, the Clerk Desk supports
                  timely reporting, member correspondence, and redemptive membership care.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/80 max-w-sm">
                <p className="font-serif text-xl font-bold text-slate-900">Isaac Nyangolo</p>
                <p className="text-base font-medium text-slate-500">Church Clerk</p>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  to="/who-we-are"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-base font-semibold transition shadow-xs"
                >
                  <span>Who We Are</span>
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/leadership"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-base font-semibold transition"
                >
                  <span>Leadership</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION D: OUR SERVICES */}
      <section
        id="services"
        className="w-full bg-[#F4F5F7] py-16 sm:py-24 border-b border-slate-200/80 scroll-mt-24"
      >
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 xl:px-10">
          <div className="border-b border-slate-200 pb-6 text-center">
            <h2 className="mt-2 font-serif text-4xl sm:text-5xl font-bold tracking-tight text-orange-600">
              Our Services
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {SERVICE_CARDS.map((card) => (
              <a
                key={card.id}
                id={card.id}
                href={card.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleAnchorScroll(card.href);
                }}
                className="group scroll-mt-28 flex flex-col justify-center rounded-2xl bg-[#FDFBF7] border border-slate-200/90 px-5 py-7 sm:px-7 sm:py-9 shadow-xs hover:border-emerald-600/60 hover:shadow-md transition-all duration-200"
              >
                <div className="space-y-3">
                  <h3 className="font-serif text-xl sm:text-2xl lg:text-[26px] font-bold text-slate-900 group-hover:text-emerald-800 transition-colors leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-sm sm:text-base lg:text-[17px] text-slate-600 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION E: WEEKLY BULLETINS */}
      <section
        id="bulletins"
        className="w-full bg-[#FDFBF7] py-16 sm:py-24 border-b border-slate-200/80 scroll-mt-24"
      >
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 xl:px-10">
          <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="text-center sm:text-left">
              <h2 className="mt-2 font-serif text-4xl sm:text-5xl font-bold tracking-tight text-emerald-700">
                Weekly Bulletins
              </h2>
            </div>
            <Link
              to="/bulletins"
              className="self-center sm:self-auto inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <span>All bulletins</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {visibleBulletins.map((bulletin, idx) => {
              const isLatest = Boolean(bulletin.isLatest) || idx === 0;
              return (
                <article
                  key={bulletin.id}
                  className="group flex flex-col justify-between rounded-2xl bg-[#F4F5F7] border border-slate-200/90 overflow-hidden shadow-xs hover:border-emerald-600/60 hover:shadow-md transition-all duration-200"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200">
                      <img
                        src={encodeURI(bulletin.thumbnail || '/newlife church.jpeg')}
                        alt={bulletin.title}
                        className="h-full w-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      {isLatest && (
                        <span className="absolute top-3 left-3 rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-xs">
                          Latest
                        </span>
                      )}
                    </div>

                    <div className="p-4 sm:p-6 space-y-2 text-center">
                      <div className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600">
                        <Calendar size={15} className="text-emerald-700 shrink-0" />
                        <span>{bulletin.date}</span>
                      </div>
                      <h3 className="font-serif text-base sm:text-lg lg:text-xl font-bold text-slate-900 leading-snug">
                        {bulletin.title}
                      </h3>
                    </div>
                  </div>

                  <div className="px-4 pb-5 sm:px-6 sm:pb-6">
                    <a
                      href={bulletin.downloadUrl}
                      download={bulletin.fileName || true}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-emerald-700 text-slate-800 hover:text-white border border-slate-300 hover:border-emerald-700 px-4 py-2.5 text-sm font-semibold transition-colors"
                    >
                      <Download size={16} />
                      <span>Download</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION F: PRAYER CELLS */}
      <section
        id="prayer-cells"
        className="w-full bg-[#F4F5F7] py-16 sm:py-24 border-b border-slate-200/80 scroll-mt-24"
      >
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 xl:px-10">
          <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="text-center sm:text-left">
              <h2 className="mt-2 font-serif text-4xl sm:text-5xl font-bold tracking-tight text-red-600">
                Prayer Cells
              </h2>
            </div>
            <Link
              to="/prayer-cells"
              className="self-center sm:self-auto inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <span>Full directory</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={cellSearch}
                onChange={(e) => {
                  setCellSearch(e.target.value);
                  setCellPage(0);
                }}
                placeholder="Search prayer cell or leader..."
                className="w-full rounded-full bg-[#FDFBF7] border border-slate-300 pl-11 pr-4 py-2.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Prayer cell pages">
                {Array.from({ length: totalCellPages }, (_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeCellPage}
                    aria-label={`Prayer cells page ${idx + 1}`}
                    onClick={() => setCellPage(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === safeCellPage
                        ? 'w-8 bg-emerald-700'
                        : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous 10 prayer cells"
                  disabled={safeCellPage === 0}
                  onClick={() => setCellPage((prev) => Math.max(0, prev - 1))}
                  className="p-2.5 rounded-full bg-[#FDFBF7] hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none border border-slate-300 text-slate-800 transition cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Next 10 prayer cells"
                  disabled={safeCellPage >= totalCellPages - 1}
                  onClick={() => setCellPage((prev) => Math.min(totalCellPages - 1, prev + 1))}
                  className="p-2.5 rounded-full bg-[#FDFBF7] hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none border border-slate-300 text-slate-800 transition cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
            {paginatedCells.map((cell) => {
              const isJoined = joinedCellIds.includes(cell.id);
              return (
                <article
                  key={cell.id}
                  className="flex flex-col justify-between min-h-[210px] rounded-2xl bg-[#FDFBF7] border border-slate-200/90 p-5 sm:p-6 shadow-xs hover:border-emerald-600/60 hover:shadow-md transition-all duration-200"
                >
                  <div className="space-y-2.5">
                    <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-0.5 text-xs font-bold text-emerald-800">
                      Cell {cell.number}
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                      {cell.name}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-snug">
                      <span className="font-semibold text-slate-800">Leader:</span> {cell.leader}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => openJoinModal(cell)}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                        isJoined
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {isJoined ? <Check size={16} /> : <UserPlus size={16} />}
                      <span>{isJoined ? 'Joined' : 'Join'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION G: UPCOMING EVENTS */}
      <section
        id="events"
        className="w-full bg-[#FDFBF7] py-16 sm:py-24 scroll-mt-24"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-red-600">
                <span className="h-[2px] w-7 bg-red-600 shrink-0" />
                <span>What's On</span>
              </div>
              <h2 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
                Upcoming events
              </h2>
              <p className="text-base sm:text-lg text-slate-600">
                Gatherings, services, and church moments you will not want to miss.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <span>All events page</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {visibleEvents.map((ev) => (
              <article
                key={ev.id}
                className="flex items-center gap-5 rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-xs hover:border-slate-300 hover:shadow-sm transition"
              >
                <div className="w-[72px] shrink-0 rounded-xl overflow-hidden border border-slate-200 text-center">
                  <div className="bg-red-600 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    {ev.month}
                  </div>
                  <div className="bg-slate-50 py-2">
                    <div className="font-serif text-2xl font-bold leading-none text-slate-900">
                      {ev.day}
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-500">{ev.weekday}</div>
                  </div>
                </div>

                <div className="min-w-0 space-y-1.5">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                    {ev.title}
                  </h3>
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

          {allEvents.length > 4 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllEvents((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition cursor-pointer"
              >
                <span>{showAllEvents ? 'Show fewer' : 'All events'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* SECTION H: DARK FOOTER */}
      <footer className="w-full bg-slate-950 text-slate-300 border-t border-slate-800/80">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12 py-14 sm:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-4">
              <div className="inline-flex items-center gap-3 rounded-xl bg-[#FDFBF7] px-3 py-2">
                <img
                  src="/newlife2.jpeg"
                  alt="Newlife SDA Church Clerk Desk"
                  className="h-10 w-auto object-contain mix-blend-multiply"
                />
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                Newlife SDA Church Clerk Desk — safeguarding membership records, facilitating
                transfers, publishing Sabbath bulletins, and connecting fellowship cells.
              </p>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Pages</h3>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/" className="hover:text-emerald-400 transition-colors">Home</Link></li>
                <li><Link to="/who-we-are" className="hover:text-emerald-400 transition-colors">Who We Are</Link></li>
                <li><Link to="/leadership" className="hover:text-emerald-400 transition-colors">Leadership</Link></li>
                <li><Link to="/bulletins" className="hover:text-emerald-400 transition-colors">Bulletins</Link></li>
                <li><Link to="/events" className="hover:text-emerald-400 transition-colors">Events</Link></li>
                <li><Link to="/prayer-cells" className="hover:text-emerald-400 transition-colors">Prayer Cells</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Clerk Services</h3>
              <ul className="space-y-2.5 text-sm">
                {SERVICE_CARDS.map((card) => (
                  <li key={card.id}>
                    <a
                      href={card.href}
                      onClick={(e) => {
                        e.preventDefault();
                        handleAnchorScroll(card.href);
                      }}
                      className="hover:text-emerald-400 transition-colors"
                    >
                      {card.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Clerk Desk</h3>
              <ul className="space-y-2.5 text-sm text-slate-400">
                <li className="flex items-start gap-2.5">
                  <MapPin size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>Newlife SDA Church, Nairobi, Kenya</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail size={16} className="text-emerald-400 shrink-0" />
                  <span>clerk@newlifesda.org</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone size={16} className="text-emerald-400 shrink-0" />
                  <span>+254 700 000 000</span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition"
                >
                  <span>Staff Portal</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-slate-800/90 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} Newlife SDA Church — Clerk Desk. All rights reserved.</p>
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
                  Cell {selectedCell.number}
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
                    className="flex-1 rounded-full bg-emerald-700 hover:bg-emerald-800 py-2.5 text-sm font-semibold text-white cursor-pointer"
                  >
                    Confirm Join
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

export default LandingPage;