import React, { useState } from 'react';
import { 
  FaExchangeAlt, 
  FaBaby, 
  FaFileInvoice, 
  FaBookReader, 
  FaWater, 
  FaChartBar, 
  FaTimes, 
  FaDownload, 
  FaCheckCircle
} from 'react-icons/fa';

import TransferModule from './TransferModule';

// Background image import
import bgImage from '../../assets/newlife.jfif';

const MemberPortal = () => {
  const [activeModal, setActiveModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Form States
  const [childDedicationData, setChildDedicationData] = useState({
    parentNames: '',
    childFullName: '',
    dateOfBirth: '',
    contactPhone: '',
    preferredDate: ''
  });

  const [baptismData, setBaptismData] = useState({
    candidateName: '',
    phone: '',
    hasCompletedBibleStudies: 'YES',
    preferredDate: ''
  });

  // Bulletins List
  const bulletinsList = [
    { id: 1, title: 'Weekly Bulletin - Sabbath Oct 10, 2026', date: 'Oct 10, 2026', size: '2.4 MB' },
    { id: 2, title: 'Weekly Bulletin - Sabbath Oct 03, 2026', date: 'Oct 03, 2026', size: '2.1 MB' },
    { id: 3, title: 'Quarterly Stewardship Bulletin Q3', date: 'Sep 26, 2026', size: '4.8 MB' },
  ];

  // Business Meeting Minutes
  const meetingMinutesList = [
    { id: 1, title: 'Annual Church Business Meeting Minutes 2026', date: 'Jan 15, 2026', status: 'Voted & Approved' },
    { id: 2, title: 'Q2 Extraordinary Business Meeting Minutes', date: 'Jun 20, 2026', status: 'Voted & Approved' },
  ];

  const handleFormSubmit = (e, formName) => {
    e.preventDefault();
    setSubmitting(true);

    setTimeout(() => {
      setSubmitting(false);
      setSuccessMessage(`Your ${formName} request has been submitted to the Church Clerk desk!`);
      setTimeout(() => {
        setSuccessMessage('');
        setActiveModal(null);
      }, 2200);
    }, 1000);
  };

  // Card Configurations
  const portalCards = [
    {
      id: 'transfers',
      title: 'Transfer Requests',
      icon: FaExchangeAlt,
      badge: 'Self-Service',
      accentColor: 'border-blue-500/30 hover:border-blue-400',
      iconBg: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
      buttonBg: 'bg-blue-600 hover:bg-blue-500 text-white'
    },
    {
      id: 'child_dedication',
      title: 'Child Dedications',
      icon: FaBaby,
      badge: 'Ordinance',
      accentColor: 'border-pink-500/30 hover:border-pink-400',
      iconBg: 'bg-pink-500/20 text-pink-400 border border-pink-500/30',
      buttonBg: 'bg-pink-600 hover:bg-pink-500 text-white'
    },
    {
      id: 'bulletins',
      title: 'Church Bulletins',
      icon: FaFileInvoice,
      badge: 'Weekly',
      accentColor: 'border-emerald-500/30 hover:border-emerald-400',
      iconBg: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      buttonBg: 'bg-emerald-600 hover:bg-emerald-500 text-white'
    },
    {
      id: 'minutes',
      title: 'Business Minutes',
      icon: FaBookReader,
      badge: 'Official Records',
      accentColor: 'border-purple-500/30 hover:border-purple-400',
      iconBg: 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
      buttonBg: 'bg-purple-600 hover:bg-purple-500 text-white'
    },
    {
      id: 'baptisms',
      title: 'Baptism Applications',
      icon: FaWater,
      badge: 'Spiritual',
      accentColor: 'border-cyan-500/30 hover:border-cyan-400',
      iconBg: 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30',
      buttonBg: 'bg-cyan-600 hover:bg-cyan-500 text-white'
    },
    {
      id: 'reports',
      title: 'Departmental Reports',
      icon: FaChartBar,
      badge: 'Reports',
      accentColor: 'border-amber-500/30 hover:border-amber-400',
      iconBg: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      buttonBg: 'bg-amber-600 hover:bg-amber-500 text-white'
    }
  ];

  return (
    <div className="min-h-screen relative font-['Plus_Jakarta_Sans',sans-serif] bg-slate-950 text-slate-100 antialiased flex flex-col justify-between overflow-x-hidden">
      
      {/* BACKGROUND IMAGE OVERLAY */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
          style={{ backgroundImage: `url(${bgImage})` }}
        />
        <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]" />
      </div>

      {/* HEADER NAVBAR */}
      <header className="relative z-10 w-full border-b border-white/10 bg-slate-950/60 backdrop-blur-md px-3 sm:px-5 py-3.5">
        <div className="max-w-[98%] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black text-lg shadow">
              N
            </div>
            <div>
              <h1 className="text-base font-extrabold text-white tracking-tight leading-tight">
                NEWLIFE SDA CHURCH
              </h1>
              <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                Church Clerk Desk
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        
        {/* 6 CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 lg:gap-x-8 lg:gap-y-12">
          {portalCards.map((card) => {
            const IconComponent = card.icon;
            return (
              <div 
                key={card.id}
                onClick={() => setActiveModal(card.id)}
                className={`w-full max-w-[90%] md:max-w-[92%] lg:max-w-[90%] mx-auto bg-slate-900/25 hover:bg-slate-900/45 backdrop-blur-lg border ${card.accentColor} p-7 sm:p-8 lg:p-9 rounded-3xl shadow-2xl transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between group relative min-h-[270px]`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between mb-6">
                    <div className={`w-13 h-13 p-3 rounded-2xl ${card.iconBg} flex items-center justify-center text-xl shadow-md`}>
                      <IconComponent />
                    </div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-200 bg-white/10 border border-white/15 px-3 py-1 rounded-lg backdrop-blur-sm">
                      {card.badge}
                    </span>
                  </div>

                  {/* Card Title & Content */}
                  <h3 className="text-xl font-extrabold text-white tracking-tight group-hover:text-emerald-400 transition-colors drop-shadow-sm">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-200 font-medium mt-2 leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between" />
              </div>
            );
          })}
        </div>

      </main>

      {/* FOOTER */}
      <footer className="relative z-10 w-full border-t border-white/10 bg-slate-950/80 backdrop-blur-md px-4 py-3 text-center">
        <p className="text-[11px] font-semibold text-slate-300">
          © {new Date().getFullYear()} Newlife Seventh-day Adventist Church • Clerk Information System
        </p>
      </footer>

      {/* 1. SEPARATE TRANSFER MODULE MODAL */}
      {activeModal === 'transfers' && (
        <TransferModule onClose={() => setActiveModal(null)} />
      )}

      {/* 2. GENERIC MODAL FOR OTHER CARDS */}
      {activeModal && activeModal !== 'transfers' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/20 rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative text-slate-100 max-h-[90vh] overflow-y-auto">
            
            {/* Close Button */}
            <button 
              onClick={() => setActiveModal(null)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
            >
              <FaTimes className="text-sm" />
            </button>

            {/* Success Alert Banner */}
            {successMessage && (
              <div className="mb-5 p-3.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 rounded-xl flex items-center gap-2.5 font-bold text-xs">
                <FaCheckCircle className="text-emerald-400 text-base shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* CHILD DEDICATION */}
            {activeModal === 'child_dedication' && (
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2.5 rounded-xl bg-pink-500/20 text-pink-400 border border-pink-500/30">
                    <FaBaby className="text-lg" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Child Dedication</h3>
                  </div>
                </div>

                <form onSubmit={(e) => handleFormSubmit(e, 'Child Dedication')} className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Child Full Name</label>
                      <input 
                        type="text" 
                        required 
                        value={childDedicationData.childFullName}
                        onChange={(e) => setChildDedicationData({...childDedicationData, childFullName: e.target.value})}
                        placeholder="Baby Samuel Mwangi"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Date of Birth</label>
                      <input 
                        type="date" 
                        required 
                        value={childDedicationData.dateOfBirth}
                        onChange={(e) => setChildDedicationData({...childDedicationData, dateOfBirth: e.target.value})}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Parent / Guardian Name(s)</label>
                      <input 
                        type="text" 
                        required 
                        value={childDedicationData.parentNames}
                        onChange={(e) => setChildDedicationData({...childDedicationData, parentNames: e.target.value})}
                        placeholder="Mr. & Mrs. Mwangi"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Contact Phone</label>
                      <input 
                        type="tel" 
                        required 
                        value={childDedicationData.contactPhone}
                        onChange={(e) => setChildDedicationData({...childDedicationData, contactPhone: e.target.value})}
                        placeholder="+254 700 000 000"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1 font-medium">Preferred Sabbath Date</label>
                    <input 
                      type="date" 
                      required 
                      value={childDedicationData.preferredDate}
                      onChange={(e) => setChildDedicationData({...childDedicationData, preferredDate: e.target.value})}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-2.5">
                    <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700">Cancel</button>
                    <button type="submit" disabled={submitting} className="px-5 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-bold">
                      {submitting ? 'Registering...' : 'Register Child'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* BULLETINS */}
            {activeModal === 'bulletins' && (
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <FaFileInvoice className="text-lg" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Church Bulletins</h3>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {bulletinsList.map((item) => (
                    <div key={item.id} className="p-3.5 bg-slate-800/80 border border-slate-700 rounded-xl flex items-center justify-between hover:border-emerald-500/50 transition">
                      <div>
                        <h4 className="text-xs font-bold text-white">{item.title}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.date} • {item.size}</p>
                      </div>
                      <button 
                        onClick={() => alert(`Downloading ${item.title}...`)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition"
                      >
                        <FaDownload /> Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BUSINESS MINUTES */}
            {activeModal === 'minutes' && (
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    <FaBookReader className="text-lg" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Business Meeting Minutes</h3>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {meetingMinutesList.map((item) => (
                    <div key={item.id} className="p-3.5 bg-slate-800/80 border border-slate-700 rounded-xl flex items-center justify-between hover:border-purple-500/50 transition">
                      <div>
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          {item.status}
                        </span>
                        <h4 className="text-xs font-bold text-white mt-1">{item.title}</h4>
                        <p className="text-[11px] text-slate-400">{item.date}</p>
                      </div>
                      <button 
                        onClick={() => alert(`Opening ${item.title}...`)}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 transition"
                      >
                        <FaDownload /> View
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BAPTISMS */}
            {activeModal === 'baptisms' && (
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                    <FaWater className="text-lg" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Baptism Application</h3>
                  </div>
                </div>

                <form onSubmit={(e) => handleFormSubmit(e, 'Baptism Application')} className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Candidate Name</label>
                      <input 
                        type="text" 
                        required 
                        value={baptismData.candidateName}
                        onChange={(e) => setBaptismData({...baptismData, candidateName: e.target.value})}
                        placeholder="Jane Wambui"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Phone Number</label>
                      <input 
                        type="tel" 
                        required 
                        value={baptismData.phone}
                        onChange={(e) => setBaptismData({...baptismData, phone: e.target.value})}
                        placeholder="+254 700 000 000"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Bible Studies Completed?</label>
                      <select 
                        value={baptismData.hasCompletedBibleStudies}
                        onChange={(e) => setBaptismData({...baptismData, hasCompletedBibleStudies: e.target.value})}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      >
                        <option value="YES">Yes - Completed</option>
                        <option value="IN_PROGRESS">Currently Enrolled</option>
                        <option value="NO">No - Need Study Classes</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1 font-medium">Preferred Baptism Date</label>
                      <input 
                        type="date" 
                        required 
                        value={baptismData.preferredDate}
                        onChange={(e) => setBaptismData({...baptismData, preferredDate: e.target.value})}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-2.5">
                    <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700">Cancel</button>
                    <button type="submit" disabled={submitting} className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold">
                      {submitting ? 'Submitting...' : 'Apply Now'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* REPORTS */}
            {activeModal === 'reports' && (
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    <FaChartBar className="text-lg" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Departmental Reports</h3>
                  </div>
                </div>

                <div className="p-6 text-center bg-slate-800/50 border border-slate-700 rounded-xl">
                  <FaChartBar className="w-8 h-8 text-amber-400/70 mx-auto mb-2" />
                  <h4 className="text-xs font-bold text-white">Q3 Departmental Archives</h4>
                
                  <button 
                    onClick={() => alert('Opening published reports...')}
                    className="mt-4 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition"
                  >
                    <FaDownload /> Browse Reports
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

export default MemberPortal;