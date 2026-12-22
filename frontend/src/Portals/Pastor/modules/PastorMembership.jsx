import React, { useState, useEffect, useCallback } from 'react';
import API from '../../../api/api';
import {
  Users,
  ArrowLeftRight,
  Droplets,
  BookOpen,
  Search,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  Download,
  Printer,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Filter,
  Eye,
  FileText,
  Paperclip,
  FileCheck2,
  X,
  Lock
} from 'lucide-react';

export default function PastorMembership() {
  // 'all' | 'transfers' | 'baptisms' | 'pof'
  const [activeSubTab, setActiveSubTab] = useState('all');
  // 'incoming' | 'outgoing' | 'transfer-requests'
  const [transferDirection, setTransferDirection] = useState('incoming');

  const [isViewRequestModalOpen, setIsViewRequestModalOpen] = useState(false);
  const [selectedRequestRow, setSelectedRequestRow] = useState(null);

  // API State
  const [members, setMembers] = useState([]);
  const [transferRequests, setTransferRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search, Filter & Pagination State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedGender, setSelectedGender] = useState('All');
  const [baptisedByFilter, setBaptisedByFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  // Filter State for Transfer Requests View
  const [requestTypeFilter, setRequestTypeFilter] = useState('All');
  const [requestStatusFilter, setRequestStatusFilter] = useState('All');

  const pendingRequestsCount = transferRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'In Progress'
  ).length;

  const fetchMembers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (activeSubTab === 'transfers' && transferDirection === 'transfer-requests') {
        const params = {
          page: currentPage,
          page_size: itemsPerPage,
        };
        if (searchTerm) params.search = searchTerm;
        if (requestTypeFilter !== 'All') params.request_type = requestTypeFilter;
        if (requestStatusFilter !== 'All') params.status = requestStatusFilter;

        const response = await API.get('transfer-requests/', { params });

        if (response.data && Array.isArray(response.data.results)) {
          setTransferRequests(response.data.results);
          setTotalCount(response.data.count);
        } else if (Array.isArray(response.data)) {
          setTransferRequests(response.data);
          setTotalCount(response.data.length);
        } else {
          setTransferRequests([]);
          setTotalCount(0);
        }
      } else {
        const params = {
          page: currentPage,
          page_size: itemsPerPage,
          ordering: 'full_name',
        };

        if (searchTerm) params.search = searchTerm;
        if (selectedYear !== 'All') params.year_joined = selectedYear;
        if (selectedGender !== 'All') params.gender = selectedGender;
        if (baptisedByFilter.trim()) params.baptised_by = baptisedByFilter.trim();

        if (activeSubTab === 'transfers') {
          params.joining_method = 'Transfer';
          params.transfer_type = transferDirection === 'incoming' ? 'Transfer In' : 'Transfer Out';
        }
        if (activeSubTab === 'baptisms') params.joining_method = 'Baptism';
        if (activeSubTab === 'pof') params.joining_method = 'Adjustment';

        const response = await API.get('member-records/', { params });

        if (response.data && Array.isArray(response.data.results)) {
          setMembers(response.data.results);
          setTotalCount(response.data.count);
        } else if (Array.isArray(response.data)) {
          setMembers(response.data);
          setTotalCount(response.data.length);
        } else {
          setMembers([]);
          setTotalCount(0);
        }
      }
    } catch (err) {
      console.error('Failed to fetch pastoral registry data:', err);
      setError('Failed to load records. Please verify server connection.');
    } finally {
      setIsLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    searchTerm,
    selectedYear,
    selectedGender,
    baptisedByFilter,
    activeSubTab,
    transferDirection,
    requestTypeFilter,
    requestStatusFilter,
  ]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleOpenRequestView = (row) => {
    setSelectedRequestRow({ ...row });
    setIsViewRequestModalOpen(true);
  };

  const handleExportExcel = () => {
    if (activeSubTab === 'transfers' && transferDirection === 'transfer-requests') {
      if (!transferRequests.length) {
        alert('No transfer requests available to export.');
        return;
      }

      const headers = [
        'ACMS Ref No.',
        'Member Name',
        'Phone Number',
        'Request Type',
        'Other SDA Church',
        'Conference',
        'Status Stage',
        'CBM Min No.',
        'Request Date'
      ];
      const rows = transferRequests.map((r) => [
        `"${r.acms_ref || 'N/A'}"`,
        `"${r.member_name || ''}"`,
        `"${r.phone_number || ''}"`,
        `"${r.request_type || ''}"`,
        `"${r.other_church || ''}"`,
        `"${r.conference || ''}"`,
        `"${r.status || ''}"`,
        `"${r.cbm_minute || '—'}"`,
        `"${r.request_date || ''}"`
      ]);

      const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `pastor_acms_transfer_requests_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    if (!members.length) {
      alert('No records available to export.');
      return;
    }

    let headers = [];
    let rows = [];

    if (activeSubTab === 'all') {
      headers = [
        'S/No.',
        'Member No.',
        'Full Name',
        'Gender',
        'Birthdate',
        'Phone',
        'Method of Entry',
        'Baptism Date',
        'Baptism Place',
        'Baptised By',
        'Last Move Date'
      ];
      rows = members.map((m, idx) => [
        idx + 1,
        `"${m.member_number || '—'}"`,
        `"${m.full_name || ''}"`,
        `"${m.gender || ''}"`,
        `"${m.date_of_birth || '—'}"`,
        `"${m.phone_number || '—'}"`,
        `"${m.joining_method || ''}"`,
        `"${m.baptism_date || '—'}"`,
        `"${m.baptism_location || '—'}"`,
        `"${m.officiating_pastor || '—'}"`,
        `"${m.joining_method === 'Transfer' ? (m.second_reading_date || m.date_joined || '—') : '—'}"`
      ]);
    } else if (activeSubTab === 'transfers') {
      headers = [
        'Member Name',
        'Transfer Direction',
        'Status Progress',
        'Incoming Church',
        'Outgoing Church',
        'CBM Min No.',
        '1st Reading',
        '2nd Reading / Approved'
      ];
      rows = members.map((m) => [
        `"${m.full_name || ''}"`,
        `"${m.transfer_type || 'Transfer In'}"`,
        `"${m.transfer_status || 'Request Made'}"`,
        `"${m.origin_church || 'N/A'}"`,
        `"${m.target_church || 'N/A'}"`,
        `"${m.cbm_minute || '—'}"`,
        `"${m.first_reading_date || '—'}"`,
        `"${m.second_reading_date || '—'}"`
      ]);
    } else {
      headers = ['Member No.', 'Full Name', 'Gender', 'Phone', 'Method of Entry', 'Home Church', 'Year'];
      rows = members.map((m) => [
        `"${m.member_number || '—'}"`,
        `"${m.full_name || ''}"`,
        `"${m.gender || ''}"`,
        `"${m.phone_number || '—'}"`,
        `"${m.joining_method || ''}"`,
        `"${m.home_church || '—'}"`,
        `"${m.year_joined || '—'}"`
      ]);
    }

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `pastor_${activeSubTab}_registry_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    const isRequests = activeSubTab === 'transfers' && transferDirection === 'transfer-requests';
    if (isRequests && !transferRequests.length) {
      alert('No transfer requests available to export.');
      return;
    }
    if (!isRequests && !members.length) {
      alert('No records available to export.');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const title = isRequests
      ? 'ACMS MEMBERSHIP TRANSFER REQUESTS LEDGER (READ-ONLY)'
      : `${activeSubTab.toUpperCase()}${activeSubTab === 'transfers' ? ` (${transferDirection.toUpperCase()})` : ''} REGISTRY REPORT (READ-ONLY)`;

    const tableHtml = isRequests
      ? `
        <table>
          <thead>
            <tr>
              <th>ACMS Ref No.</th>
              <th>Member Name</th>
              <th>Phone</th>
              <th>Type</th>
              <th>Other Church</th>
              <th>Status Stage</th>
              <th>CBM Min No.</th>
              <th>Request Date</th>
            </tr>
          </thead>
          <tbody>
            ${transferRequests.map((r) => `
              <tr>
                <td style="font-family: monospace;"><strong>${r.acms_ref || 'N/A'}</strong></td>
                <td><strong>${r.member_name}</strong></td>
                <td>${r.phone_number || 'N/A'}</td>
                <td>${r.request_type}</td>
                <td>${r.other_church}</td>
                <td>${r.status}</td>
                <td>${r.cbm_minute || '—'}</td>
                <td>${r.request_date}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
      : `
        <table>
          <thead>
            <tr>
              <th>Member No.</th>
              <th>Member Name</th>
              <th>Gender</th>
              <th>Phone</th>
              <th>Entry Method</th>
              <th>Home Church</th>
              <th>Year</th>
            </tr>
          </thead>
          <tbody>
            ${members.map((m) => `
              <tr>
                <td style="font-family: monospace;">${m.member_number || '—'}</td>
                <td><strong>${m.full_name}</strong></td>
                <td>${m.gender}</td>
                <td>${m.phone_number || 'N/A'}</td>
                <td>${m.joining_method}</td>
                <td>${m.home_church}</td>
                <td>${m.year_joined}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Newlife SDA Church - ${title}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 25px; color: #0f172a; }
            h1 { margin-bottom: 4px; font-size: 20px; text-transform: uppercase; color: #047857; }
            p { margin-top: 0; color: #64748b; font-size: 13px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
            th { background-color: #f1f5f9; font-weight: bold; color: #334155; }
            tr:nth-child(even) { background-color: #f8fafc; }
            @page { size: landscape; margin: 12mm; }
          </style>
        </head>
        <body>
          <h1>NEWLIFE SDA CHURCH - ${title}</h1>
          <p>Generated Date: ${new Date().toLocaleDateString()} | Total Records: ${isRequests ? transferRequests.length : members.length}</p>
          ${tableHtml}
          <script>
            window.onload = function() {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const getTransferStatusBadge = (status) => {
    switch (status) {
      case 'Request Made':
      case 'Pending':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Board Approval':
      case 'In Progress':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case '1st Reading':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case '2nd Reading / Transfer Granted':
      case 'Approved':
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Rejected':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const totalPages = Math.ceil(totalCount / itemsPerPage) || 1;

  const getVisiblePages = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = new Set([1, 2, currentPage - 1, currentPage, currentPage + 1, totalPages - 1, totalPages]);
    return Array.from(pages).filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  };

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif] antialiased space-y-6 text-slate-800 text-sm leading-relaxed select-none">
      {/* HEADER SECTION (READ-ONLY) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl shrink-0 border border-emerald-200/70">
            <Users size={24} />
          </span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Membership Records & Registers</h1>
            
          </div>
        </div>

        
      </div>

      {/* PRIMARY SUB TABS BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => { setActiveSubTab('all'); setCurrentPage(1); }}
            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeSubTab === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <Users size={17} /> All Members
          </button>

          <button
            onClick={() => { setActiveSubTab('transfers'); setCurrentPage(1); }}
            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeSubTab === 'transfers' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <ArrowLeftRight size={17} /> Transfers Register
          </button>

          <button
            onClick={() => { setActiveSubTab('baptisms'); setCurrentPage(1); }}
            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeSubTab === 'baptisms' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <Droplets size={17} /> Baptisms
          </button>

          <button
            onClick={() => { setActiveSubTab('pof'); setCurrentPage(1); }}
            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeSubTab === 'pof' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <BookOpen size={17} /> Adjustments
          </button>
        </div>

        {/* FILTERS */}
        <div className="flex items-center gap-3 flex-wrap">
          {activeSubTab === 'transfers' && transferDirection === 'transfer-requests' ? (
            <>
              <div className="flex items-center gap-2 bg-white border border-slate-200/80 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700">
                <Filter size={16} className="text-slate-400" />
                <span className="text-slate-500">Direction:</span>
                <select
                  value={requestTypeFilter}
                  onChange={(e) => { setRequestTypeFilter(e.target.value); setCurrentPage(1); }}
                  className="bg-transparent focus:outline-none font-semibold text-slate-800 cursor-pointer text-sm"
                >
                  <option value="All">All Requests</option>
                  <option value="Incoming">Incoming</option>
                  <option value="Outgoing">Outgoing</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-white border border-slate-200/80 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700">
                <Clock size={16} className="text-slate-400" />
                <span className="text-slate-500">Status:</span>
                <select
                  value={requestStatusFilter}
                  onChange={(e) => { setRequestStatusFilter(e.target.value); setCurrentPage(1); }}
                  className="bg-transparent focus:outline-none font-semibold text-slate-800 cursor-pointer text-sm"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 bg-white border border-slate-200/80 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700">
                <Calendar size={17} className="text-slate-400" />
                <span className="text-slate-500">Year:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => { setSelectedYear(e.target.value); setCurrentPage(1); }}
                  className="bg-transparent focus:outline-none font-semibold text-slate-800 cursor-pointer text-sm"
                >
                  <option value="All">All Years</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                  <option value="2023">2023</option>
                  <option value="2022">2022</option>
                  <option value="2021">2021</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-white border border-slate-200/80 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700">
                <span className="text-slate-500">Gender:</span>
                <select
                  value={selectedGender}
                  onChange={(e) => { setSelectedGender(e.target.value); setCurrentPage(1); }}
                  className="bg-transparent focus:outline-none font-semibold text-slate-800 cursor-pointer text-sm"
                >
                  <option value="All">All</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div className="relative min-w-[180px]">
                <input
                  type="text"
                  placeholder="Baptised by..."
                  value={baptisedByFilter}
                  onChange={(e) => { setBaptisedByFilter(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3.5 py-2 bg-white border border-slate-200/80 rounded-xl text-sm font-medium focus:outline-none focus:border-emerald-600"
                />
              </div>
            </>
          )}

          <div className="relative min-w-[240px] flex-1 sm:flex-initial">
            <Search className="absolute left-3.5 top-3 text-slate-400" size={17} />
            <input
              type="text"
              placeholder={
                activeSubTab === 'transfers' && transferDirection === 'transfer-requests'
                  ? 'Search ACMS Ref or member...'
                  : 'Search member name, no. or phone...'
              }
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200/80 rounded-xl text-sm font-medium focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} /> {error}
          </div>
          <button onClick={fetchMembers} className="underline font-bold hover:text-red-900 cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* MAIN DATA TABLES AREA */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden p-4 sm:p-6 space-y-6 min-h-[400px]">
        {/* TRANSFERS TOGGLE BAR */}
        {activeSubTab === 'transfers' && (
          <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl border border-slate-200/80 flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => { setTransferDirection('incoming'); setCurrentPage(1); }}
                className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer ${
                  transferDirection === 'incoming'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200/60 border border-slate-200'
                }`}
              >
                <ArrowDownLeft size={16} /> Incoming Members (Transfer In)
              </button>

              <button
                onClick={() => { setTransferDirection('outgoing'); setCurrentPage(1); }}
                className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer ${
                  transferDirection === 'outgoing'
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200/60 border border-slate-200'
                }`}
              >
                <ArrowUpRight size={16} /> Outgoing Members (Transfer Out)
              </button>

              <button
                onClick={() => { setTransferDirection('transfer-requests'); setCurrentPage(1); }}
                className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer relative ${
                  transferDirection === 'transfer-requests'
                    ? 'bg-indigo-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200/60 border border-slate-200'
                }`}
              >
                <Clock size={15} /> Transfer Requests
                {pendingRequestsCount > 0 && (
                  <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-1">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            </div>

            <span className="text-xs text-slate-500 font-medium hidden sm:inline">
              ACMS Aligned Transfers Registry (View Only)
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400 text-sm">
            <Loader2 className="animate-spin mb-3 text-emerald-600" size={28} />
            Loading registry records...
          </div>
        ) : (
          <>
            {/* TAB 1: ALL MEMBERS DIRECTORY */}
            {activeSubTab === 'all' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1250px] text-left border-collapse border border-slate-300 text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-xs font-bold uppercase text-slate-800">
                      <th className="border border-slate-300 py-3.5 px-3 text-center">S/No.</th>
                      <th className="border border-slate-300 py-3.5 px-3">Member No.</th>
                      <th className="border border-slate-300 py-3.5 px-4">Full Name</th>
                      <th className="border border-slate-300 py-3.5 px-3">Gender</th>
                      <th className="border border-slate-300 py-3.5 px-3">Birthdate</th>
                      <th className="border border-slate-300 py-3.5 px-3">Phone</th>
                      <th className="border border-slate-300 py-3.5 px-3">Method of Entry</th>
                      <th className="border border-slate-300 py-3.5 px-3">Baptism Date</th>
                      <th className="border border-slate-300 py-3.5 px-3">Baptism Place</th>
                      <th className="border border-slate-300 py-3.5 px-3">Baptised By</th>
                      <th className="border border-slate-300 py-3.5 px-3">Last Move Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {members.length > 0 ? (
                      members.map((m, idx) => (
                        <tr key={m.id || idx} className="hover:bg-slate-50 transition">
                          <td className="border border-slate-300 py-3 px-3 text-center font-medium text-slate-600">
                            {(currentPage - 1) * itemsPerPage + idx + 1}
                          </td>
                          <td className="border border-slate-300 py-3 px-3 font-mono text-xs font-bold text-slate-700">
                            {m.member_number || '—'}
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-semibold text-slate-900">{m.full_name}</td>
                          <td className="border border-slate-300 py-3 px-3">{m.gender}</td>
                          <td className="border border-slate-300 py-3 px-3 whitespace-nowrap">{m.date_of_birth || '—'}</td>
                          <td className="border border-slate-300 py-3 px-3 whitespace-nowrap">{m.phone_number || '—'}</td>
                          <td className="border border-slate-300 py-3 px-3">
                            <span className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                              m.joining_method === 'Baptism' ? 'bg-blue-100 text-blue-800' :
                              m.joining_method === 'Transfer' ? 'bg-amber-100 text-amber-800' :
                              'bg-purple-100 text-purple-800'
                            }`}>
                              {m.joining_method}
                            </span>
                          </td>
                          <td className="border border-slate-300 py-3 px-3 whitespace-nowrap">{m.baptism_date || '—'}</td>
                          <td className="border border-slate-300 py-3 px-3">{m.baptism_location || '—'}</td>
                          <td className="border border-slate-300 py-3 px-3">{m.officiating_pastor || '—'}</td>
                          <td className="border border-slate-300 py-3 px-3 whitespace-nowrap">
                            {m.joining_method === 'Transfer'
                              ? (m.second_reading_date || m.date_joined || '—')
                              : '—'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="11" className="text-center py-10 text-slate-400 font-medium text-sm">
                          No member records found matching your query.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 2: TRANSFERS REGISTER (INCOMING / OUTGOING - READ-ONLY) */}
            {activeSubTab === 'transfers' && transferDirection !== 'transfer-requests' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left border-collapse border border-slate-300 text-sm">
                  <thead>
                    <tr className="bg-slate-100 font-bold uppercase text-slate-800">
                      <th className="border border-slate-300 py-3.5 px-4">Member Name</th>
                      <th className="border border-slate-300 py-3.5 px-4">Status Progress</th>
                      {transferDirection === 'incoming' ? (
                        <th className="border border-slate-300 py-3.5 px-4">Incoming Church</th>
                      ) : (
                        <th className="border border-slate-300 py-3.5 px-4">Outgoing Church</th>
                      )}
                      <th className="border border-slate-300 py-3.5 px-4">CBM Min No.</th>
                      <th className="border border-slate-300 py-3.5 px-4">Board Approval Date</th>
                      <th className="border border-slate-300 py-3.5 px-4">1st Reading</th>
                      <th className="border border-slate-300 py-3.5 px-4">2nd Reading / Approval</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-normal text-slate-800">
                    {members.length > 0 ? (
                      members.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50 transition">
                          <td className="border border-slate-300 py-3 px-4 font-semibold text-slate-900">{m.full_name}</td>
                          <td className="border border-slate-300 py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border uppercase tracking-wider ${getTransferStatusBadge(m.transfer_status)}`}>
                              {m.transfer_status || 'Request Made'}
                            </span>
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-medium text-slate-800">
                            {transferDirection === 'incoming'
                              ? (m.origin_church || <span className="text-slate-400 italic">Not Specified</span>)
                              : (m.target_church || <span className="text-slate-400 italic">Not Specified</span>)}
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-mono text-xs font-semibold text-slate-700">
                            {m.cbm_minute || <span className="text-slate-400 font-normal">—</span>}
                          </td>
                          <td className="border border-slate-300 py-3 px-4">
                            {m.board_meeting_date || <span className="text-slate-400">—</span>}
                          </td>
                          <td className="border border-slate-300 py-3 px-4">
                            {m.first_reading_date || <span className="text-slate-400">—</span>}
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-medium text-emerald-800">
                            {m.second_reading_date || <span className="text-slate-400 font-normal">—</span>}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="text-center py-10 text-slate-400 font-medium text-sm">
                          No {transferDirection === 'incoming' ? 'Incoming' : 'Outgoing'} transfer records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 3: TRANSFER REQUESTS (VIEW DETAILS ONLY) */}
            {activeSubTab === 'transfers' && transferDirection === 'transfer-requests' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left border-collapse border border-slate-300 text-sm">
                  <thead>
                    <tr className="bg-slate-100 font-bold uppercase text-slate-800">
                      <th className="border border-slate-300 py-3.5 px-4">ACMS Ref No.</th>
                      <th className="border border-slate-300 py-3.5 px-4">Member Name</th>
                      <th className="border border-slate-300 py-3.5 px-4">Type</th>
                      <th className="border border-slate-300 py-3.5 px-4">Other SDA Church</th>
                      <th className="border border-slate-300 py-3.5 px-4">Status & Stage</th>
                      <th className="border border-slate-300 py-3.5 px-4">CBM Minute</th>
                      <th className="border border-slate-300 py-3.5 px-4">Request Date</th>
                      <th className="border border-slate-300 py-3.5 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-normal text-slate-800">
                    {transferRequests.length > 0 ? (
                      transferRequests.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 transition">
                          <td className="border border-slate-300 py-3 px-4 font-mono text-xs font-bold text-slate-700">{r.acms_ref}</td>
                          <td className="border border-slate-300 py-3 px-4 font-semibold text-slate-900">
                            {r.member_name}
                            <div className="text-xs text-slate-500 font-normal">{r.phone_number}</div>
                          </td>
                          <td className="border border-slate-300 py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                              r.request_type === 'Incoming' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {r.request_type}
                            </span>
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-medium text-slate-800">
                            {r.other_church}
                            <div className="text-xs text-slate-400 font-normal">{r.conference}</div>
                          </td>
                          <td className="border border-slate-300 py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${getTransferStatusBadge(r.status)}`}>
                              {r.status}
                            </span>
                            <div className="text-xs text-slate-500 mt-1">{r.current_stage || 'Application Filed'}</div>
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-mono text-xs text-slate-700">{r.cbm_minute || '—'}</td>
                          <td className="border border-slate-300 py-3 px-4 text-slate-600">{r.request_date}</td>
                          <td className="border border-slate-300 py-3 px-4 text-center">
                            <button
                              onClick={() => handleOpenRequestView(r)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-100 cursor-pointer"
                            >
                              <Eye size={14} /> View Details
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="8" className="text-center py-10 text-slate-400 font-medium text-sm">
                          No transfer requests logged matching your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 4: BAPTISMS TAB */}
            {activeSubTab === 'baptisms' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left border-collapse border border-slate-300 text-sm">
                  <thead>
                    <tr className="bg-slate-100 font-bold uppercase text-slate-800">
                      <th className="border border-slate-300 py-3.5 px-4">Member Name</th>
                      <th className="border border-slate-300 py-3.5 px-4">Gender</th>
                      <th className="border border-slate-300 py-3.5 px-4">Date of Birth</th>
                      <th className="border border-slate-300 py-3.5 px-4">Baptism Date</th>
                      <th className="border border-slate-300 py-3.5 px-4">Officiating Pastor</th>
                      <th className="border border-slate-300 py-3.5 px-4">Parents Details</th>
                      <th className="border border-slate-300 py-3.5 px-4 text-center">Baptism Card</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-normal text-slate-800">
                    {members.length > 0 ? (
                      members.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50 transition">
                          <td className="border border-slate-300 py-3 px-4 font-semibold text-slate-900">{m.full_name}</td>
                          <td className="border border-slate-300 py-3 px-4">{m.gender}</td>
                          <td className="border border-slate-300 py-3 px-4">{m.date_of_birth || 'N/A'}</td>
                          <td className="border border-slate-300 py-3 px-4 text-blue-900 font-medium">{m.baptism_date || 'N/A'}</td>
                          <td className="border border-slate-300 py-3 px-4 text-slate-800">{m.officiating_pastor || 'N/A'}</td>
                          <td className="border border-slate-300 py-3 px-4 text-xs">
                            <div>F: {m.father_name || 'N/A'}</div>
                            <div>M: {m.mother_name || 'N/A'}</div>
                          </td>
                          <td className="border border-slate-300 py-3 px-4 text-center">
                            {m.baptism_card ? (
                              <a
                                href={m.baptism_card}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200 font-semibold hover:bg-blue-100"
                              >
                                <FileText size={14} /> View Card
                              </a>
                            ) : (
                              <span className="text-slate-400 text-xs italic">None</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="text-center py-10 text-slate-400 font-medium text-sm">
                          No baptism records found matching your query.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 5: PROFESSION OF FAITH TAB */}
            {activeSubTab === 'pof' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left border-collapse border border-slate-300 text-sm">
                  <thead>
                    <tr className="bg-slate-100 font-bold uppercase text-slate-800">
                      <th className="border border-slate-300 py-3.5 px-4">Member Name</th>
                      <th className="border border-slate-300 py-3.5 px-4">Former Church / Faith</th>
                      <th className="border border-slate-300 py-3.5 px-4">Phone</th>
                      <th className="border border-slate-300 py-3.5 px-4">Citizenship</th>
                      <th className="border border-slate-300 py-3.5 px-4">Year Joined</th>
                      <th className="border border-slate-300 py-3.5 px-4 text-center">Supporting Documents</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-normal text-slate-800">
                    {members.length > 0 ? (
                      members.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50 transition">
                          <td className="border border-slate-300 py-3 px-4 font-semibold text-slate-900">{m.full_name}</td>
                          <td className="border border-slate-300 py-3 px-4 text-purple-900 font-medium">{m.former_faith || 'ACMS Adjustment'}</td>
                          <td className="border border-slate-300 py-3 px-4">{m.phone_number || 'N/A'}</td>
                          <td className="border border-slate-300 py-3 px-4">{m.citizenship || 'Kenyan'}</td>
                          <td className="border border-slate-300 py-3 px-4">{m.year_joined || m.date_joined}</td>
                          <td className="border border-slate-300 py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {m.previous_church_letter && (
                                <a
                                  href={m.previous_church_letter}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200 font-semibold hover:bg-purple-100"
                                >
                                  <Paperclip size={13} /> Previous Letter
                                </a>
                              )}
                              {m.parents_consent_letter && (
                                <a
                                  href={m.parents_consent_letter}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-semibold hover:bg-slate-100"
                                >
                                  <Paperclip size={13} /> Parents Letter
                                </a>
                              )}
                              {!m.previous_church_letter && !m.parents_consent_letter && (
                                <span className="text-slate-400 text-xs italic">None</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                       
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* PAGINATION FOOTER */}
        <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm font-normal text-slate-600">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>Show</span>
            <select
              value={itemsPerPage}
              onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 text-sm focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
            <span className="text-slate-400 sm:border-l sm:pl-3 sm:ml-1">
              Showing {totalCount > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to {Math.min(currentPage * itemsPerPage, totalCount)} of {totalCount.toLocaleString()} records
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-2 border rounded-xl hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>

            {getVisiblePages().map((page, index, array) => (
              <React.Fragment key={page}>
                {index > 0 && page - array[index - 1] > 1 && (
                  <span className="px-1.5 text-slate-400">...</span>
                )}
                <button
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer text-sm ${
                    currentPage === page
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {page}
                </button>
              </React.Fragment>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-2 border rounded-xl hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* EXPORT REGISTRY BAR */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/60">
          

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={handleExportExcel}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Download size={16} /> Export to Excel (CSV)
            </button>
            <button
              onClick={handleExportPDF}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-950 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Printer size={16} /> Download PDF Report
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: VIEW TRANSFER REQUEST DETAILS (READ-ONLY) */}
      {isViewRequestModalOpen && selectedRequestRow && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <FileCheck2 className="text-emerald-400" size={20} /> ACMS Transfer Request File
              </h3>
              <button onClick={() => setIsViewRequestModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm font-normal">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400 uppercase font-mono">ACMS Reference</div>
                  <div className="font-mono font-bold text-slate-800">{selectedRequestRow.acms_ref}</div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getTransferStatusBadge(selectedRequestRow.status)}`}>
                  {selectedRequestRow.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">Member Name</div>
                  <div className="font-bold text-slate-900">{selectedRequestRow.member_name}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Direction</div>
                  <div className="font-semibold text-slate-800">{selectedRequestRow.request_type} Transfer</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Phone Number</div>
                  <div className="font-medium text-slate-800">{selectedRequestRow.phone_number || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Email Address</div>
                  <div className="font-medium text-slate-800">{selectedRequestRow.email || 'N/A'}</div>
                </div>
              </div>

              <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 space-y-2">
                <div className="text-xs font-bold uppercase text-emerald-900">Church & Conference Mapping</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><span className="text-slate-500">Other Church:</span> <strong>{selectedRequestRow.other_church}</strong></div>
                  <div><span className="text-slate-500">Conference:</span> <strong>{selectedRequestRow.conference}</strong></div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500">Reason for Request</div>
                <p className="text-xs bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-700 italic">
                  "{selectedRequestRow.reason || 'No specific reason logged.'}"
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs border-t pt-3">
                <div><span className="text-slate-500">CBM Minute:</span> <span className="font-mono font-semibold">{selectedRequestRow.cbm_minute || '—'}</span></div>
                <div><span className="text-slate-500">Board Minute:</span> <span className="font-mono font-semibold">{selectedRequestRow.board_minute || '—'}</span></div>
                <div><span className="text-slate-500">1st Reading:</span> {selectedRequestRow.first_reading_date || '—'}</div>
                <div><span className="text-slate-500">2nd Reading:</span> {selectedRequestRow.second_reading_date || '—'}</div>
              </div>

              <div className="pt-4 flex items-center justify-end border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsViewRequestModalOpen(false)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-950 text-white font-medium rounded-xl cursor-pointer"
                >
                  Close File
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}