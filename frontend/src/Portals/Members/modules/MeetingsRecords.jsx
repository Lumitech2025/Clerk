import React, { useState, useEffect } from 'react';
import API from '../../../api/api';
import { 
  Calendar, 
  Clock, 
  FileText, 
  Download, 
  Search, 
  X, 
  Printer, 
  FileCheck,
  Eye,
  FolderArchive,
  Filter,
  Loader2,
  ChevronRight,
  ShieldCheck,
  Building
} from 'lucide-react';

// Modernized Stat Card Component
const StatCard = ({ title, value, icon: Icon, color, bg, border }) => (
  <div className={`p-5 sm:p-6 rounded-2xl bg-slate-900/80 border ${border} shadow-xl backdrop-blur-xl flex items-center justify-between`}>
    <div>
      <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">{title}</p>
      <h3 className={`text-2xl sm:text-3xl font-black ${color} mt-1.5 tracking-tight`}>{value}</h3>
    </div>
    <div className={`p-3.5 sm:p-4 rounded-2xl ${bg} border border-white/10`}>
      <Icon size={24} />
    </div>
  </div>
);

const MemberMeetingsRecords = () => {
  const [activeTab, setActiveTab] = useState('meetings');
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const memberMeetingCategories = [
    'All Categories',
    'Business Meetings',
    'Membership Reviews',
    'Delegate Related Meetings',
    'Election Process Meetings',
    'Committee Reporting Meetings'
  ];

  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchMeetingsData = async () => {
    try {
      setLoading(true);
      const res = await API.get('/meetings/');
      const rawMeetings = res.data.results || res.data || [];
      
      const allowedMeetings = rawMeetings.filter(
        (m) => m.category !== 'Board Meetings'
      );

      setMeetings(allowedMeetings);
      setError(null);
    } catch (err) {
      console.error('Failed to load meeting records:', err);
      setError('Failed to fetch meeting records. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetingsData();
  }, []);

  const filteredMeetings = meetings.filter((m) => {
    const matchesCategory =
      selectedCategory === 'All Categories' || m.category === selectedCategory;
    const matchesSearch =
      m.meeting_ref?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.venue?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.date?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const vaultDocuments = filteredMeetings.flatMap((m) => {
    const docs = [];
    if (m.minutes_doc) {
      docs.push({
        id: `min-${m.id}`,
        name: m.minutes_doc.split('/').pop(),
        url: m.minutes_doc,
        type: 'Confirmed Minutes',
        meetingRef: m.meeting_ref,
        category: m.category,
        date: m.date,
        venue: m.venue
      });
    }
    if (m.agenda_doc) {
      docs.push({
        id: `ag-${m.id}`,
        name: m.agenda_doc.split('/').pop(),
        url: m.agenda_doc,
        type: 'Tabled Agenda',
        meetingRef: m.meeting_ref,
        category: m.category,
        date: m.date,
        venue: m.venue
      });
    }
    return docs;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-slate-400">
        <Loader2 className="animate-spin mb-3 text-emerald-400" size={40} />
        <p className="text-sm font-bold tracking-wide">Retrieving Voted Church Records & Proceedings...</p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-full space-y-6 font-sans text-slate-100 antialiased p-2 sm:p-4">
      
      {error && (
        <div className="p-4 bg-rose-950/80 border border-rose-500/40 text-rose-200 text-xs font-bold rounded-2xl flex justify-between items-center">
          <span>{error}</span>
          <button onClick={fetchMeetingsData} className="underline text-xs cursor-pointer hover:text-white">
            Retry
          </button>
        </div>
      )}

      {/* HEADER & TAB NAVIGATION */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-xs uppercase tracking-widest mb-1">
            <ShieldCheck size={16} /> Official Repository
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Church Business Meetings & Proceedings
          </h1>
          <p className="text-xs font-medium text-slate-400 mt-1">
            Read-only archive of voted business minutes, election records, and official church proceedings.
          </p>
        </div>

        <div className="flex bg-slate-950/80 p-1.5 rounded-2xl border border-white/10 shrink-0">
          <button
            onClick={() => setActiveTab('meetings')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
              activeTab === 'meetings'
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText size={16} />
            <span>Meeting Records</span>
          </button>

          <button
            onClick={() => setActiveTab('vault')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
              activeTab === 'vault'
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FolderArchive size={16} />
            <span>Document Vault</span>
          </button>
        </div>
      </div>

      {/* KPI STATS BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <StatCard
          title="Published Meetings"
          value={meetings.length}
          icon={Calendar}
          color="text-emerald-400"
          bg="bg-emerald-500/10 text-emerald-400"
          border="border-emerald-500/30"
        />
        <StatCard
          title="Minutes Confirmed"
          value={meetings.filter((m) => m.minutes_doc).length}
          icon={FileCheck}
          color="text-blue-400"
          bg="bg-blue-500/10 text-blue-400"
          border="border-blue-500/30"
        />
        <StatCard
          title="Archived Documents"
          value={vaultDocuments.length}
          icon={FolderArchive}
          color="text-purple-400"
          bg="bg-purple-500/10 text-purple-400"
          border="border-purple-500/30"
        />
      </div>

      {/* SEARCH AND CATEGORY FILTER BAR */}
      <div className="bg-slate-900/90 p-4 sm:p-5 rounded-2xl border border-white/10 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search ref, venue, date, chairperson..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-slate-950/80 border border-white/10 rounded-xl text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Filter size={16} className="text-emerald-400 shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-auto bg-slate-950/80 border border-white/10 text-slate-200 text-xs font-bold rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-500/60 transition cursor-pointer"
          >
            {memberMeetingCategories.map((cat, index) => (
              <option key={index} value={cat} className="bg-slate-900 text-white">
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* TAB 1: OFFICIAL MEETINGS TABLE */}
      {activeTab === 'meetings' && (
        <div className="bg-slate-900/90 rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white tracking-wide">Voted Proceedings Records</h2>
            <span className="text-xs font-bold text-slate-400 bg-slate-950/80 px-3 py-1 rounded-lg border border-white/5">
              Showing {filteredMeetings.length} of {meetings.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/60 border-b border-white/10 text-[11px] font-black uppercase text-slate-400 tracking-wider">
                  <th className="py-3.5 px-5">Ref & Date</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Leadership Team</th>
                  <th className="py-3.5 px-5">Clerk</th>
                  <th className="py-3.5 px-5">Documents</th>
                  <th className="py-3.5 px-5 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs font-medium text-slate-200">
                {filteredMeetings.length > 0 ? (
                  filteredMeetings.map((meeting) => (
                    <tr
                      key={meeting.id}
                      onClick={() => setSelectedMeeting(meeting)}
                      className="hover:bg-slate-800/60 transition cursor-pointer group"
                    >
                      <td className="py-4 px-5">
                        <div className="font-extrabold text-emerald-400 text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded inline-block mb-1 border border-emerald-500/20">
                          {meeting.meeting_ref}
                        </div>
                        <div className="font-bold text-white text-sm">{meeting.date}</div>
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 mt-0.5">
                          <Clock size={12} /> {meeting.time}
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        <span className="bg-slate-950/80 text-slate-300 font-bold text-[11px] px-2.5 py-1 rounded-lg border border-white/10">
                          {meeting.category}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <div className="text-xs font-bold text-slate-200">
                          Chair: <span className="font-normal text-slate-300">{meeting.chairperson}</span>
                        </div>
                        <div className="text-xs font-bold text-slate-200 mt-0.5">
                          Pastor: <span className="font-normal text-slate-300">{meeting.pastor}</span>
                        </div>
                      </td>

                      <td className="py-4 px-5 font-bold text-slate-300">
                        {meeting.clerk}
                      </td>

                      <td className="py-4 px-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col gap-1">
                          {meeting.agenda_doc ? (
                            <a
                              href={meeting.agenda_doc}
                              download
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 transition"
                            >
                              <Download size={12} /> Tabled Agenda
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-500">No Agenda</span>
                          )}

                          {meeting.minutes_doc ? (
                            <a
                              href={meeting.minutes_doc}
                              download
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 text-[11px] font-bold text-blue-400 hover:text-blue-300 transition"
                            >
                              <Download size={12} /> Confirmed Minutes
                            </a>
                          ) : (
                            <span className="text-[11px] text-amber-400 font-bold">Minutes Pending</span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <button className="p-2 text-slate-400 group-hover:text-white bg-slate-950/60 group-hover:bg-emerald-500 group-hover:text-slate-950 rounded-xl transition cursor-pointer">
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-500 font-semibold text-xs">
                      No meeting records match your search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: MEETING DOCUMENT VAULT */}
      {activeTab === 'vault' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {vaultDocuments
            .filter((doc) => doc.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .map((doc) => (
              <div
                key={doc.id}
                className="bg-slate-900/90 rounded-2xl border border-white/10 p-4 shadow-xl hover:border-emerald-500/40 transition flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wider ${
                        doc.type === 'Confirmed Minutes'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {doc.type}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{doc.date}</span>
                  </div>

                  <div
                    onClick={() => setPreviewDoc(doc)}
                    className="w-full h-24 bg-slate-950/80 border border-white/10 rounded-xl p-3 my-2.5 cursor-pointer relative overflow-hidden group-hover:border-emerald-400/50 transition flex flex-col justify-between"
                  >
                    <div className="space-y-1.5 opacity-40">
                      <div className="h-1.5 bg-slate-400 rounded w-3/4"></div>
                      <div className="h-1 bg-slate-500 rounded w-full"></div>
                      <div className="h-1 bg-slate-500 rounded w-5/6"></div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold border-t border-white/10 pt-1">
                      <span>PREVIEW</span>
                      <Eye size={12} className="text-slate-400 group-hover:text-emerald-400" />
                    </div>
                  </div>

                  <h4 className="font-bold text-white text-xs line-clamp-2 leading-tight" title={doc.name}>
                    {doc.name}
                  </h4>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-3 mt-3 border-t border-white/10">
                  <button
                    onClick={() => setPreviewDoc(doc)}
                    title="Preview Document"
                    className="flex items-center justify-center p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition cursor-pointer"
                  >
                    <Eye size={13} />
                  </button>

                  <a
                    href={doc.url}
                    download
                    target="_blank"
                    rel="noreferrer"
                    title="Download Document"
                    className="flex items-center justify-center p-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-xl transition cursor-pointer border border-emerald-500/30"
                  >
                    <Download size={13} />
                  </a>

                  <button
                    onClick={() => {
                      const printWindow = window.open(doc.url, '_blank');
                      printWindow?.print();
                    }}
                    title="Print Document"
                    className="flex items-center justify-center p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition cursor-pointer"
                  >
                    <Printer size={13} />
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* PREVIEW DOCUMENT MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[70] flex items-center justify-center p-2 sm:p-6">
          <div className="bg-slate-900 rounded-3xl max-w-5xl w-full border border-white/20 shadow-2xl overflow-hidden h-[88vh] flex flex-col">
            <div className="bg-slate-950 px-6 py-4 flex items-center justify-between border-b border-white/10">
              <div>
                <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  {previewDoc.category} • {previewDoc.date}
                </p>
                <h3 className="font-extrabold text-white text-base truncate max-w-xl">{previewDoc.name}</h3>
              </div>
              <button 
                onClick={() => setPreviewDoc(null)} 
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-2 flex-1 bg-slate-950 relative">
              <iframe
                src={`${previewDoc.url}#toolbar=1`}
                title={previewDoc.name}
                className="w-full h-full border-none rounded-2xl"
              />
            </div>
          </div>
        </div>
      )}

      {/* MEETING DETAILS DRAWER MODAL */}
      {selectedMeeting && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl max-w-2xl w-full border border-white/20 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-950 p-5 flex items-center justify-between border-b border-white/10">
              <div>
                <span className="text-xs font-black text-emerald-400 uppercase tracking-widest">
                  {selectedMeeting.meeting_ref} ({selectedMeeting.category})
                </span>
                <h3 className="font-black text-lg text-white mt-0.5">{selectedMeeting.venue}</h3>
              </div>
              <button 
                onClick={() => setSelectedMeeting(null)} 
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-slate-950/80 p-4 rounded-2xl border border-white/10 text-xs">
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Date</p>
                  <p className="font-black text-white mt-0.5">{selectedMeeting.date}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Time</p>
                  <p className="font-black text-white mt-0.5">{selectedMeeting.time}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Status</p>
                  <p className="font-black text-emerald-400 mt-0.5">{selectedMeeting.status}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Chairperson</p>
                  <p className="font-bold text-slate-200 mt-0.5">{selectedMeeting.chairperson}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Pastor</p>
                  <p className="font-bold text-slate-200 mt-0.5">{selectedMeeting.pastor}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Clerk</p>
                  <p className="font-bold text-slate-200 mt-0.5">{selectedMeeting.clerk}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-3">Attached Voted Documents</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedMeeting.agenda_doc ? (
                    <a
                      href={selectedMeeting.agenda_doc}
                      download
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
                    >
                      <Download size={16} /> Tabled Agenda Document
                    </a>
                  ) : (
                    <div className="p-3.5 bg-slate-950 text-xs text-slate-500 rounded-xl border border-white/5">No Agenda Attached</div>
                  )}

                  {selectedMeeting.minutes_doc ? (
                    <a
                      href={selectedMeeting.minutes_doc}
                      download
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-center gap-2 text-xs font-bold text-blue-300 hover:bg-blue-500/20 transition"
                    >
                      <Download size={16} /> Confirmed Voted Minutes
                    </a>
                  ) : (
                    <div className="p-3.5 bg-amber-500/10 text-xs text-amber-300 font-bold rounded-xl border border-amber-500/20">
                      Minutes Pending Confirmation
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-950 border-t border-white/10 flex justify-end">
              <button
                onClick={() => setSelectedMeeting(null)}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl cursor-pointer transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default MemberMeetingsRecords;