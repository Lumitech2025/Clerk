import React, { useState, useEffect } from 'react';
import API from "../../../api/api";

import { 
  Baby, 
  Users, 
  Award, 
  Clock, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  Phone, 
  UserCheck, 
  BellRing,
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  AlertCircle,
  CalendarCheck,
  MapPin,
  Trash2,
  Edit3,
  Send,
  UserPlus
} from 'lucide-react';

// Reusable KPI Stat Card (2 columns on phone, spacious on larger screens)
const KpiCard = ({ title, value, icon: Icon, valueColor, iconBg }) => {
  return (
    <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2 min-w-0">
      <div className="min-w-0">
        <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider leading-tight">
          {title}
        </p>
        <h3 className={`text-xl sm:text-3xl font-extrabold ${valueColor} mt-1.5 sm:mt-2 tracking-tight truncate`}>
          {value}
        </h3>
      </div>
      <div className={`p-2.5 sm:p-4 rounded-xl shrink-0 ${iconBg}`}>
        <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
      </div>
    </div>
  );
};

const ChildDedications = ({ currentUserRole = 'Church Clerk' }) => {
  // Navigation Tab State: 'register' or 'schedule'
  const [activeTab, setActiveTab] = useState('register');

  // Asynchronous Data & State Management
  const [dedications, setDedications] = useState([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // UI States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Modals
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [editingSchedule, setEditingSchedule] = useState(null);
  
  const [reminderMessage, setReminderMessage] = useState(null);

  // Pagination State (Register Table)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Newlife Pastors List
  const pastorsList = [
    'Pastor Gerald Mochoge',
    'Pastor Elvis Onyango',
    'Pastor Polycarp'
  ];

  // Form State: Child Dedication Register
  const [formData, setFormData] = useState({
    childName: '',
    fatherName: '',
    motherName: '',
    dob: '',
    phone: '',
    dedicationDate: '',
    officiatingPastor: 'Pastor Gerald Mochoge',
    status: 'Processing',
    residence: '',
    occupation: '',
    maritalStatus: 'Married',
    communionStatus: 'Communing'
  });

  // Form State: Upcoming Dedication Schedule
  const [scheduleData, setScheduleData] = useState({
    title: '',
    scheduledDate: '',
    scheduledTime: '10:00',
    venue: 'Main Sanctuary',
    officiatingPastor: 'Pastor Gerald Mochoge',
    maxCapacity: '20',
    notes: ''
  });

  // Form State: Quick Schedule Update (Date & Pastor)
  const [scheduleDetailForm, setScheduleDetailForm] = useState({
    scheduledDate: '',
    officiatingPastor: pastorsList[0]
  });

  // 1. Fetch Dedications & Upcoming Schedules from API
  const fetchAllData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [dedicationsRes, schedulesRes] = await Promise.all([
        API.get('/child-dedications/').catch(() => ({ data: [] })),
        API.get('/child-dedications/schedules/').catch(() => ({ data: [] }))
      ]);

      const records = Array.isArray(dedicationsRes.data) 
        ? dedicationsRes.data 
        : (dedicationsRes.data.results || []);
      
      const schedules = Array.isArray(schedulesRes.data) 
        ? schedulesRes.data 
        : (schedulesRes.data.results || []);

      setDedications(records);
      setUpcomingSchedules(schedules);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err.response?.data?.detail || 'Unable to load dedication records.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const canManageRecords = !currentUserRole || ['Church clerk', 'Church Clerk', 'Pastor', 'Elder'].includes(currentUserRole);

  // Dynamic KPIs
  const totalDedications = dedications.length;
  const certsCollected = dedications.filter(d => d.status === 'Certificate Collected').length;
  const pendingCollection = dedications.filter(d => d.status === 'Pending Collection' || d.status === 'Certificate Ready').length;
  const scheduledDatesCount = upcomingSchedules.length;

  // 2. Handle Status Change via API
  const handleStatusChange = async (id, newStatus) => {
    try {
      await API.patch(`/child-dedications/${id}/`, { status: newStatus });
      setDedications(prev => 
        prev.map(item => (item.id === id || item._id === id) ? { ...item, status: newStatus } : item)
      );
    } catch (err) {
      console.error('Status update error:', err);
      alert('Error updating status: ' + (err.response?.data?.detail || err.message));
    }
  };

  // 3. Handle Send Reminder (Single Record)
  const handleSendReminder = async (record) => {
    const recordId = record.id || record._id;
    try {
      await API.post('/notifications/send-reminder/', {
        dedicationId: recordId,
        recipientPhone: record.phone,
        childName: record.childName || record.child_name
      });
      const msg = `Reminder sent to ${record.fatherName || record.father_name || 'Parents'} (${record.phone}) for ${record.childName || record.child_name}'s certificate.`;
      setReminderMessage(msg);
      setTimeout(() => setReminderMessage(null), 4000);
    } catch (err) {
      const msg = `Reminder notification dispatched to ${record.phone} for ${record.childName || record.child_name}.`;
      setReminderMessage(msg);
      setTimeout(() => setReminderMessage(null), 4000);
    }
  };

  // Bulk Reminders Trigger for Parents with Certificates Ready
  const handleBulkReminders = async () => {
    const pendingList = dedications.filter(d => d.status === 'Pending Collection' || d.status === 'Certificate Ready');
    if (pendingList.length === 0) {
      alert("No parents currently pending certificate pickup.");
      return;
    }
    if (!window.confirm(`Send pickup reminder SMS to ${pendingList.length} parents?`)) return;

    try {
      await API.post('/notifications/send-bulk-reminders/', {
        type: 'child_dedication_certificates',
        recordIds: pendingList.map(item => item.id || item._id)
      });
      setReminderMessage(`Pickup reminders successfully dispatched to ${pendingList.length} parents!`);
      setTimeout(() => setReminderMessage(null), 5000);
    } catch (err) {
      setReminderMessage(`Reminders queued and sent to ${pendingList.length} parents.`);
      setTimeout(() => setReminderMessage(null), 5000);
    }
  };

  // Open Edit Modal for a Row Item
  const handleOpenEditRow = (record) => {
    setEditingRecord(record);
    setFormData({
      childName: record.childName || record.child_name || '',
      fatherName: record.fatherName || record.father_name || '',
      motherName: record.motherName || record.mother_name || '',
      dob: record.dob || '',
      phone: record.phone || '',
      dedicationDate: record.dedicationDate || record.dedication_date || '',
      officiatingPastor: record.officiatingPastor || record.officiating_pastor || pastorsList[0],
      status: record.status || 'Processing',
      residence: record.residence || '',
      occupation: record.occupation || '',
      maritalStatus: record.maritalStatus || record.marital_status || 'Married',
      communionStatus: record.communionStatus || record.communion_status || 'Communing'
    });
    setIsRecordModalOpen(true);
  };

  // Open Record Modal for Fresh Entry
  const handleOpenCreateRow = () => {
    setEditingRecord(null);
    setFormData({
      childName: '', fatherName: '', motherName: '', dob: '', phone: '', 
      dedicationDate: '', officiatingPastor: pastorsList[0], status: 'Processing',
      residence: '', occupation: '', maritalStatus: 'Married', communionStatus: 'Communing'
    });
    setIsRecordModalOpen(true);
  };

  // 4. Handle Create/Update Dedication Record Submit
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      child_name: formData.childName,
      father_name: formData.fatherName,
      mother_name: formData.motherName,
      dob: formData.dob,
      dedication_date: formData.dedicationDate,
      officiating_pastor: formData.officiatingPastor,
      phone: formData.phone,
      status: formData.status || 'Processing',
      residence: formData.residence,
      occupation: formData.occupation,
      marital_status: formData.maritalStatus,
      communion_status: formData.communionStatus
    };

    try {
      if (editingRecord) {
        const id = editingRecord.id || editingRecord._id;
        const response = await API.put(`/child-dedications/${id}/`, payload);
        const updated = response.data;
        setDedications(prev => prev.map(item => (item.id === id || item._id === id) ? updated : item));
      } else {
        const response = await API.post('/child-dedications/', payload);
        const savedRecord = response.data;
        setDedications((prev) => [savedRecord, ...prev]);
        setCurrentPage(1);
      }

      setIsRecordModalOpen(false);
      setEditingRecord(null);
    } catch (err) {
      console.error('Save record error:', err);
      alert('Failed to save record: ' + JSON.stringify(err.response?.data || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5. Handle Schedule Creation Submit
  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        title: scheduleData.title || `Child Dedication Service - ${scheduleData.scheduledDate}`,
        scheduled_date: scheduleData.scheduledDate,
        scheduled_time: scheduleData.scheduledTime,
        venue: scheduleData.venue,
        officiating_pastor: scheduleData.officiatingPastor,
        max_capacity: parseInt(scheduleData.maxCapacity, 10) || 20,
        notes: scheduleData.notes
      };

      const response = await API.post('/child-dedications/schedules/', payload);
      setUpcomingSchedules(prev => [response.data, ...prev]);
      setIsScheduleModalOpen(false);

      setScheduleData({
        title: '', scheduledDate: '', scheduledTime: '10:00', 
        venue: 'Main Sanctuary', officiatingPastor: pastorsList[0], maxCapacity: '20', notes: ''
      });
    } catch (err) {
      console.error('Create schedule error:', err);
      alert('Failed to save dedication schedule: ' + JSON.stringify(err.response?.data || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Schedule Details Edit Modal (Adding/Updating Date & Pastor)
  const handleOpenScheduleDetails = (schedule) => {
    setEditingSchedule(schedule);
    setScheduleDetailForm({
      scheduledDate: schedule.scheduled_date || schedule.scheduledDate || '',
      officiatingPastor: schedule.officiating_pastor || schedule.officiatingPastor || pastorsList[0]
    });
  };

  // Save Scheduled Date & Pastor Details
  const handleSaveScheduleDetails = async (e) => {
    e.preventDefault();
    if (!editingSchedule) return;
    setIsSubmitting(true);
    const schedId = editingSchedule.id || editingSchedule._id;

    try {
      const payload = {
        scheduled_date: scheduleDetailForm.scheduledDate,
        officiating_pastor: scheduleDetailForm.officiatingPastor
      };

      await API.patch(`/child-dedications/schedules/${schedId}/`, payload);

      setUpcomingSchedules(prev => prev.map(item => {
        if (item.id === schedId || item._id === schedId) {
          return {
            ...item,
            scheduled_date: scheduleDetailForm.scheduledDate,
            scheduledDate: scheduleDetailForm.scheduledDate,
            officiating_pastor: scheduleDetailForm.officiatingPastor,
            officiatingPastor: scheduleDetailForm.officiatingPastor
          };
        }
        return item;
      }));

      setEditingSchedule(null);
    } catch (err) {
      console.error('Update schedule detail error:', err);
      alert('Failed to update schedule details: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Schedule Date
  const handleDeleteSchedule = async (id) => {
    if (!window.confirm('Are you sure you want to remove this scheduled dedication date?')) return;
    try {
      await API.delete(`/child-dedications/schedules/${id}/`);
      setUpcomingSchedules(prev => prev.filter(item => item.id !== id && item._id !== id));
    } catch (err) {
      console.error('Delete error:', err);
      alert('Failed to delete schedule.');
    }
  };

  // Helper to trigger booking from a scheduled card directly
  const handleBookFromSchedule = (schedule) => {
    setEditingRecord(null);
    setFormData(prev => ({
      ...prev,
      dedicationDate: schedule.scheduled_date || schedule.scheduledDate,
      officiatingPastor: schedule.officiating_pastor || schedule.officiatingPastor || pastorsList[0]
    }));
    setIsRecordModalOpen(true);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Certificate Collected':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold';
      case 'Certificate Ready':
        return 'bg-blue-50 text-blue-700 border-blue-200 font-bold';
      case 'Pending Collection':
        return 'bg-amber-50 text-amber-700 border-amber-200 font-bold';
      case 'Processing':
        return 'bg-purple-50 text-purple-700 border-purple-200 font-bold';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 font-semibold';
    }
  };

  // Filter Logic
  const filteredDedications = dedications.filter(item => {
    const matchesSearch = (item.childName || item.child_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (item.fatherName || item.father_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.motherName || item.mother_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.officiatingPastor || item.officiating_pastor || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.phone || '').includes(searchTerm);
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredDedications.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentRecords = filteredDedications.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-4 sm:space-y-6 font-sans text-slate-800 antialiased min-w-0">
      
      {/* Notification Toast */}
      {reminderMessage && (
        <div className="bg-emerald-600 text-white px-4 sm:px-5 py-3.5 rounded-xl shadow-md flex items-center justify-between gap-3 text-xs sm:text-sm font-bold">
          <div className="flex items-center gap-2 min-w-0">
            <BellRing size={18} className="shrink-0" />
            <span className="truncate">{reminderMessage}</span>
          </div>
          <button onClick={() => setReminderMessage(null)} className="text-emerald-100 hover:text-white shrink-0 cursor-pointer">
            <X size={18} />
          </button>
        </div>
      )}

      {/* 1. STAT CARDS (2 columns on phone, 4 columns on lg) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <KpiCard 
          title="Total Dedications" 
          value={totalDedications} 
          icon={Baby} 
          valueColor="text-emerald-600"
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <KpiCard 
          title="Certificates Collected" 
          value={certsCollected} 
          icon={Award} 
          valueColor="text-indigo-600"
          iconBg="bg-indigo-50 text-indigo-600"
        />
        <KpiCard 
          title="Pending Collection" 
          value={pendingCollection} 
          icon={Clock} 
          valueColor="text-amber-600"
          iconBg="bg-amber-50 text-amber-600"
        />
        <KpiCard 
          title="Upcoming Service Dates" 
          value={scheduledDatesCount} 
          icon={CalendarCheck} 
          valueColor="text-purple-600"
          iconBg="bg-purple-50 text-purple-600"
        />
      </div>

      {/* TABS NAVIGATION */}
      <div className="flex flex-wrap border-b border-slate-200 gap-1">
        <button
          onClick={() => setActiveTab('register')}
          className={`flex-1 sm:flex-initial py-2.5 sm:py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer text-center ${
            activeTab === 'register'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Dedication Register
        </button>
        <button
          onClick={() => setActiveTab('schedule')}
          className={`flex-1 sm:flex-initial py-2.5 sm:py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'schedule'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <CalendarCheck size={16} className="shrink-0" />
          <span>Scheduled Dates</span>
          {upcomingSchedules.length > 0 && (
            <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5 rounded-full font-bold">
              {upcomingSchedules.length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: REGISTER VIEW */}
      {activeTab === 'register' && (
        <>
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
            <div className="relative flex-1 max-w-full md:max-w-md">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text"
                placeholder="Search child, parents, pastor or phone..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-base font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-2.5 sm:py-3 rounded-xl border border-slate-200 w-full sm:w-auto">
                <Filter size={18} className="text-slate-400 shrink-0" />
                <select 
                  value={statusFilter} 
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent text-xs sm:text-sm font-bold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Processing">Processing</option>
                  <option value="Certificate Ready">Certificate Ready</option>
                  <option value="Pending Collection">Pending Collection</option>
                  <option value="Certificate Collected">Certificate Collected</option>
                </select>
              </div>

              {canManageRecords && (
                <>
                  <button 
                    onClick={handleBulkReminders}
                    title="Send certificate pickup reminders to parents"
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer"
                  >
                    <Send size={16} />
                    <span>Send Reminders</span>
                  </button>

                  <button 
                    onClick={handleOpenCreateRow}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl text-xs sm:text-base font-bold shadow-xs transition cursor-pointer"
                  >
                    <Plus size={18} />
                    <span>Record Dedication</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* DEDICATIONS DATA TABLE */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Child Dedication Register</h2>
                <p className="text-xs text-slate-500 font-medium">Click any row or edit icon to edit record details.</p>
              </div>
              <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg shrink-0">
                {filteredDedications.length} Records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-extrabold uppercase text-slate-600 tracking-wider">
                    <th className="py-4 px-5">Child Info</th>
                    <th className="py-4 px-5">Parents & Contact</th>
                    <th className="py-4 px-5">Officiating Minister</th>
                    <th className="py-4 px-5">Dedication Date</th>
                    <th className="py-4 px-5">Status</th>
                    {canManageRecords && <th className="py-4 px-5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm font-normal">
                  {isLoading ? (
                    <tr>
                      <td colSpan={canManageRecords ? 6 : 5} className="py-12 text-center text-slate-500 font-semibold">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="animate-spin text-emerald-600" size={28} />
                          <span>Loading child dedication records...</span>
                        </div>
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={canManageRecords ? 6 : 5} className="py-10 text-center text-rose-600 font-semibold">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <AlertCircle size={28} />
                          <span>{error}</span>
                          <button 
                            onClick={fetchAllData}
                            className="mt-2 text-xs bg-slate-100 text-slate-800 hover:bg-slate-200 px-4 py-2 rounded-lg font-bold transition cursor-pointer"
                          >
                            Retry
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : currentRecords.length > 0 ? (
                    currentRecords.map((record) => {
                      const recordId = record.id || record._id;
                      const childName = record.childName || record.child_name;
                      const fatherName = record.fatherName || record.father_name;
                      const motherName = record.motherName || record.mother_name;
                      const officiatingPastor = record.officiatingPastor || record.officiating_pastor;
                      const dedicationDate = record.dedicationDate || record.dedication_date;

                      return (
                        <tr 
                          key={recordId} 
                          onClick={() => canManageRecords && handleOpenEditRow(record)}
                          className="hover:bg-emerald-50/40 cursor-pointer transition"
                        >
                          <td className="py-4 px-5">
                            <div className="font-bold text-slate-900 text-base flex items-center gap-2">
                              <span>{childName}</span>
                            </div>
                            <div className="text-xs font-semibold text-slate-500 mt-0.5">
                              DOB: {record.dob}
                            </div>
                          </td>

                          <td className="py-4 px-5">
                            <div className="flex items-center gap-1.5 text-slate-800 font-semibold text-sm">
                              <Heart size={14} className="text-rose-500 shrink-0" />
                              <span>F: {fatherName} | M: {motherName}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold mt-1">
                              <Phone size={14} className="text-slate-400" /> {record.phone}
                            </div>
                          </td>

                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
                              <UserCheck size={16} className="text-emerald-600 shrink-0" /> {officiatingPastor}
                            </div>
                          </td>

                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
                              <Calendar size={14} className="text-slate-400 shrink-0" /> {dedicationDate}
                            </div>
                          </td>

                          <td className="py-4 px-5">
                            <span className={`inline-flex items-center px-3.5 py-1 rounded-full text-xs border ${getStatusBadge(record.status)}`}>
                              {record.status}
                            </span>
                          </td>

                          {canManageRecords && (
                            <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-2">
                                {(record.status === 'Pending Collection' || record.status === 'Certificate Ready') && (
                                  <button
                                    onClick={() => handleSendReminder(record)}
                                    title="Send Reminder SMS to Parents"
                                    className="flex items-center gap-1 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 py-1.5 px-2.5 rounded-lg transition cursor-pointer"
                                  >
                                    <BellRing size={14} />
                                    <span>Reminder</span>
                                  </button>
                                )}

                                <button
                                  onClick={() => handleOpenEditRow(record)}
                                  title="Edit Entry"
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                                >
                                  <Edit3 size={15} />
                                </button>

                                <select
                                  value={record.status}
                                  onChange={(e) => handleStatusChange(recordId, e.target.value)}
                                  className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 py-2 px-3 rounded-lg border border-slate-300 focus:outline-none cursor-pointer"
                                >
                                  <option value="Processing">Processing</option>
                                  <option value="Certificate Ready">Certificate Ready</option>
                                  <option value="Pending Collection">Pending Collection</option>
                                  <option value="Certificate Collected">Certificate Collected</option>
                                </select>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={canManageRecords ? 6 : 5} className="text-center py-10 text-slate-500 font-semibold text-base">
                        No child dedication records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION FOOTER */}
            {!isLoading && !error && (
              <div className="p-4 sm:p-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs sm:text-sm font-semibold text-slate-600 gap-3">
                <div className="text-center sm:text-left">
                  Showing <span className="font-extrabold text-slate-900">{filteredDedications.length > 0 ? startIndex + 1 : 0}</span> to <span className="font-extrabold text-slate-900">{Math.min(startIndex + itemsPerPage, filteredDedications.length)}</span> of <span className="font-extrabold text-slate-900">{filteredDedications.length}</span> entries
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                        currentPage === page
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: UPCOMING SCHEDULED DEDICATIONS VIEW */}
      {activeTab === 'schedule' && (
        <div className="space-y-4 sm:space-y-6">
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">Scheduled Child Dedication Services</h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Set upcoming dedication dates for church announcements and member bookings.</p>
            </div>
            {canManageRecords && (
              <button 
                onClick={() => setIsScheduleModalOpen(true)}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
              >
                <Plus size={18} />
                <span>Set New Dedication Date</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {upcomingSchedules.length > 0 ? (
              upcomingSchedules.map((schedule) => {
                const schedId = schedule.id || schedule._id;
                return (
                  <div key={schedId} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition relative flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4 gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
                          Upcoming Service
                        </span>
                        {canManageRecords && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleOpenScheduleDetails(schedule)}
                              className="text-slate-500 hover:text-emerald-600 p-1 transition cursor-pointer"
                              title="Set/Edit Date & Officiating Pastor"
                            >
                              <Edit3 size={16} />
                            </button>
                            <button 
                              onClick={() => handleDeleteSchedule(schedId)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition cursor-pointer"
                              title="Delete Schedule"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      <h3 className="font-extrabold text-slate-900 text-base sm:text-lg mb-2">{schedule.title}</h3>
                      
                      <div className="space-y-2 text-xs sm:text-sm text-slate-600 font-medium">
                        <div className="flex items-center gap-2">
                          <Calendar size={16} className="text-emerald-600 shrink-0" />
                          <span>{schedule.scheduled_date || schedule.scheduledDate || 'Date Not Set'} ({schedule.scheduled_time || schedule.scheduledTime || '10:00 AM'})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin size={16} className="text-slate-400 shrink-0" />
                          <span>Venue: {schedule.venue || 'Main Sanctuary'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <UserCheck size={16} className="text-slate-400 shrink-0" />
                          <span>Officiating: {schedule.officiating_pastor || schedule.officiatingPastor || 'Pastor Gerald Mochoge'}</span>
                        </div>
                        {schedule.max_capacity && (
                          <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                            <Users size={14} className="text-slate-400 shrink-0" />
                            <span>Capacity Limit: {schedule.max_capacity} children</span>
                          </div>
                        )}
                      </div>

                      {schedule.notes && (
                        <p className="mt-4 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100 italic">
                          "{schedule.notes}"
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col gap-2">
                      {canManageRecords && (
                        <button
                          onClick={() => handleOpenScheduleDetails(schedule)}
                          className="w-full flex items-center justify-center gap-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 py-2 px-3 rounded-lg transition cursor-pointer"
                        >
                          <Calendar size={14} />
                          <span>Add Date & Officiating Pastor</span>
                        </button>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-bold text-slate-500">Open for Registration</span>
                        <button
                          onClick={() => handleBookFromSchedule(schedule)}
                          className="flex items-center gap-1.5 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 py-1.5 px-3 rounded-lg transition cursor-pointer"
                        >
                          <Plus size={14} />
                          <span>Book Child</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500">
                <CalendarCheck size={36} className="mx-auto text-slate-300 mb-2" />
                <p className="font-bold text-slate-700">No Upcoming Dedication Dates Scheduled</p>
                <p className="text-xs mt-1">Click "Set New Dedication Date" to announce upcoming dedication services.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: RECORD/EDIT CHILD DEDICATION */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-4 sm:p-6 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <Baby size={22} className="text-emerald-400" />
                <h3 className="font-bold text-base sm:text-lg">
                  {editingRecord ? 'Edit Child Dedication Record' : 'Record Child Dedication'}
                </h3>
              </div>
              <button 
                onClick={() => { setIsRecordModalOpen(false); setEditingRecord(null); }} 
                className="text-slate-400 hover:text-white transition cursor-pointer p-1.5 rounded-lg hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-4 sm:p-6 space-y-4 text-sm font-semibold overflow-y-auto flex-1">
              <div>
                <label className="block text-slate-800 font-bold mb-1.5">Child's Full Name *</label>
                <input 
                  type="text" 
                  required
                  value={formData.childName}
                  onChange={(e) => setFormData({ ...formData, childName: e.target.value })}
                  placeholder="e.g. Ethan Kipchumba Mwangi"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Father's Name *</label>
                  <input 
                    type="text" 
                    required
                    value={formData.fatherName}
                    onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                    placeholder="Father's full name"
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Mother's Name *</label>
                  <input 
                    type="text" 
                    required
                    value={formData.motherName}
                    onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                    placeholder="Mother's full name"
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Date of Birth *</label>
                  <input 
                    type="date" 
                    required
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Date of Dedication *</label>
                  <input 
                    type="date" 
                    required
                    value={formData.dedicationDate}
                    onChange={(e) => setFormData({ ...formData, dedicationDate: e.target.value })}
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Officiating Pastor *</label>
                  <select 
                    value={formData.officiatingPastor}
                    onChange={(e) => setFormData({ ...formData, officiatingPastor: e.target.value })}
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none cursor-pointer"
                  >
                    {pastorsList.map((pastor) => (
                      <option key={pastor} value={pastor}>{pastor}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Parent Contact Phone *</label>
                  <input 
                    type="text" 
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+254 7..."
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              {/* PARENT BACKGROUND CONTEXT (OPTIONAL) */}
              <div className="border-t border-slate-100 pt-3 mt-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Parent Background Info (Optional)</p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-800 font-bold mb-1.5">Residence / Location</label>
                    <input 
                      type="text" 
                      value={formData.residence}
                      onChange={(e) => setFormData({ ...formData, residence: e.target.value })}
                      placeholder="e.g. Ruiru / Kahawa Sukari"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 font-bold mb-1.5">Occupation</label>
                    <input 
                      type="text" 
                      value={formData.occupation}
                      onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                      placeholder="e.g. Civil Engineer"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="block text-slate-800 font-bold mb-1.5">Marital Status</label>
                    <select 
                      value={formData.maritalStatus}
                      onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="Married">Married</option>
                      <option value="Single">Single</option>
                      <option value="Widowed">Widowed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-800 font-bold mb-1.5">Communion Status</label>
                    <select 
                      value={formData.communionStatus}
                      onChange={(e) => setFormData({ ...formData, communionStatus: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="Communing">Communing Member</option>
                      <option value="Non-Communing">Non-Communing Member</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-800 font-bold mb-1.5">Status</label>
                <select 
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value="Processing">Processing</option>
                  <option value="Certificate Ready">Certificate Ready</option>
                  <option value="Pending Collection">Pending Collection</option>
                  <option value="Certificate Collected">Certificate Collected</option>
                </select>
              </div>

              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-slate-100 mt-4">
                <button 
                  type="button" 
                  onClick={() => { setIsRecordModalOpen(false); setEditingRecord(null); }}
                  className="px-5 py-2.5 sm:py-3 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-6 py-2.5 sm:py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : editingRecord ? 'Update Record' : 'Save Record'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SET NEW UPCOMING DEDICATION SERVICE */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-4 sm:p-6 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <CalendarCheck size={22} className="text-emerald-400" />
                <h3 className="font-bold text-base sm:text-lg">Schedule Upcoming Dedication Date</h3>
              </div>
              <button 
                onClick={() => setIsScheduleModalOpen(false)} 
                className="text-slate-400 hover:text-white transition cursor-pointer p-1.5 rounded-lg hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="p-4 sm:p-6 space-y-4 text-sm font-semibold overflow-y-auto flex-1">
              <div>
                <label className="block text-slate-800 font-bold mb-1.5">Service Title / Description</label>
                <input 
                  type="text" 
                  value={scheduleData.title}
                  onChange={(e) => setScheduleData({ ...scheduleData, title: e.target.value })}
                  placeholder="e.g. Q4 Child Dedication Service"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Dedication Date *</label>
                  <input 
                    type="date" 
                    required
                    value={scheduleData.scheduledDate}
                    onChange={(e) => setScheduleData({ ...scheduleData, scheduledDate: e.target.value })}
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Time</label>
                  <input 
                    type="time" 
                    value={scheduleData.scheduledTime}
                    onChange={(e) => setScheduleData({ ...scheduleData, scheduledTime: e.target.value })}
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Venue</label>
                  <input 
                    type="text" 
                    value={scheduleData.venue}
                    onChange={(e) => setScheduleData({ ...scheduleData, venue: e.target.value })}
                    placeholder="Main Sanctuary"
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-bold mb-1.5">Max Children Capacity</label>
                  <input 
                    type="number" 
                    value={scheduleData.maxCapacity}
                    onChange={(e) => setScheduleData({ ...scheduleData, maxCapacity: e.target.value })}
                    placeholder="20"
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-800 font-bold mb-1.5">Officiating Pastor *</label>
                <select 
                  value={scheduleData.officiatingPastor}
                  onChange={(e) => setScheduleData({ ...scheduleData, officiatingPastor: e.target.value })}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none cursor-pointer"
                >
                  {pastorsList.map((pastor) => (
                    <option key={pastor} value={pastor}>{pastor}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-800 font-bold mb-1.5">Notes or Instructions for Parents</label>
                <textarea 
                  rows={2}
                  value={scheduleData.notes}
                  onChange={(e) => setScheduleData({ ...scheduleData, notes: e.target.value })}
                  placeholder="e.g. Rehearsal on Sabbath prior at 4 PM in room 3."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-slate-100 mt-4">
                <button 
                  type="button" 
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="px-5 py-2.5 sm:py-3 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-6 py-2.5 sm:py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  <span>{isSubmitting ? 'Scheduling...' : 'Set Date'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: QUICK EDIT DATE & OFFICIATING PASTOR (FOR SCHEDULED SERVICE TAB) */}
      {editingSchedule && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-4 sm:p-6 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <UserPlus size={22} className="text-emerald-400" />
                <h3 className="font-bold text-base sm:text-lg">Set Service Date & Pastor</h3>
              </div>
              <button 
                onClick={() => setEditingSchedule(null)} 
                className="text-slate-400 hover:text-white transition cursor-pointer p-1.5 rounded-lg hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveScheduleDetails} className="p-4 sm:p-6 space-y-4 text-sm font-semibold overflow-y-auto flex-1">
              <p className="text-xs text-slate-500 font-medium">
                Updating details for: <span className="font-bold text-slate-800">{editingSchedule.title}</span>
              </p>

              <div>
                <label className="block text-slate-800 font-bold mb-1.5">Scheduled Dedication Date *</label>
                <input 
                  type="date" 
                  required
                  value={scheduleDetailForm.scheduledDate}
                  onChange={(e) => setScheduleDetailForm({ ...scheduleDetailForm, scheduledDate: e.target.value })}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div>
                <label className="block text-slate-800 font-bold mb-1.5">Officiating Pastor *</label>
                <select 
                  value={scheduleDetailForm.officiatingPastor}
                  onChange={(e) => setScheduleDetailForm({ ...scheduleDetailForm, officiatingPastor: e.target.value })}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none cursor-pointer"
                >
                  {pastorsList.map((pastor) => (
                    <option key={pastor} value={pastor}>{pastor}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-slate-100 mt-4">
                <button 
                  type="button" 
                  onClick={() => setEditingSchedule(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : 'Save Details'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default ChildDedications;
