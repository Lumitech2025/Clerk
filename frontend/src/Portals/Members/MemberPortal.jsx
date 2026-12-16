import React, { useState, useEffect } from 'react';
import { 
  FaExchangeAlt, 
  FaBaby, 
  FaFileInvoice, 
  FaBookReader, 
  FaWater, 
  FaChartBar, 
  FaTimes, 
  FaDownload, 
  FaCheckCircle,
  FaEye,
  FaExternalLinkAlt
} from 'react-icons/fa';

import TransferModule from '../Members/modules/TransferModule.jsx';
import ChildDedicationModule from '../Members/modules/ChildDedicationModule.jsx';
import PastorCommunication from '../pastor/modules/PastorCommunication.jsx';
import PastorDepartments from '../pastor/modules/PastorDepartments.jsx';
import MemberMeetingRecord from "../Members/modules/MeetingsRecords.jsx";


import bgImage from '../../assets/newlife.jfif';

const MemberPortal = () => {
  const [activeModal, setActiveModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  
  // State for Document PDF Preview Modal
  const [previewDoc, setPreviewDoc] = useState(null);

  // State to track selected meeting for detailed MeetingRecords view
  const [selectedMeeting, setSelectedMeeting] = useState(null);

  // Prevent background scrolling when any modal is open
  useEffect(() => {
    if (activeModal || previewDoc || selectedMeeting) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
    }

    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [activeModal, previewDoc, selectedMeeting]);

  // Form States for Baptism Request
  const [baptismData, setBaptismData] = useState({
    candidateName: '',
    dob: '',
    gender: 'Male',
    phone: '',
    email: '',
    maritalStatus: 'Single'
  });

  const handleFormSubmit = async (e, formName) => {
    e.preventDefault();
    setSubmitting(false);

    try {
      if (formName === 'Baptism Requests') {
        // Default to today if baptism_date is not selected in UI
        const today = new Date().toISOString().split('T')[0];

        const payload = {
          full_name: baptismData.candidateName,
          dob: baptismData.dob || null,
          gender: baptismData.gender,
          phone: baptismData.phone,
          email: baptismData.email || '',
          officiating_pastor: "Pending Assignment",
          baptism_date: today, // Required field on model
          place_of_baptism: "Newlife Main Sanctuary"
        };

        const headers = {
          'Content-Type': 'application/json',
        };

        // Only add token if it exists in local storage
        const token = localStorage.getItem('token');
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch('/api/v1/baptisms/', { // Ensure URL matches backend API route
          method: 'POST',
          headers: headers,
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error('Validation errors:', errorData);
          throw new Error('Failed to submit baptism request.');
        }

        setSuccessMessage(`Your ${formName} request has been submitted to the Church Clerk desk!`);
        setBaptismData({
          candidateName: '',
          dob: '',
          gender: 'Male',
          phone: '',
          email: '',
          maritalStatus: 'Single'
        });

        setTimeout(() => {
          setSuccessMessage('');
          setActiveModal(null);
        }, 2200);
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('An error occurred while submitting your request. Please check fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const portalCards = [
    {
      id: 'transfers',
      title: 'Transfer Requests',
      description: 'Request membership transfer to or from Newlife SDA Church.',
      icon: FaExchangeAlt,
      accentColor: 'border-blue-500/50 hover:border-blue-400 shadow-blue-950/40',
      glowColor: 'from-blue-500/10 to-transparent',
      iconBg: 'bg-blue-500/25 text-blue-300 border border-blue-400/40'
    },
    {
      id: 'child_dedication',
      title: 'Child Dedications',
      description: 'Register your child for dedication service.',
      icon: FaBaby,
      accentColor: 'border-pink-500/50 hover:border-pink-400 shadow-pink-950/40',
      glowColor: 'from-pink-500/10 to-transparent',
      iconBg: 'bg-pink-500/25 text-pink-300 border border-pink-400/40'
    },
    {
      id: 'bulletins',
      title: 'Weekly Sabbath Bulletins',
      description: 'Access weekly Sabbath bulletins, announcements & church programs.',
      icon: FaFileInvoice,
      accentColor: 'border-emerald-500/50 hover:border-emerald-400 shadow-emerald-950/40',
      glowColor: 'from-emerald-500/10 to-transparent',
      iconBg: 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
    },
    {
      id: 'minutes',
      title: 'Business Minutes',
      description: 'View voted church business meeting minutes & official records.',
      icon: FaBookReader,
      accentColor: 'border-purple-500/50 hover:border-purple-400 shadow-purple-950/40',
      glowColor: 'from-purple-500/10 to-transparent',
      iconBg: 'bg-purple-500/25 text-purple-300 border border-purple-400/40'
    },
    {
      id: 'baptisms',
      title: 'Baptism Requests',
      description: 'Apply for baptism and register candidate details.',
      icon: FaWater,
      accentColor: 'border-cyan-500/50 hover:border-cyan-400 shadow-cyan-950/40',
      glowColor: 'from-cyan-500/10 to-transparent',
      iconBg: 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/40'
    },
    {
      id: 'reports',
      title: 'Departmental Reports',
      description: 'Submit and view departmental ministry progress reports.',
      icon: FaChartBar,
      accentColor: 'border-amber-500/50 hover:border-amber-400 shadow-amber-950/40',
      glowColor: 'from-amber-500/10 to-transparent',
      iconBg: 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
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
        <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" />
      </div>

      {/* HEADER NAVBAR */}
      <header className="relative z-10 w-full border-b border-white/10 bg-slate-950/80 backdrop-blur-md px-4 sm:px-8 py-4">
        <div className="max-w-[98%] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black text-xl shadow">
              N
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white tracking-tight leading-tight">
                NEWLIFE SDA CHURCH
              </h1>
              <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                Church Clerk Desk
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="relative z-10 flex-1 max-w-[98%] w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 flex flex-col justify-center">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {portalCards.map((card) => {
            const IconComponent = card.icon;
            return (
              <div 
                key={card.id}
                onClick={() => setActiveModal(card.id)}
                className={`w-full bg-slate-900/65 hover:bg-slate-900/85 backdrop-blur-xl border-2 ${card.accentColor} p-8 sm:p-9 lg:p-10 rounded-3xl shadow-2xl transition-all duration-300 hover:-translate-y-2 cursor-pointer flex flex-col justify-between group relative min-h-[310px] overflow-hidden`}
              >
                <div className={`absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl ${card.glowColor} rounded-full blur-2xl pointer-events-none`} />

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-6">
                    <div className={`w-14 h-14 p-3.5 rounded-2xl ${card.iconBg} flex items-center justify-center text-2xl shadow-lg transition-transform group-hover:scale-110 duration-300`}>
                      <IconComponent />
                    </div>
                  </div>

                  <h3 className="text-2xl font-black text-white tracking-tight group-hover:text-emerald-400 transition-colors drop-shadow-md">
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-200 font-medium mt-3 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 w-full border-t border-white/10 bg-slate-950/85 backdrop-blur-md px-4 py-4 text-center">
        <p className="text-xs font-semibold text-slate-300">
          © {new Date().getFullYear()} Newlife Seventh-day Adventist Church • Clerk Information System
        </p>
      </footer>

      {/* MODALS */}
      {activeModal === 'transfers' && (
        <TransferModule onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'child_dedication' && (
        <ChildDedicationModule onClose={() => setActiveModal(null)} />
      )}

      {/* PASTOR COMMUNICATION & BULLETINS MODAL */}
      {activeModal === 'bulletins' && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
          <div className="bg-slate-900 border border-white/20 rounded-3xl w-full max-w-6xl p-4 sm:p-8 shadow-2xl relative text-slate-100 max-h-[92vh] overflow-y-auto">
            <button 
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 z-50 p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition border border-white/10"
            >
              <FaTimes className="text-sm" />
            </button>
            <PastorCommunication onBack={() => setActiveModal(null)} />
          </div>
        </div>
      )}

      {/* DEPARTMENTAL REPORT CARD MODAL */}
      {activeModal === 'reports' && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-6xl p-4 sm:p-8 shadow-2xl relative text-slate-800 max-h-[92vh] overflow-y-auto">
            <button 
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 z-50 p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition border border-slate-300"
            >
              <FaTimes className="text-sm" />
            </button>
            <PastorDepartments />
          </div>
        </div>
      )}

      {/* BUSINESS MINUTES MODAL */}
      {activeModal === 'minutes' && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/20 rounded-3xl w-full max-w-6xl p-6 sm:p-8 shadow-2xl relative text-slate-100 max-h-[92vh] overflow-y-auto">
            <button 
              onClick={() => {
                setActiveModal(null);
                setSelectedMeeting(null);
              }}
              className="absolute top-5 right-5 z-50 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition border border-white/10"
            >
              <FaTimes className="text-sm" />
            </button>

            {selectedMeeting ? (
              <MeetingRecords 
                meeting={selectedMeeting} 
                onBack={() => setSelectedMeeting(null)} 
              />
            ) : (
              <MemberMeetingRecord 
                onSelectMeeting={(meeting) => setSelectedMeeting(meeting)} 
              />
            )}
          </div>
        </div>
      )}

      {/* BAPTISM REQUEST MODAL (LIGHT THEME) */}
      {activeModal === 'baptisms' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl p-6 sm:p-8 shadow-2xl relative text-slate-800 max-h-[90vh] overflow-y-auto">
            
            <button 
              onClick={() => setActiveModal(null)}
              className="absolute top-5 right-5 p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition border border-slate-300"
            >
              <FaTimes className="text-sm" />
            </button>

            {successMessage && (
              <div className="mb-5 p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-2xl flex items-center gap-3 font-bold text-xs">
                <FaCheckCircle className="text-emerald-600 text-lg shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <div>
              <div className="flex items-center gap-3.5 mb-6 pb-4 border-b border-slate-100">
                <div className="p-3.5 rounded-2xl bg-cyan-100 text-cyan-700 border border-cyan-200">
                  <FaWater className="text-2xl" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900">Baptismal Request Form</h3>
                  <p className="text-xs text-slate-500">Please provide candidate details for baptism registration</p>
                </div>
              </div>

              <form onSubmit={(e) => handleFormSubmit(e, 'Baptism Requests')} className="space-y-4 text-xs">
                {/* Name */}
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Full Name</label>
                  <input 
                    type="text" 
                    required 
                    value={baptismData.candidateName}
                    onChange={(e) => setBaptismData({...baptismData, candidateName: e.target.value})}
                    placeholder="e.g. Jane Wambui Mwangi"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:bg-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Date of Birth */}
                  <div>
                    <label className="block text-slate-700 mb-1.5 font-bold">Date of Birth</label>
                    <input 
                      type="date" 
                      required 
                      value={baptismData.dob}
                      onChange={(e) => setBaptismData({...baptismData, dob: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:bg-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200 transition"
                    />
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-slate-700 mb-1.5 font-bold">Gender</label>
                    <select 
                      value={baptismData.gender}
                      onChange={(e) => setBaptismData({...baptismData, gender: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:bg-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200 transition"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Phone Number */}
                  <div>
                    <label className="block text-slate-700 mb-1.5 font-bold">Phone Number</label>
                    <input 
                      type="tel" 
                      required 
                      value={baptismData.phone}
                      onChange={(e) => setBaptismData({...baptismData, phone: e.target.value})}
                      placeholder="+254 700 000 000"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:bg-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200 transition"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-slate-700 mb-1.5 font-bold">Email Address</label>
                    <input 
                      type="email" 
                      required 
                      value={baptismData.email}
                      onChange={(e) => setBaptismData({...baptismData, email: e.target.value})}
                      placeholder="example@mail.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:bg-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200 transition"
                    />
                  </div>
                </div>

                {/* Marital Status */}
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Marital Status</label>
                  <select 
                    value={baptismData.maritalStatus}
                    onChange={(e) => setBaptismData({...baptismData, maritalStatus: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:bg-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200 transition"
                  >
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Widowed">Widowed</option>
                    <option value="Divorced">Divorced</option>
                  </select>
                </div>

                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-6">
                  <button 
                    type="button" 
                    onClick={() => setActiveModal(null)} 
                    className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 font-bold transition"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={submitting} 
                    className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold transition shadow-md shadow-cyan-600/30"
                  >
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* FULL PDF DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-6">
          <div className="bg-slate-900 border border-white/20 rounded-3xl w-[95vw] max-w-6xl h-[88vh] flex flex-col shadow-2xl overflow-hidden relative">
            
            {/* PREVIEW HEADER BAR */}
            <div className="px-6 py-4 bg-slate-950/80 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                  <FaBookReader className="text-lg" />
                </div>
                <div className="truncate">
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">{previewDoc.title}</h3>
                  <p className="text-[11px] text-slate-400">{previewDoc.date} • {previewDoc.status}</p>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center gap-2 shrink-0">
                <a 
                  href={previewDoc.fileUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition border border-white/10"
                  title="Open in new tab"
                >
                  <FaExternalLinkAlt className="text-xs" />
                  <span className="hidden sm:inline">Open Tab</span>
                </a>
                <a 
                  href={previewDoc.fileUrl} 
                  download
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 transition shadow"
                >
                  <FaDownload className="text-xs" />
                  <span className="hidden sm:inline">Download</span>
                </a>
                <button 
                  onClick={() => setPreviewDoc(null)}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition border border-white/10"
                >
                  <FaTimes className="text-base" />
                </button>
              </div>
            </div>

            {/* PREVIEW CONTENT BODY */}
            <div className="flex-1 bg-slate-950 relative">
              <iframe 
                src={`${previewDoc.fileUrl}#toolbar=1`} 
                title={previewDoc.title}
                className="w-full h-full border-none"
              />
            </div>
            
          </div>
        </div>
      )}

    </div>
  );
};

export default MemberPortal;