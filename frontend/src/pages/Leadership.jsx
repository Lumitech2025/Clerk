import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  X,
  ArrowRight,
  ChevronDown,
  MapPin,
  Mail,
  Phone,
} from 'lucide-react';

const PASTORAL_TEAM = {
  left: { role: 'Associate Pastor', name: 'Pr. Elvis Onyango' },
  center: { role: 'Senior Pastor', name: 'Pr. Gerald Mochoge' },
  right: { role: 'Associate Pastor', name: 'Pr. Polycarp Nyangau' },
};

const CLERK = {
  role: 'Clerk',
  name: 'Isaac Nyangolo',
};

const CLERK_TEAM = [
  { id: 'naomi', role: 'Assistant', name: 'Naomi Mayaka' },
  { id: 'collins', role: 'Assistant', name: 'Collins Mwiti' },
  { id: 'mercy', role: '', name: 'Mercy Kwamboka' },
  { id: 'mitchell', role: '', name: 'Mitchell Mirena' },
];

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  {
    label: 'About',
    to: '/leadership',
    children: [
      { label: 'Who We Are', to: '/who-we-are' },
      { label: 'Leadership', to: '/leadership' },
    ],
  },
  { label: 'Bulletins', to: '/bulletins' },
  { label: 'Events', to: '/events' },
  { label: 'Prayer Cells', to: '/prayer-cells' },
];

const Leadership = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    document.title = 'Leadership — Newlife SDA Church Clerk Desk';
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
                const isActive = link.to === '/leadership';
                if (link.children) {
                  return (
                    <div
                      key={link.label}
                      className="relative"
                      onMouseEnter={() => setAboutDropdownOpen(true)}
                      onMouseLeave={() => setAboutDropdownOpen(false)}
                    >
                      <button
                        type="button"
                        onClick={() => setAboutDropdownOpen((prev) => !prev)}
                        className={`flex items-center gap-1.5 px-3 py-2.5 text-[16px] xl:text-[17px] font-semibold rounded-xl transition-all cursor-pointer ${
                          isActive
                            ? 'text-emerald-800 bg-emerald-100/80 shadow-xs ring-1 ring-emerald-600/20'
                            : 'text-slate-700 hover:text-emerald-800 hover:bg-emerald-50/90'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ChevronDown
                          size={17}
                          className={`transition-transform ${aboutDropdownOpen ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {aboutDropdownOpen && (
                        <div className="absolute left-0 top-full pt-2 w-52 z-50">
                          <div className="bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 overflow-hidden">
                            {link.children.map((child) => (
                              <Link
                                key={child.label}
                                to={child.to}
                                onClick={() => setAboutDropdownOpen(false)}
                                className="block px-4 py-2.5 text-[15px] font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                              >
                                {child.label}
                              </Link>
                            ))}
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
                    className="relative px-3 py-2.5 text-[16px] xl:text-[17px] font-semibold rounded-xl text-slate-700 hover:text-emerald-800 hover:bg-emerald-50/90 transition-all whitespace-nowrap"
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
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100">Home</Link>
              <Link to="/who-we-are" onClick={() => setMobileMenuOpen(false)} className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100">Who We Are</Link>
              <Link to="/leadership" onClick={() => setMobileMenuOpen(false)} className="block px-4 py-3 text-base font-semibold rounded-xl text-emerald-800 bg-emerald-50">Leadership</Link>
              <Link to="/bulletins" onClick={() => setMobileMenuOpen(false)} className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100">Bulletins</Link>
              <Link to="/events" onClick={() => setMobileMenuOpen(false)} className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100">Events</Link>
              <Link to="/prayer-cells" onClick={() => setMobileMenuOpen(false)} className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100">Prayer Cells</Link>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12 py-12 sm:py-16">
        <div className="border-b border-slate-200 pb-8 text-center">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-red-600">
            <span className="h-[2px] w-7 bg-red-600 shrink-0" />
            <span>Organizational Structure</span>
          </div>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900">
            Leadership
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Pastoral leadership and the Clerk Department reporting structure.
          </p>
        </div>

        {/* HIERARCHICAL ORG CHART (NO PHOTOS) */}
        <section className="mt-12 rounded-2xl bg-[#FDFBF7] border border-slate-200/90 p-6 sm:p-10 lg:p-14 shadow-xs">
          <div className="flex flex-col items-center">
            {/* LEVEL 1: ASSOCIATE PASTOR — SENIOR PASTOR — ASSOCIATE PASTOR */}
            <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-4 lg:gap-0">
              {/* Left Associate Pastor */}
              <div className="rounded-2xl bg-white border-2 border-slate-300 px-6 py-5 text-center shadow-xs">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  {PASTORAL_TEAM.left.role}
                </p>
                <h2 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-slate-900">
                  {PASTORAL_TEAM.left.name}
                </h2>
              </div>

              {/* Horizontal connector */}
              <div className="hidden lg:block w-10 h-0.5 bg-slate-400" aria-hidden="true" />

              {/* Center Senior Pastor */}
              <div className="rounded-2xl bg-slate-900 border-2 border-slate-900 px-6 py-6 text-center text-white shadow-md">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-400">
                  {PASTORAL_TEAM.center.role}
                </p>
                <h2 className="mt-1.5 font-serif text-2xl sm:text-[26px] font-bold">
                  {PASTORAL_TEAM.center.name}
                </h2>
              </div>

              {/* Horizontal connector */}
              <div className="hidden lg:block w-10 h-0.5 bg-slate-400" aria-hidden="true" />

              {/* Right Associate Pastor */}
              <div className="rounded-2xl bg-white border-2 border-slate-300 px-6 py-5 text-center shadow-xs">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  {PASTORAL_TEAM.right.role}
                </p>
                <h2 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-slate-900">
                  {PASTORAL_TEAM.right.name}
                </h2>
              </div>
            </div>

            {/* Vertical Connector: Senior Pastor -> Clerk */}
            <div className="flex flex-col items-center" aria-hidden="true">
              <div className="h-10 w-0.5 bg-slate-400" />
            </div>

            {/* LEVEL 2: CLERK */}
            <div className="w-full max-w-xs sm:max-w-sm rounded-2xl bg-white border-2 border-emerald-700 px-7 py-5 text-center shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                {CLERK.role}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-slate-900">
                {CLERK.name}
              </h3>
            </div>

            {/* Branching Connectors: Clerk -> 4 Team Members */}
            <div className="hidden md:flex flex-col items-center w-full max-w-5xl" aria-hidden="true">
              <div className="h-8 w-0.5 bg-slate-400" />
              <div className="h-0.5 w-3/4 bg-slate-400" />
              <div className="grid grid-cols-4 w-full">
                {CLERK_TEAM.map((member) => (
                  <div key={member.id} className="flex flex-col items-center">
                    <div className="h-7 w-0.5 bg-slate-400" />
                    <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-slate-500" />
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Vertical Connector */}
            <div className="flex flex-col items-center md:hidden" aria-hidden="true">
              <div className="h-7 w-0.5 bg-slate-400" />
              <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-slate-500" />
            </div>

            {/* LEVEL 3: 4 REPORTING MEMBERS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 w-full max-w-5xl mt-1 md:mt-0">
              {CLERK_TEAM.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col items-center justify-center rounded-2xl bg-[#F4F5F7] border-2 border-slate-300 px-5 py-6 text-center shadow-xs hover:border-emerald-600/60 transition"
                >
                  {member.role && (
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-600 mb-1.5">
                      {member.role}
                    </p>
                  )}
                  <h4 className="font-serif text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    {member.name}
                  </h4>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-10 flex justify-center">
          <Link
            to="/who-we-are"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 px-7 py-3 text-sm font-semibold text-slate-900 transition"
          >
            <span>Read About Who We Are</span>
            <ArrowRight size={16} />
          </Link>
        </div>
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
                Newlife SDA Church Clerk Desk — faithful records, transfers, bulletins, and care.
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Pages</h3>
              <ul className="space-y-2">
                <li><Link to="/" className="hover:text-emerald-400">Home</Link></li>
                <li><Link to="/who-we-are" className="hover:text-emerald-400">Who We Are</Link></li>
                <li><Link to="/leadership" className="hover:text-emerald-400">Leadership</Link></li>
                <li><Link to="/bulletins" className="hover:text-emerald-400">Bulletins</Link></li>
                <li><Link to="/events" className="hover:text-emerald-400">Events</Link></li>
                <li><Link to="/prayer-cells" className="hover:text-emerald-400">Prayer Cells</Link></li>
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

export default Leadership;