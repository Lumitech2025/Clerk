import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Droplets,
  Award,
  Clock,
  Search,
  Calendar,
  Phone,
  Mail,
  MapPin,
  UserCheck,
  X,
  ChevronLeft,
  ChevronRight,
  Send,
  Loader2,
  Download,
  Printer,
  MessageSquare,
  ClipboardList,
  CheckCircle,
  RotateCcw
} from 'lucide-react';

import API from '../../../api/api';

const KpiCard = ({ title, value, icon: Icon, accentBar, valueColor, iconBg }) => (
  <div className="relative bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex items-start sm:items-center justify-between gap-2 sm:gap-3 min-w-0">
    <div className={`absolute inset-x-0 top-0 h-1 ${accentBar}`} />
    <div className="min-w-0 flex-1">
      <p className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-snug break-words">
        {title}
      </p>
      <h3 className={`text-2xl sm:text-3xl font-bold ${valueColor} mt-1.5 tracking-tight truncate`}>
        {value}
      </h3>
    </div>
    <div className={`p-2 sm:p-3 rounded-xl shrink-0 ${iconBg}`}>
      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
    </div>
  </div>
);

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

const BaptismsModule = ({ currentUserRole = 'Church Clerk' }) => {
  // Active Tab State: 'register' (from MemberRecord) | 'requests' (from BaptismRecord)
  const [activeTab, setActiveTab] = useState('register');

  // Register (MemberRecord) State
  const [members, setMembers] = useState([]);
  const [totalBaptismsCount, setTotalBaptismsCount] = useState(0);
  const [venues, setVenues] = useState([]);
  const [pastors, setPastors] = useState([]);

  // Baptism Requests (BaptismRecord) State
  const [portalBaptisms, setPortalBaptisms] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Multi-Selection State
  const [selectedIds, setSelectedIds] = useState([]);

  // SMS Modal & Dispatch State
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  const [smsTargetRecords, setSmsTargetRecords] = useState([]);
  const [smsMessage, setSmsMessage] = useState('');
  const [sendingSms, setSendingSms] = useState(false);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [venueFilter, setVenueFilter] = useState('All');
  const [pastorFilter, setPastorFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [onlyDated, setOnlyDated] = useState(true);

  // Pagination State (Server-side for Register)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Edit / Process Request Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    fullName: '',
    gender: 'Male',
    dob: '',
    phone: '',
    email: '',
    fatherName: '',
    fatherPhone: '',
    motherName: '',
    motherPhone: '',
    officiatingPastor: '',
    placeOfBaptism: 'Newlife Main Sanctuary',
    baptismDate: '',
    cbmMinuteNo: '',
    status: 'Processing',
    baptismInfoForm: null,
    baptismCard: null
  });

  // Deduplicated, sorted dropdown options
  const uniqueVenues = useMemo(
    () =>
      Array.from(
        new Map(
          venues
            .map((v) => String(v || '').trim())
            .filter(Boolean)
            .map((v) => [v.toLowerCase(), v])
        ).values()
      ).sort((a, b) => a.localeCompare(b)),
    [venues]
  );

  const canonicalizePastorClient = (raw = '') => {
    const cleaned = raw.replace(/\s+/g, ' ').trim();
    if (!cleaned) return '';
    const low = cleaned.toLowerCase().replace(/`/g, "'");
    if (low === 'pastor') return ' ';
    if (low === 'pr. jacob akal' || low === 'jacob akal') return 'Pr. Jacob Akali';
    if (low === 'elvis otieno anyango') return 'Elvis Otieno Onyango';
    if (low === 'timothy ondigi guto' || low === 'pr. guto') return 'Pr. Timothy Guto';
    return cleaned;
  };

  const uniquePastors = useMemo(
    () =>
      Array.from(
        new Map(
          pastors
            .map((p) => canonicalizePastorClient(String(p || '')))
            .filter(Boolean)
            .map((p) => [p.toLowerCase(), p])
        ).values()
      ).sort((a, b) => a.localeCompare(b)),
    [pastors]
  );

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    venueFilter !== 'All' ||
    pastorFilter !== 'All' ||
    Boolean(dateFilter) ||
    onlyDated;

  const handleResetFilters = () => {
    setSearchTerm('');
    setVenueFilter('All');
    setPastorFilter('All');
    setDateFilter('');
    setOnlyDated(true);
    setCurrentPage(1);
  };

  // Fetch Baptized Members from MemberRecord (ordered latest baptism_date first)
  const fetchBaptizedMembers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        joining_method: 'Baptism',
        ordering: '-baptism_date',
        page: currentPage,
        page_size: itemsPerPage
      };
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (venueFilter !== 'All') params.baptism_location = venueFilter;
      if (pastorFilter !== 'All') params.officiating_pastor = pastorFilter;
      if (dateFilter) params.baptism_date = dateFilter;
      if (onlyDated) params.has_baptism_date = 'true';

      const response = await API.get('/member-records/', { params });
      const data = response.data;

      if (data && Array.isArray(data.results)) {
        setMembers(data.results);
        setTotalBaptismsCount(data.count);
      } else if (Array.isArray(data)) {
        setMembers(data);
        setTotalBaptismsCount(data.length);
      } else {
        setMembers([]);
        setTotalBaptismsCount(0);
      }
      setError(null);
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, searchTerm, venueFilter, pastorFilter, dateFilter, onlyDated]);

  // Fetch Unique Venues & Officiating Pastors for Dropdowns
  const fetchFilterOptions = useCallback(async () => {
    try {
      const [venueRes, pastorRes] = await Promise.allSettled([
        API.get('/member-records/baptism-venues/'),
        API.get('/member-records/baptism-pastors/')
      ]);

      if (venueRes.status === 'fulfilled' && Array.isArray(venueRes.value.data)) {
        setVenues(venueRes.value.data);
      }
      if (pastorRes.status === 'fulfilled' && Array.isArray(pastorRes.value.data)) {
        setPastors(pastorRes.value.data);
      }
    } catch {
      // Optional endpoints
    }
  }, []);

  // Fetch Baptism Requests & Certificate Tracking from BaptismRecord
  const fetchPortalRequests = useCallback(async () => {
    try {
      const response = await API.get('/baptisms/');
      const data = response.data;
      setPortalBaptisms(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Failed to fetch baptism requests:', err);
    }
  }, []);

  useEffect(() => {
    fetchPortalRequests();
    fetchFilterOptions();
  }, [fetchPortalRequests, fetchFilterOptions]);

  useEffect(() => {
    fetchBaptizedMembers();
  }, [fetchBaptizedMembers]);

  // Requests submitted from Member Portal (Processing / Pending Pastor Assignment)
  const baptismRequests = portalBaptisms.filter(
    (b) => b.status === 'Processing' || b.officiating_pastor === 'Pending Assignment' || !b.cbm_minute_no
  );

  const filteredRequests = baptismRequests.filter((item) => {
    const name = item.fullName || item.full_name || '';
    const phone = item.phone || '';
    const email = item.email || '';
    return (
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      phone.includes(searchTerm) ||
      email.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Pagination Calculation
  const activeTotalCount = activeTab === 'register' ? totalBaptismsCount : filteredRequests.length;
  const totalPages = Math.ceil(activeTotalCount / itemsPerPage) || 1;
  const currentRecords =
    activeTab === 'register'
      ? members
      : filteredRequests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Checkbox Multi-Selection Handlers
  const handleSelectAllOnPage = () => {
    const currentPageIds = currentRecords.map((r) => r.id);
    const allSelected = currentPageIds.length > 0 && currentPageIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !currentPageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...currentPageIds])));
    }
  };

  const handleToggleSelectOne = (id, e) => {
    if (e) e.stopPropagation();
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  // Open Bulk SMS Modal
  const handleOpenBulkSmsModal = () => {
    const targets = members.filter((m) => selectedIds.includes(m.id));
    setSmsTargetRecords(targets);
    setSmsMessage('Greetings from Newlife Church Clerk Desk! Please be reminded regarding your baptism record.');
    setIsSmsModalOpen(true);
  };

  // Open Single Candidate SMS Modal
  const handleOpenSingleSmsModal = (record, e) => {
    if (e) e.stopPropagation();
    setSmsTargetRecords([record]);
    setSmsMessage(
      `Dear ${record.full_name}, greetings from Newlife Church Clerk Desk regarding your baptism record. God bless you!`
    );
    setIsSmsModalOpen(true);
  };

  // Execute SMS Send
  const handleSendSms = async () => {
    if (!smsMessage.trim() || smsTargetRecords.length === 0) return;
    setSendingSms(true);

    try {
      const recipientIds = smsTargetRecords.map((r) => r.id);
      await API.post('/baptisms/send-bulk-sms/', {
        recipient_ids: recipientIds,
        message: smsMessage
      });

      alert(`SMS successfully dispatched to ${smsTargetRecords.length} participant(s)!`);
      setIsSmsModalOpen(false);
      setSelectedIds([]);
    } catch (err) {
      alert(`Failed to send SMS: ${err.response?.data?.detail || err.message}`);
    } finally {
      setSendingSms(false);
    }
  };

  // Open modal and populate candidate details from baptism request
  const handleProcessRequest = (request, e) => {
    if (e) e.stopPropagation();
    setEditingId(request.id);
    setFormData({
      fullName: request.full_name || request.fullName || '',
      gender: request.gender || 'Male',
      dob: request.dob || request.date_of_birth || '',
      phone: request.phone || '',
      email: request.email || '',
      fatherName: request.father_name || '',
      fatherPhone: request.father_phone || '',
      motherName: request.mother_name || '',
      motherPhone: request.mother_phone || '',
      officiatingPastor:
        request.officiating_pastor && request.officiating_pastor !== 'Pending Assignment'
          ? request.officiating_pastor
          : '',
      placeOfBaptism: request.place_of_baptism || 'Newlife Main Sanctuary',
      baptismDate: request.baptism_date || '',
      cbmMinuteNo: request.cbm_minute_no || '',
      status: request.status || 'Processing',
      baptismInfoForm: null,
      baptismCard: null
    });
    setIsModalOpen(true);
  };

  // Submit Handler (Update Baptism Request)
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!editingId) return;
    setSubmitting(true);

    try {
      const hasFiles = Boolean(formData.baptismInfoForm || formData.baptismCard);
      let payload;
      let config = {};

      if (hasFiles) {
        payload = new FormData();
        payload.append('full_name', formData.fullName);
        payload.append('gender', formData.gender);
        if (formData.dob) payload.append('dob', formData.dob);
        payload.append('phone', formData.phone);
        payload.append('email', formData.email || '');
        payload.append('father_name', formData.fatherName || '');
        payload.append('father_phone', formData.fatherPhone || '');
        payload.append('mother_name', formData.motherName || '');
        payload.append('mother_phone', formData.motherPhone || '');
        payload.append('officiating_pastor', formData.officiatingPastor);
        payload.append('place_of_baptism', formData.placeOfBaptism);
        payload.append('baptism_date', formData.baptismDate);
        payload.append('cbm_minute_no', formData.cbmMinuteNo || '');
        payload.append('status', formData.status);
        if (formData.baptismInfoForm) payload.append('baptism_info_form', formData.baptismInfoForm);
        if (formData.baptismCard) payload.append('baptism_card', formData.baptismCard);
        config = { headers: { 'Content-Type': 'multipart/form-data' } };
      } else {
        payload = {
          full_name: formData.fullName,
          gender: formData.gender,
          dob: formData.dob || null,
          phone: formData.phone,
          email: formData.email || '',
          father_name: formData.fatherName || '',
          father_phone: formData.fatherPhone || '',
          mother_name: formData.motherName || '',
          mother_phone: formData.motherPhone || '',
          officiating_pastor: formData.officiatingPastor,
          place_of_baptism: formData.placeOfBaptism,
          baptism_date: formData.baptismDate,
          cbm_minute_no: formData.cbmMinuteNo || '',
          status: formData.status
        };
      }

      await API.patch(`/baptisms/${editingId}/`, payload, config);
      setIsModalOpen(false);
      fetchPortalRequests();
      fetchBaptizedMembers();
    } catch (err) {
      alert(`Failed to update baptism record: ${err.response?.data?.detail || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Export Current Page to CSV
  const handleExportCSV = () => {
    const headers = [
      'Full Name',
      'Gender',
      'Date of Birth',
      'Phone Number',
      'Email',
      'Officiating Pastor',
      'Baptism Date',
      'Venue'
    ];
    const rows = members.map((m) => [
      `"${m.full_name || ''}"`,
      `"${m.gender || ''}"`,
      `"${m.date_of_birth || ''}"`,
      `"${m.phone_number || ''}"`,
      `"${m.email || ''}"`,
      `"${m.officiating_pastor || ''}"`,
      `"${m.baptism_date || ''}"`,
      `"${m.baptism_location || ''}"`
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Baptism_Register_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Current Page to PDF / Print
  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const tableHtml = `
      <html>
        <head>
          <title>Baptism Register Export</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h2 { text-align: center; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 11px; }
            th { background-color: #f1f5f9; font-weight: bold; }
          </style>
        </head>
        <body>
          <h2>Newlife SDA Church - Official Baptism Register</h2>
          <table>
            <thead>
              <tr>
                <th>Full Name</th>
                <th>Gender</th>
                <th>Date of Birth</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Officiating Pastor</th>
                <th>Baptism Date</th>
                <th>Venue</th>
              </tr>
            </thead>
            <tbody>
              ${members
                .map(
                  (m) => `
                <tr>
                  <td>${m.full_name || ''}</td>
                  <td>${m.gender || ''}</td>
                  <td>${m.date_of_birth || '—'}</td>
                  <td>${m.phone_number || '—'}</td>
                  <td>${m.email || '—'}</td>
                  <td>${m.officiating_pastor || '—'}</td>
                  <td>${m.baptism_date || '—'}</td>
                  <td>${m.baptism_location || '—'}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    printWindow.document.write(tableHtml);
    printWindow.document.close();
    printWindow.print();
  };

  const getVisiblePages = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = new Set([1, 2, currentPage - 1, currentPage, currentPage + 1, totalPages - 1, totalPages]);
    return Array.from(pages)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
  };

  const isAllCurrentPageSelected =
    currentRecords.length > 0 && currentRecords.every((r) => selectedIds.includes(r.id));

  return (
    <div className="font-sans space-y-5 text-slate-800 text-sm leading-relaxed min-w-0">
      {/* 1. KPI STAT CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          title="Total Baptisms"
          value={totalBaptismsCount.toLocaleString()}
          icon={Droplets}
          accentBar="bg-emerald-500"
          valueColor="text-slate-900"
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <KpiCard
          title="Baptism Requests"
          value={baptismRequests.length}
          icon={ClipboardList}
          accentBar="bg-cyan-500"
          valueColor="text-cyan-700"
          iconBg="bg-cyan-50 text-cyan-600"
        />
        <KpiCard
          title="Certificates Collected"
          value={portalBaptisms.filter((b) => b.status === 'Certificate Collected').length}
          icon={Award}
          accentBar="bg-indigo-500"
          valueColor="text-indigo-700"
          iconBg="bg-indigo-50 text-indigo-600"
        />
        <KpiCard
          title="Pending Collection"
          value={portalBaptisms.filter((b) => ['Pending Collection', 'Certificate Ready'].includes(b.status)).length}
          icon={Clock}
          accentBar="bg-amber-500"
          valueColor="text-amber-700"
          iconBg="bg-amber-50 text-amber-600"
        />
      </div>

      {/* TOGGLE TAB SYSTEM */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => {
              setActiveTab('register');
              setCurrentPage(1);
            }}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition cursor-pointer ${
              activeTab === 'register'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Droplets size={16} className={activeTab === 'register' ? 'text-emerald-400' : 'text-slate-400'} />
            <span>Baptisms</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                activeTab === 'register' ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {totalBaptismsCount.toLocaleString()}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('requests');
              setCurrentPage(1);
            }}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ClipboardList size={16} className={activeTab === 'requests' ? 'text-cyan-400' : 'text-slate-400'} />
            <span>Baptism Requests</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                activeTab === 'requests' ? 'bg-cyan-500/25 text-cyan-300' : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {baptismRequests.length}
            </span>
          </button>
        </div>

        <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 pr-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          {activeTab === 'register' ? 'Official Church Roll · Latest First' : 'Pending Baptism Requests'}
        </span>
      </div>

      {/* 2. FILTERS & EXPORT TOOLBAR */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-full md:max-w-md">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={
                activeTab === 'register'
                  ? 'Search name, pastor, venue, or phone...'
                  : 'Search applicant, phone, or email...'
              }
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 bg-slate-50/80 border border-slate-200/80 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 focus:bg-white transition"
            />
          </div>

          {/* EXPORT BUTTONS */}
          {activeTab === 'register' && (
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <button
                onClick={handleExportCSV}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-4 py-2 rounded-xl shadow-xs transition cursor-pointer"
              >
                <Download size={16} /> <span>Export CSV</span>
              </button>
              <button
                onClick={handleExportPDF}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-950 text-white font-semibold text-sm px-4 py-2 rounded-xl shadow-xs transition cursor-pointer"
              >
                <Printer size={16} /> <span>Print / PDF</span>
              </button>
            </div>
          )}
        </div>

        {/* SECOND ROW FILTERS: Venue, Officiating Pastor, Date, Dated Toggle, Reset */}
        {activeTab === 'register' && (
          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
            {/* Venue Filter */}
            <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 w-full sm:w-auto">
              <MapPin size={16} className="text-emerald-600 shrink-0" />
              <select
                value={venueFilter}
                onChange={(e) => {
                  setVenueFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="All">All Venues</option>
                {uniqueVenues.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            {/* Officiating Pastor Filter */}
            <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 w-full sm:w-auto">
              <UserCheck size={16} className="text-indigo-600 shrink-0" />
              <select
                value={pastorFilter}
                onChange={(e) => {
                  setPastorFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="All">All Officiating Pastors</option>
                {uniquePastors.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Baptism Date Filter */}
            <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 w-full sm:w-auto">
              <Calendar size={16} className="text-slate-400 shrink-0" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
              />
              {dateFilter && (
                <button
                  onClick={() => {
                    setDateFilter('');
                    setCurrentPage(1);
                  }}
                  className="text-slate-400 hover:text-slate-600 shrink-0 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Dated Records Toggle */}
            <label className="inline-flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 text-sm font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyDated}
                onChange={(e) => {
                  setOnlyDated(e.target.checked);
                  setCurrentPage(1);
                }}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>With Baptism Date</span>
            </label>

            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. FLOATING BULK ACTION BAR */}
      {selectedIds.length > 0 && activeTab === 'register' && (
        <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500 text-slate-950 font-bold text-xs px-2.5 py-1 rounded-lg shrink-0">
              {selectedIds.length} Selected
            </div>
            <span className="text-xs text-slate-300 font-medium">Members selected from Baptism Register</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleOpenBulkSmsModal}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <Send size={14} />
              <span>Send SMS ({selectedIds.length})</span>
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="text-xs text-slate-400 hover:text-white px-3 py-2 rounded-lg transition cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: BAPTISM REGISTER (FROM MEMBER RECORDS) */}
      {activeTab === 'register' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-emerald-50/40 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Baptism Register</h2>
              <p className="text-xs text-slate-500">Synced from ACMS Member Records · Sorted by latest baptism date</p>
            </div>
            <span className="text-xs font-semibold bg-white text-slate-700 px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
              {totalBaptismsCount.toLocaleString()} Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left border-collapse border-t border-slate-200 text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-xs font-bold uppercase text-slate-800">
                  <th className="py-3.5 px-3 text-center w-11">
                    <input
                      type="checkbox"
                      checked={isAllCurrentPageSelected}
                      onChange={handleSelectAllOnPage}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4">Full Name</th>
                  <th className="py-3.5 px-3 text-center">Gender</th>
                  <th className="py-3.5 px-3">Date of Birth</th>
                  <th className="py-3.5 px-4">Phone Number</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Officiating Pastor</th>
                  <th className="py-3.5 px-3">Baptism Date</th>
                  <th className="py-3.5 px-4">Venue</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="text-center py-14">
                      <div className="flex items-center justify-center gap-2 text-slate-500 font-medium">
                        <Loader2 className="animate-spin text-emerald-600" size={20} />
                        <span>Loading baptism records...</span>
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={10} className="text-center py-10 text-rose-500 font-semibold">
                      {error}
                    </td>
                  </tr>
                ) : currentRecords.length > 0 ? (
                  currentRecords.map((record) => {
                    const isSelected = selectedIds.includes(record.id);

                    return (
                      <tr
                        key={record.id}
                        className={`hover:bg-slate-50 transition-colors ${isSelected ? 'bg-emerald-50/50' : ''}`}
                      >
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleToggleSelectOne(record.id, e)}
                            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs flex items-center justify-center shrink-0 border border-slate-200">
                              {getInitials(record.full_name)}
                            </div>
                            <span className="font-semibold text-slate-900">{record.full_name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              record.gender === 'Female'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                : 'bg-sky-50 text-sky-700 border border-sky-200/70'
                            }`}
                          >
                            {record.gender || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                          {record.date_of_birth || <span className="text-slate-300">—</span>}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-800">
                          {record.phone_number || <span className="text-slate-300">—</span>}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-[210px] truncate" title={record.email || ''}>
                          {record.email || <span className="text-slate-300">—</span>}
                        </td>
                        <td className="py-3 px-4 text-slate-800">
                          {record.officiating_pastor || <span className="text-slate-300">—</span>}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {record.baptism_date ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold text-xs border border-emerald-200/70">
                              {record.baptism_date}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {record.baptism_location || <span className="text-slate-300">—</span>}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={(e) => handleOpenSingleSmsModal(record, e)}
                            disabled={!record.phone_number}
                            className="bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200/80 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-xs px-2.5 py-1.5 rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                            title="Send SMS Reminder"
                          >
                            <Send size={12} /> Reminder
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-slate-400 font-medium text-sm">
                      No baptism records found matching current criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: BAPTISM REQUESTS */}
      {activeTab === 'requests' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Baptism Requests</h2>
            <span className="text-xs font-semibold bg-cyan-50 text-cyan-700 px-3 py-1 rounded-lg border border-cyan-200 shrink-0">
              {filteredRequests.length} Pending
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-xs font-bold uppercase text-slate-800">
                  <th className="py-3.5 px-4">Candidate Name</th>
                  <th className="py-3.5 px-4">Date of Birth (DOB)</th>
                  <th className="py-3.5 px-4 text-center">Gender</th>
                  <th className="py-3.5 px-4">Phone Number</th>
                  <th className="py-3.5 px-4">Email Address</th>
                  <th className="py-3.5 px-4 text-center">Action / Process</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {currentRecords.length > 0 ? (
                  currentRecords.map((req) => (
                    <tr
                      key={req.id}
                      className="hover:bg-cyan-50/30 transition cursor-pointer"
                      onClick={(e) => handleProcessRequest(req, e)}
                    >
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {req.full_name || req.fullName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {req.dob || req.date_of_birth || 'Not Specified'}
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs ${
                            req.gender === 'Female'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {req.gender}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <Phone size={13} className="text-slate-400" />
                          <span>{req.phone}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Mail size={13} className="text-slate-400" />
                          <span>{req.email || 'N/A'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={(e) => handleProcessRequest(req, e)}
                          className="bg-cyan-600 hover:bg-cyan-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded-xl transition inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <CheckCircle size={14} />
                          <span>Approve / Process</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 font-medium">
                      No pending baptism requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAGINATION FOOTER */}
      <div className="bg-white px-5 py-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between text-sm font-normal text-slate-600 gap-3">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span>Show</span>
          <select
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 text-sm focus:outline-none cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span>entries</span>
          <span className="text-slate-400 sm:border-l sm:pl-3 sm:ml-1">
            Showing {activeTotalCount > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{' '}
            {Math.min(currentPage * itemsPerPage, activeTotalCount)} of{' '}
            <strong className="text-slate-900">{activeTotalCount.toLocaleString()}</strong> records
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 disabled:opacity-40 transition cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>

          {getVisiblePages().map((page, index, array) => (
            <React.Fragment key={page}>
              {index > 0 && page - array[index - 1] > 1 && <span className="px-1.5 text-slate-400">...</span>}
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
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 disabled:opacity-40 transition cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* MODAL: BULK / SINGLE SMS DISPATCH */}
      {isSmsModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 p-4 sm:p-5 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <MessageSquare size={20} className="text-emerald-400" />
                <h3 className="font-semibold text-base">
                  {smsTargetRecords.length === 1
                    ? 'Send SMS Notification'
                    : `Dispatch SMS to ${smsTargetRecords.length} Recipients`}
                </h3>
              </div>
              <button onClick={() => setIsSmsModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-2">Recipients List</label>
                <div className="max-h-28 overflow-y-auto bg-slate-50 border border-slate-200 rounded-xl p-3 divide-y divide-slate-100">
                  {smsTargetRecords.map((r, i) => (
                    <div key={i} className="py-1 flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-slate-900 truncate">{r.full_name}</span>
                      <span className="text-slate-500 font-mono shrink-0">{r.phone_number || r.phone}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-2">Message Body *</label>
                <textarea
                  rows={4}
                  value={smsMessage}
                  onChange={(e) => setSmsMessage(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-600"
                  placeholder="Type message content here..."
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSmsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendSms}
                  disabled={sendingSms || !smsMessage.trim()}
                  className="flex items-center justify-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-semibold text-sm rounded-xl shadow-xs transition cursor-pointer"
                >
                  {sendingSms ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                  <span>{sendingSms ? 'Dispatching...' : 'Send Message Now'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROCESS / APPROVE BAPTISM REQUEST */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-4 sm:p-5 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <Droplets size={20} className="text-emerald-400" />
                <h3 className="font-semibold text-base">Process / Finalize Baptism Request</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white transition p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 space-y-4 text-sm overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Gender *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Officiating Pastor *</label>
                  <input
                    type="text"
                    required
                    value={formData.officiatingPastor}
                    onChange={(e) => setFormData({ ...formData, officiatingPastor: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Baptism Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.baptismDate}
                    onChange={(e) => setFormData({ ...formData, baptismDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Venue *</label>
                  <input
                    type="text"
                    required
                    value={formData.placeOfBaptism}
                    onChange={(e) => setFormData({ ...formData, placeOfBaptism: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">CBM Minute No.</label>
                  <input
                    type="text"
                    value={formData.cbmMinuteNo}
                    onChange={(e) => setFormData({ ...formData, cbmMinuteNo: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="Processing">Processing</option>
                    <option value="Certificate Ready">Certificate Ready</option>
                    <option value="Pending Collection">Pending Collection</option>
                    <option value="Certificate Collected">Certificate Collected</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-slate-200 mt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium text-sm hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl shadow-xs transition cursor-pointer disabled:bg-emerald-400"
                >
                  {submitting && <Loader2 className="animate-spin" size={16} />}
                  <span>{submitting ? 'Saving...' : 'Update Request'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BaptismsModule;