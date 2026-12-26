import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  X,
  ArrowRight,
  ChevronDown,
  FileCheck2,
  ArrowLeftRight,
  ClipboardList,
  ShieldCheck,
  HeartHandshake,
  Building2,
  MapPin,
  Mail,
  Phone,
} from 'lucide-react';

const CORE_FUNCTIONS = [
  {
    title: 'Membership Registers',
    description:
      'Maintain accurate, up-to-date active, transferred, and historical membership rolls with strict confidentiality.',
    icon: FileCheck2,
  },
  {
    title: 'Transfers & Ceremonies',
    description:
      'Coordinate incoming and outgoing membership transfers, baptismal records, child dedications, and wedding notifications.',
    icon: ArrowLeftRight,
  },
  {
    title: 'Board & Business Minutes',
    description:
      'Document agendas, attendance, motions, and voted actions for church board and business sessions.',
    icon: ClipboardList,
  },
  {
    title: 'Conference Reporting',
    description:
      'Compile quarterly and annual statistical returns on schedule for district and conference alignment.',
    icon: Building2,
  },
  {
    title: 'Governance & Compliance',
    description:
      'Safeguard official correspondence, certificates, and archival records in harmony with church policy.',
    icon: ShieldCheck,
  },
  {
    title: 'Redemptive Member Care',
    description:
      'Partner with pastors, elders, and prayer cell leaders to support timely visitation and member follow-up.',
    icon: HeartHandshake,
  },
];

const NAV_LINKS = [
  { label: 'Home', to: '/' },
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

const WhoWeAre = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    document.title = 'Who We Are — Newlife SDA Church Clerk Desk';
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
                const isActive = link.to === '/who-we-are';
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
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100"
              >
                Home
              </Link>
              <Link
                to="/who-we-are"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-base font-semibold rounded-xl text-emerald-800 bg-emerald-50"
              >
                Who We Are
              </Link>
              <Link
                to="/leadership"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100"
              >
                Leadership
              </Link>
              <Link
                to="/bulletins"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100"
              >
                Bulletins
              </Link>
              <Link
                to="/events"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100"
              >
                Events
              </Link>
              <Link
                to="/prayer-cells"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-base font-semibold rounded-xl text-slate-800 hover:bg-slate-100"
              >
                Prayer Cells
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1">
        {/* Hero / Intro */}
        <section className="w-full bg-[#FDFBF7] border-b border-slate-200/80 py-14 sm:py-20">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="flex items-center gap-3 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-red-600">
                  <span className="h-[2px] w-7 bg-red-600 shrink-0" />
                  <span>About the Clerk Department</span>
                </div>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.1]">
                  Who We Are
                </h1>
                <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl">
                  The Clerk Department at Newlife SDA Church serves as the administrative memory of
                  the congregation—preserving faithful membership records, documenting board
                  decisions, and guiding members smoothly through life milestones.
                </p>
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    to="/leadership"
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 px-6 py-3 text-sm sm:text-base font-semibold text-white transition"
                  >
                    <span>View Leadership Structure</span>
                    <ArrowRight size={18} />
                  </Link>
                  <Link
                    to="/#services"
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 px-6 py-3 text-sm sm:text-base font-semibold text-slate-800 transition"
                  >
                    <span>Explore Services</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl overflow-hidden border border-slate-200/90 bg-white shadow-sm">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <img
                      src="/nyangolo.png"
                      alt="Church Clerk office representation at Newlife SDA Church"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Responsibilities */}
        <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-12 py-14 sm:py-20">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900">
              What We Do as the Clerk Department
            </h2>
            <p className="text-base sm:text-lg text-slate-600">
              Every record is handled with accuracy, discretion, and pastoral care.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CORE_FUNCTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-2xl bg-[#FDFBF7] border border-slate-200/90 p-7 shadow-xs hover:border-emerald-600/50 hover:shadow-sm transition space-y-3"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700">
                    <Icon size={22} />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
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

export default WhoWeAre;