import React, { useState, useEffect, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import API from '../../../api/api';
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
  UserPlus,
  UploadCloud,
  FileSpreadsheet,
  Download,
  Printer,
  CheckCircle2,
  CheckSquare,
  Square,
} from 'lucide-react';

// --- HELPERS: EXCEL DATE & ROW PARSING FOR CHILD DEDICATION FORM ---
const formatExcelDate = (rawVal) => {
  if (!rawVal) return null;

  let dateObj = null;
  if (typeof rawVal === 'number') {
    const parsed = XLSX.SSF.parse_date_code(rawVal);
    if (parsed && parsed.y > 1910 && parsed.y < 2100) {
      dateObj = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
    }
  } else {
    const str = String(rawVal).trim();
    if (!str || ['nan', 'none', 'n/a', '-'].includes(str.toLowerCase())) return null;
    const attempt = new Date(str);
    if (!isNaN(attempt.getTime()) && attempt.getUTCFullYear() > 1910 && attempt.getUTCFullYear() < 2100) {
      dateObj = attempt;
    }
  }

  if (!dateObj || isNaN(dateObj.getTime())) return null;
  return dateObj.toISOString().split('T')[0];
};

const normalizeGender = (rawGender) => {
  const val = String(rawGender || '').trim().toLowerCase();
  if (val === 'male' || val === 'm' || val === 'boy') return 'Male';
  if (val === 'female' || val === 'f' || val === 'girl') return 'Female';
  return null;
};

const parseDedicationExcelRows = (rawRows) => {
  return rawRows
    .map((row) => {
      const first = String(row["Baby's First Name"] || row['First Name'] || row['child_first_name'] || '').trim();
      const middle = String(row["Baby's Middle Name"] || row['Middle Name'] || row['child_middle_name'] || '').trim();
      const last = String(row["Baby's Last Name"] || row['Last Name'] || row['child_last_name'] || '').trim();
      const combinedName = [first, middle, last].filter(Boolean).join(' ').trim();
      const childName = String(row['Child Name'] || row['child_name'] || combinedName).trim();

      const fatherName = String(
        row["Father's/Male Guardian's Full Name"] || row["Father's Name"] || row['father_name'] || ''
      ).trim();
      const motherName = String(
        row["Mother's/Female Guardian's Full Name"] || row["Mother's Name"] || row['mother_name'] || ''
      ).trim();
      const phone = String(
        row["Parent(s)/Guardian's Mobile Phone Number"] || row['Phone'] || row['phone'] || ''
      ).trim();

      if (!childName && !fatherName && !motherName) return null;

      const dob = formatExcelDate(row["Baby's Date of Birth"] || row['DOB'] || row['dob']);
      const dedicationDate = formatExcelDate(
        row['Day Of Dedication'] || row['Dedication Date'] || row['dedication_date']
      );
      const officiatingPastor = String(
        row['Officiating pastor/Elder'] || row['Officiating Pastor'] || row['officiating_pastor'] || ''
      ).trim();

      return {
        child_name: childName || 'Unnamed Child',
        gender: normalizeGender(row['Gender'] || row['gender']),
        dob,
        father_name: fatherName || null,
        mother_name: motherName || null,
        phone,
        dedication_date: dedicationDate,
        officiating_pastor: officiatingPastor || null,
        status: dedicationDate ? 'Certificate Ready' : 'Processing',
      };
    })
    .filter(Boolean);
};

// Reusable KPI Stat Card (standardized typography)
const KpiCard = ({ title, value, icon: Icon, valueColor, iconBg }) => (
  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3 min-w-0">
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider leading-tight">
        {title}
      </p>
      <h3 className={`text-2xl sm:text-3xl font-bold ${valueColor} mt-1.5 tracking-tight tabular-nums truncate`}>
        {value}
      </h3>
    </div>
    <div className={`p-3 rounded-xl shrink-0 ${iconBg}`}>
      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
    </div>
  </div>
);

const DEFAULT_PASTORS = [
  'Pr. Jacob Akali',
  'Pr. Kennedy Ombati',
  'Pr. Dickson Kateeti',
  'Pastor Gerald Mochoge',
  'Pastor Elvis Onyango',
  'Pastor Polycarp',
];

const ChildDedications = ({ currentUserRole = 'Church Clerk' }) => {
  const [activeTab, setActiveTab] = useState('register');

  // Data & async state
  const [dedications, setDedications] = useState([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [pastorFilter, setPastorFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');

  // Multi-select state for bulk reminders
  const [selectedIds, setSelectedIds] = useState([]);
  const [isSendingBulk, setIsSendingBulk] = useState(false);
  const [isExportingAll, setIsExportingAll] = useState(false);

  // Modals
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [editingSchedule, setEditingSchedule] = useState(null);

  const [reminderMessage, setReminderMessage] = useState(null);

  // Excel upload state
  const [uploadFile, setUploadFile] = useState(null);
  const [parsedUploadRows, setParsedUploadRows] = useState([]);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0, status: '' });

  // Pagination (Register Table)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Record form state
  const [formData, setFormData] = useState({
    childName: '',
    gender: 'Male',
    fatherName: '',
    motherName: '',
    dob: '',
    phone: '',
    email: '',
    dedicationDate: '',
    officiatingPastor: DEFAULT_PASTORS[0],
    status: 'Processing',
  });

  // Schedule form state
  const [scheduleData, setScheduleData] = useState({
    title: '',
    scheduledDate: '',
    scheduledTime: '10:00',
    venue: 'Main Sanctuary',
    officiatingPastor: DEFAULT_PASTORS[0],
    maxCapacity: '20',
    notes: '',
  });

  const [scheduleDetailForm, setScheduleDetailForm] = useState({
    scheduledDate: '',
    officiatingPastor: DEFAULT_PASTORS[0],
  });

  const getRecordId = (record) => record.id ?? record._id;

  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [dedicationsRes, schedulesRes] = await Promise.all([
        API.get('/child-dedications/', { params: { page_size: 1000 } }).catch(() => ({ data: [] })),
        API.get('/child-dedications/schedules/').catch(() => ({ data: [] })),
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
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const normalizedRole = String(currentUserRole || '').trim().toLowerCase();
  const canManageRecords =
    !normalizedRole ||
    ['church clerk', 'clerk', 'pastor', 'elder', 'admin', 'administrator', 'superuser'].includes(
      normalizedRole
    );

  // Dynamic filter options
  const pastorOptions = useMemo(() => {
    const set = new Set(DEFAULT_PASTORS);
    dedications.forEach((d) => {
      const p = (d.officiating_pastor || d.officiatingPastor || '').trim();
      if (p) set.add(p);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [dedications]);

  const yearOptions = useMemo(() => {
    const years = new Set();
    dedications.forEach((d) => {
      const dateStr = d.dedication_date || d.dedicationDate || d.dob || '';
      const yr = String(dateStr).slice(0, 4);
      if (/^\d{4}$/.test(yr)) years.add(yr);
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [dedications]);

  // KPIs
  const totalDedications = dedications.length;
  const certsCollected = dedications.filter((d) => d.status === 'Certificate Collected').length;
  const pendingCollection = dedications.filter(
    (d) => d.status === 'Pending Collection' || d.status === 'Certificate Ready'
  ).length;
  const scheduledDatesCount = upcomingSchedules.length;

  // Filtered rows
  const filteredDedications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return dedications.filter((item) => {
      const childName = (item.child_name || item.childName || '').toLowerCase();
      const fatherName = (item.father_name || item.fatherName || '').toLowerCase();
      const motherName = (item.mother_name || item.motherName || '').toLowerCase();
      const pastor = (item.officiating_pastor || item.officiatingPastor || '').toLowerCase();
      const phone = String(item.phone || '').toLowerCase();
      const dedicationDate = item.dedication_date || item.dedicationDate || item.dob || '';

      const matchesSearch =
        !q ||
        childName.includes(q) ||
        fatherName.includes(q) ||
        motherName.includes(q) ||
        pastor.includes(q) ||
        phone.includes(q);

      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchesPastor =
        pastorFilter === 'All' ||
        (item.officiating_pastor || item.officiatingPastor || '') === pastorFilter;
      const matchesGender = genderFilter === 'All' || (item.gender || '') === genderFilter;
      const matchesYear = yearFilter === 'All' || String(dedicationDate).startsWith(yearFilter);

      return matchesSearch && matchesStatus && matchesPastor && matchesGender && matchesYear;
    });
  }, [dedications, searchTerm, statusFilter, pastorFilter, genderFilter, yearFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredDedications.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentRecords = filteredDedications.slice(startIndex, startIndex + itemsPerPage);

  // Selection helpers
  const pageIds = currentRecords.map((r) => getRecordId(r)).filter((id) => id != null);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const selectAllFiltered = () => {
    const ids = filteredDedications.map((r) => getRecordId(r)).filter((id) => id != null);
    setSelectedIds(ids);
  };

  // Status update
  const handleStatusChange = async (id, newStatus) => {
    try {
      await API.patch(`/child-dedications/${id}/`, { status: newStatus });
      setDedications((prev) =>
        prev.map((item) => (getRecordId(item) === id ? { ...item, status: newStatus } : item))
      );
    } catch (err) {
      console.error('Status update error:', err);
      alert('Error updating status: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Single reminder
  const handleSendReminder = async (record) => {
    const recordId = getRecordId(record);
    const childName = record.child_name || record.childName;
    try {
      const res = await API.post(`/child-dedications/${recordId}/send-reminder/`);
      setReminderMessage(
        res.data?.message || `Reminder sent to ${record.phone} for ${childName}'s certificate.`
      );
    } catch (err) {
      console.error('Reminder error:', err);
      setReminderMessage(
        err.response?.data?.error || `Failed to dispatch reminder for ${childName}.`
      );
    }
    setTimeout(() => setReminderMessage(null), 5000);
  };

  // Bulk reminders for selected entries
  const handleSendSelectedReminders = async () => {
    if (selectedIds.length === 0) {
      alert('Select at least one dedication entry to send reminders.');
      return;
    }

    const targets = dedications.filter((d) => selectedIds.includes(getRecordId(d)));
    const withPhones = targets.filter((d) => String(d.phone || '').trim().length > 0);
    if (withPhones.length === 0) {
      alert('None of the selected entries have a parent phone number.');
      return;
    }

    if (!window.confirm(`Send certificate collection reminders to ${withPhones.length} selected entries?`)) {
      return;
    }

    setIsSendingBulk(true);
    try {
      const res = await API.post('/child-dedications/bulk-send-reminders/', {
        ids: withPhones.map((d) => getRecordId(d)),
      });
      const sentCount = res.data?.sent_count ?? withPhones.length;
      setReminderMessage(`Certificate reminders dispatched for ${sentCount} selected entries.`);
      setSelectedIds([]);
    } catch (err) {
      console.error('Bulk reminder error:', err);
      alert('Bulk reminder failed: ' + (err.response?.data?.error || err.response?.data?.detail || err.message));
    } finally {
      setIsSendingBulk(false);
      setTimeout(() => setReminderMessage(null), 6000);
    }
  };

  // Excel parsing for "Upload New Data"
  const handleExcelSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadFile(file);
    setIsParsingExcel(true);
    setUploadProgress({ current: 0, total: 0, status: '' });

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames.includes('Form Responses 1')
        ? 'Form Responses 1'
        : workbook.SheetNames[0];
      const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
      setParsedUploadRows(parseDedicationExcelRows(rawRows));
    } catch (err) {
      console.error('Excel parse error:', err);
      alert('Unable to parse spreadsheet. Please choose a valid .xlsx, .xls, or .csv file.');
      setParsedUploadRows([]);
    } finally {
      setIsParsingExcel(false);
    }
  };

  const handleConfirmExcelUpload = async () => {
    if (!parsedUploadRows.length) return;

    setIsSubmitting(true);
    const total = parsedUploadRows.length;
    setUploadProgress({ current: 0, total, status: 'Uploading dedication records...' });

    let created = 0;
    try {
      for (let i = 0; i < total; i += 1) {
        await API.post('/child-dedications/', parsedUploadRows[i]);
        created += 1;
        if (created % 10 === 0 || created === total) {
          setUploadProgress({
            current: created,
            total,
            status: `Imported ${created} of ${total} dedication records...`,
          });
        }
      }

      await fetchAllData();
      setTimeout(() => {
        setIsUploadModalOpen(false);
        setUploadFile(null);
        setParsedUploadRows([]);
        setUploadProgress({ current: 0, total: 0, status: '' });
      }, 900);
    } catch (err) {
      console.error('Excel upload error:', err);
      alert(`Upload interrupted at ${created}/${total}: ${err.response?.data?.detail || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fetch complete dataset for full export
  const fetchAllDedicationsForExport = async () => {
    setIsExportingAll(true);
    try {
      const res = await API.get('/child-dedications/', { params: { page_size: 10000 } });
      return Array.isArray(res.data) ? res.data : (res.data.results || dedications);
    } catch {
      return dedications;
    } finally {
      setIsExportingAll(false);
    }
  };

  const handleDownloadFullExcel = async () => {
    const allRows = await fetchAllDedicationsForExport();
    if (!allRows.length) {
      alert('No child dedication records to download.');
      return;
    }

    const formatted = allRows.map((r, idx) => ({
      'S/No.': idx + 1,
      "Child's Full Name": r.child_name || r.childName || '',
      Gender: r.gender || '',
      'Date of Birth': r.dob || '',
      "Father's Name": r.father_name || r.fatherName || '',
      "Mother's Name": r.mother_name || r.motherName || '',
      'Parent Phone(s)': r.phone || '',
      'Date of Dedication': r.dedication_date || r.dedicationDate || '',
      'Officiating Pastor': r.officiating_pastor || r.officiatingPastor || '',
      Status: r.status || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(formatted);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Child Dedications');
    XLSX.writeFile(workbook, `child_dedications_full_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleDownloadFullPDF = async () => {
    const allRows = await fetchAllDedicationsForExport();
    if (!allRows.length) {
      alert('No child dedication records to export.');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const rowsHtml = allRows
      .map(
        (r, i) => `
          <tr>
            <td>${i + 1}</td>
            <td><strong>${r.child_name || r.childName || ''}</strong></td>
            <td>${r.gender || '—'}</td>
            <td>${r.dob || '—'}</td>
            <td>${r.father_name || r.fatherName || '—'}</td>
            <td>${r.mother_name || r.motherName || '—'}</td>
            <td>${r.phone || '—'}</td>
            <td>${r.dedication_date || r.dedicationDate || '—'}</td>
            <td>${r.officiating_pastor || r.officiatingPastor || '—'}</td>
            <td>${r.status || ''}</td>
          </tr>`
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Child Dedications Full Register</title>
          <style>
            body { font-family: Inter, system-ui, -apple-system, sans-serif; padding: 24px; color: #0f172a; }
            h1 { margin: 0 0 4px; font-size: 18px; color: #047857; }
            p { margin: 0 0 16px; font-size: 12px; color: #64748b; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
            th { background: #f1f5f9; font-weight: 700; }
            @page { size: landscape; margin: 10mm; }
          </style>
        </head>
        <body>
          <h1>CHILD DEDICATION FULL REGISTER</h1>
          <p>Exported: ${new Date().toLocaleDateString()} | Total Records: ${allRows.length}</p>
          <table>
            <thead>
              <tr>
                <th>#</th><th>Child Name</th><th>Gender</th><th>DOB</th><th>Father</th>
                <th>Mother</th><th>Phone(s)</th><th>Dedication Date</th><th>Pastor</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <script>window.onload = function() { window.print(); window.close(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Record modal handlers
  const handleOpenEditRow = (record) => {
    setEditingRecord(record);
    setFormData({
      childName: record.child_name || record.childName || '',
      gender: record.gender || 'Male',
      fatherName: record.father_name || record.fatherName || '',
      motherName: record.mother_name || record.motherName || '',
      dob: record.dob || '',
      phone: record.phone || '',
      email: record.email || '',
      dedicationDate: record.dedication_date || record.dedicationDate || '',
      officiatingPastor: record.officiating_pastor || record.officiatingPastor || pastorOptions[0],
      status: record.status || 'Processing',
    });
    setIsRecordModalOpen(true);
  };

  const handleOpenCreateRow = () => {
    setEditingRecord(null);
    setFormData({
      childName: '',
      gender: 'Male',
      fatherName: '',
      motherName: '',
      dob: '',
      phone: '',
      email: '',
      dedicationDate: '',
      officiatingPastor: pastorOptions[0] || DEFAULT_PASTORS[0],
      status: 'Processing',
    });
    setIsRecordModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      child_name: formData.childName,
      gender: formData.gender || null,
      father_name: formData.fatherName || null,
      mother_name: formData.motherName || null,
      dob: formData.dob || null,
      email: formData.email || null,
      dedication_date: formData.dedicationDate || null,
      officiating_pastor: formData.officiatingPastor || null,
      phone: formData.phone,
      status: formData.status || 'Processing',
    };

    try {
      if (editingRecord) {
        const id = getRecordId(editingRecord);
        const res = await API.put(`/child-dedications/${id}/`, payload);
        setDedications((prev) => prev.map((item) => (getRecordId(item) === id ? res.data : item)));
      } else {
        const res = await API.post('/child-dedications/', payload);
        setDedications((prev) => [res.data, ...prev]);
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

  // Schedule handlers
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
        notes: scheduleData.notes,
      };
      const res = await API.post('/child-dedications/schedules/', payload);
      setUpcomingSchedules((prev) => [res.data, ...prev]);
      setIsScheduleModalOpen(false);
    } catch (err) {
      console.error('Create schedule error:', err);
      alert('Failed to save schedule: ' + JSON.stringify(err.response?.data || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenScheduleDetails = (schedule) => {
    setEditingSchedule(schedule);
    setScheduleDetailForm({
      scheduledDate: schedule.scheduled_date || schedule.scheduledDate || '',
      officiatingPastor: schedule.officiating_pastor || schedule.officiatingPastor || pastorOptions[0],
    });
  };

  const handleSaveScheduleDetails = async (e) => {
    e.preventDefault();
    if (!editingSchedule) return;
    setIsSubmitting(true);
    const schedId = getRecordId(editingSchedule);
    try {
      await API.patch(`/child-dedications/schedules/${schedId}/`, {
        scheduled_date: scheduleDetailForm.scheduledDate,
        officiating_pastor: scheduleDetailForm.officiatingPastor,
      });
      setUpcomingSchedules((prev) =>
        prev.map((item) =>
          getRecordId(item) === schedId
            ? {
                ...item,
                scheduled_date: scheduleDetailForm.scheduledDate,
                officiating_pastor: scheduleDetailForm.officiatingPastor,
              }
            : item
        )
      );
      setEditingSchedule(null);
    } catch (err) {
      alert('Failed to update schedule: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (id) => {
    if (!window.confirm('Remove this scheduled dedication date?')) return;
    try {
      await API.delete(`/child-dedications/schedules/${id}/`);
      setUpcomingSchedules((prev) => prev.filter((item) => getRecordId(item) !== id));
    } catch {
      alert('Failed to delete schedule.');
    }
  };

  const handleBookFromSchedule = (schedule) => {
    setEditingRecord(null);
    setFormData((prev) => ({
      ...prev,
      dedicationDate: schedule.scheduled_date || schedule.scheduledDate || '',
      officiatingPastor: schedule.officiating_pastor || schedule.officiatingPastor || pastorOptions[0],
    }));
    setIsRecordModalOpen(true);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Certificate Collected':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Certificate Ready':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Pending Collection':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Processing':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setPastorFilter('All');
    setGenderFilter('All');
    setYearFilter('All');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-5 font-sans text-sm leading-relaxed text-slate-800 antialiased min-w-0">
      {/* Notification Toast */}
      {reminderMessage && (
        <div className="bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-md flex items-center justify-between gap-3 text-sm font-semibold">
          <div className="flex items-center gap-2 min-w-0">
            <BellRing size={18} className="shrink-0" />
            <span className="truncate">{reminderMessage}</span>
          </div>
          <button onClick={() => setReminderMessage(null)} className="text-emerald-100 hover:text-white cursor-pointer">
            <X size={18} />
          </button>
        </div>
      )}

      {/* Header Card (matching MembershipRecords) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl shrink-0">
            <Baby size={24} />
          </span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Child Dedications Registry
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Dedication records, Excel import, full export, and parent certificate SMS reminders
            </p>
          </div>
        </div>

        {canManageRecords && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm px-4 py-2.5 rounded-xl border border-slate-300/80 transition cursor-pointer"
            >
              <FileSpreadsheet size={18} className="text-emerald-700" />
              <span>Upload Data</span>
            </button>

            <button
              onClick={handleDownloadFullExcel}
              disabled={isExportingAll}
              className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm px-4 py-2.5 rounded-xl border border-slate-300/80 transition cursor-pointer disabled:opacity-50"
            >
              {isExportingAll ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} className="text-emerald-700" />}
              <span>Download All</span>
            </button>

            <button
              onClick={handleOpenCreateRow}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus size={18} />
              <span>Record Dedication</span>
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <KpiCard title="Total Dedications" value={totalDedications} icon={Baby} valueColor="text-emerald-600" iconBg="bg-emerald-50 text-emerald-600" />
        <KpiCard title="Certificates Collected" value={certsCollected} icon={Award} valueColor="text-indigo-600" iconBg="bg-indigo-50 text-indigo-600" />
        <KpiCard title="Pending Collection" value={pendingCollection} icon={Clock} valueColor="text-amber-600" iconBg="bg-amber-50 text-amber-600" />
        <KpiCard title="Upcoming Service Dates" value={scheduledDatesCount} icon={CalendarCheck} valueColor="text-purple-600" iconBg="bg-purple-50 text-purple-600" />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 gap-1">
        <button
          onClick={() => setActiveTab('register')}
          className={`py-2.5 px-5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'register'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Dedication Register
        </button>
        <button
          onClick={() => setActiveTab('schedule')}
          className={`py-2.5 px-5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === 'schedule'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <CalendarCheck size={16} />
          <span>Scheduled Dates</span>
          {upcomingSchedules.length > 0 && (
            <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5 rounded-full font-semibold tabular-nums">
              {upcomingSchedules.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'register' && (
        <>
          {/* Search & Filters */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative lg:col-span-2">
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search child, parents, pastor or phone..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                />
              </div>

              <div className="flex items-center gap-2 bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-200">
                <UserCheck size={16} className="text-slate-400 shrink-0" />
                <select
                  value={pastorFilter}
                  onChange={(e) => {
                    setPastorFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Pastors</option>
                  {pastorOptions.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-200">
                <Users size={16} className="text-slate-400 shrink-0" />
                <select
                  value={genderFilter}
                  onChange={(e) => {
                    setGenderFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Genders</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-200">
                <Calendar size={16} className="text-slate-400 shrink-0" />
                <select
                  value={yearFilter}
                  onChange={(e) => {
                    setYearFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Years</option>
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                  <Filter size={15} className="text-slate-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Processing">Processing</option>
                    <option value="Certificate Ready">Certificate Ready</option>
                    <option value="Pending Collection">Pending Collection</option>
                    <option value="Certificate Collected">Certificate Collected</option>
                  </select>
                </div>

                {(searchTerm || statusFilter !== 'All' || pastorFilter !== 'All' || genderFilter !== 'All' || yearFilter !== 'All') && (
                  <button
                    onClick={resetFilters}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              {canManageRecords && selectedIds.length > 0 && (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-300 px-3.5 py-2 rounded-xl">
                  <span className="text-xs font-bold text-amber-900 tabular-nums">
                    {selectedIds.length} selected
                  </span>
                  <button
                    onClick={selectAllFiltered}
                    className="text-xs font-semibold text-amber-800 underline hover:text-amber-950 cursor-pointer"
                  >
                    Select all ({filteredDedications.length})
                  </button>
                  <button
                    onClick={handleSendSelectedReminders}
                    disabled={isSendingBulk}
                    className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer disabled:opacity-50"
                  >
                    {isSendingBulk ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    <span>Send Reminders</span>
                  </button>
                  <button
                    onClick={() => setSelectedIds([])}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 ml-1 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Data Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Child Dedication Register</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Select multiple entries to dispatch certificate collection reminders via phone.
                </p>
              </div>
              <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg tabular-nums">
                {filteredDedications.length} Records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-600 tracking-wider">
                    {canManageRecords && (
                      <th className="py-3.5 px-4 w-11">
                        <button
                          type="button"
                          onClick={toggleSelectAllPage}
                          className="text-slate-600 hover:text-emerald-700 cursor-pointer flex items-center"
                          title="Select all on this page"
                        >
                          {allPageSelected ? <CheckSquare size={17} className="text-emerald-600" /> : <Square size={17} />}
                        </button>
                      </th>
                    )}
                    <th className="py-3.5 px-4">Child Info</th>
                    <th className="py-3.5 px-4">Parents & Phone</th>
                    <th className="py-3.5 px-4">Officiating Pastor</th>
                    <th className="py-3.5 px-4">Dedication Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    {canManageRecords && <th className="py-3.5 px-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {isLoading ? (
                    <tr>
                      <td colSpan={canManageRecords ? 7 : 5} className="py-12 text-center text-slate-500 font-medium">
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="animate-spin text-emerald-600" size={28} />
                          <span>Loading child dedication records...</span>
                        </div>
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={canManageRecords ? 7 : 5} className="py-10 text-center text-rose-600 font-medium">
                        <div className="flex flex-col items-center gap-2">
                          <AlertCircle size={28} />
                          <span>{error}</span>
                          <button
                            onClick={fetchAllData}
                            className="mt-1 text-xs bg-slate-100 text-slate-800 hover:bg-slate-200 px-4 py-2 rounded-lg font-semibold cursor-pointer"
                          >
                            Retry
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : currentRecords.length > 0 ? (
                    currentRecords.map((record) => {
                      const recordId = getRecordId(record);
                      const isSelected = selectedIds.includes(recordId);
                      const childName = record.child_name || record.childName;
                      const fatherName = record.father_name || record.fatherName || '—';
                      const motherName = record.mother_name || record.motherName || '—';
                      const pastor = record.officiating_pastor || record.officiatingPastor || '—';
                      const dedicationDate = record.dedication_date || record.dedicationDate || 'TBD';

                      return (
                        <tr
                          key={recordId}
                          className={`transition ${isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50'}`}
                        >
                          {canManageRecords && (
                            <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => toggleSelectRow(recordId)}
                                className="text-slate-600 hover:text-emerald-700 cursor-pointer flex items-center"
                              >
                                {isSelected ? (
                                  <CheckSquare size={17} className="text-emerald-600" />
                                ) : (
                                  <Square size={17} />
                                )}
                              </button>
                            </td>
                          )}
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{childName}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {record.gender || '—'} • DOB: {record.dob || '—'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 text-slate-800 font-medium text-xs sm:text-sm">
                              <Heart size={13} className="text-rose-500 shrink-0" />
                              <span>F: {fatherName} | M: {motherName}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-500 text-xs mt-1 font-mono">
                              <Phone size={13} className="text-slate-400 shrink-0" />
                              <span>{record.phone || 'No phone'}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">{pastor}</td>
                          <td className="py-3.5 px-4 text-slate-700 tabular-nums">{dedicationDate}</td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(record.status)}`}>
                              {record.status}
                            </span>
                          </td>
                          {canManageRecords && (
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleSendReminder(record)}
                                  title="Send certificate collection reminder"
                                  className="flex items-center gap-1 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 py-1.5 px-2.5 rounded-lg transition cursor-pointer"
                                >
                                  <BellRing size={13} />
                                  <span>Remind</span>
                                </button>
                                <button
                                  onClick={() => handleOpenEditRow(record)}
                                  title="Edit entry"
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                                >
                                  <Edit3 size={15} />
                                </button>
                                <select
                                  value={record.status}
                                  onChange={(e) => handleStatusChange(recordId, e.target.value)}
                                  className="text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 py-1.5 px-2.5 rounded-lg border border-slate-300 focus:outline-none cursor-pointer"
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
                      <td colSpan={canManageRecords ? 7 : 5} className="py-10 text-center text-slate-400 font-medium">
                        No child dedication records match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination & Full Export Footer */}
            {!isLoading && !error && (
              <div className="p-4 sm:p-5 border-t border-slate-100 flex flex-col lg:flex-row items-center justify-between gap-4 text-sm text-slate-600">
                <div className="flex flex-wrap items-center gap-2">
                  <span>Show</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span className="tabular-nums">
                    Showing {filteredDedications.length ? startIndex + 1 : 0} to{' '}
                    {Math.min(startIndex + itemsPerPage, filteredDedications.length)} of {filteredDedications.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="px-3 py-1.5 text-xs font-semibold text-slate-700 tabular-nums">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadFullExcel}
                    disabled={isExportingAll}
                    className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    <Download size={14} /> Download All (.xlsx)
                  </button>
                  <button
                    onClick={handleDownloadFullPDF}
                    disabled={isExportingAll}
                    className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-950 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    <Printer size={14} /> Print / PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: SCHEDULED DEDICATIONS */}
      {activeTab === 'schedule' && (
        <div className="space-y-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Scheduled Child Dedication Services</h2>
              <p className="text-xs text-slate-500 font-medium">Set upcoming dedication dates for announcements and registrations.</p>
            </div>
            {canManageRecords && (
              <button
                onClick={() => setIsScheduleModalOpen(true)}
                className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              >
                <Plus size={18} />
                <span>Set New Dedication Date</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingSchedules.length > 0 ? (
              upcomingSchedules.map((schedule) => {
                const schedId = getRecordId(schedule);
                return (
                  <div key={schedId} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                        <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
                          Upcoming Service
                        </span>
                        {canManageRecords && (
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => handleOpenScheduleDetails(schedule)} className="text-slate-500 hover:text-emerald-600 p-1 cursor-pointer">
                              <Edit3 size={15} />
                            </button>
                            <button onClick={() => handleDeleteSchedule(schedId)} className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer">
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base mb-2">{schedule.title}</h3>
                      <div className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar size={15} className="text-emerald-600" />
                          <span>{schedule.scheduled_date || 'TBD'} ({schedule.scheduled_time || '10:00'})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin size={15} className="text-slate-400" />
                          <span>{schedule.venue || 'Main Sanctuary'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <UserCheck size={15} className="text-slate-400" />
                          <span>{schedule.officiating_pastor || 'TBD'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500 font-medium">Capacity: {schedule.max_capacity || 20}</span>
                      <button
                        onClick={() => handleBookFromSchedule(schedule)}
                        className="text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 py-1.5 px-3 rounded-lg cursor-pointer"
                      >
                        Book Child
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500">
                <CalendarCheck size={34} className="mx-auto text-slate-300 mb-2" />
                <p className="font-semibold text-slate-700">No Upcoming Dedication Dates Scheduled</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: UPLOAD EXCEL DATA */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="text-emerald-400" size={22} />
                <div>
                  <h3 className="font-bold text-base">Upload Child Dedication Data</h3>
                  <p className="text-xs text-slate-400">Matches Child Dedication Form columns (.xlsx, .xls, .csv)</p>
                </div>
              </div>
              <button onClick={() => !isSubmitting && setIsUploadModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 rounded-2xl p-6 cursor-pointer text-center">
                <UploadCloud size={30} className="text-emerald-600 mb-2" />
                <span className="font-semibold text-slate-900 text-sm">
                  {uploadFile ? uploadFile.name : 'Click to select Child Dedication Excel/CSV file'}
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelSelect}
                  disabled={isSubmitting}
                  className="hidden"
                />
              </label>

              {isParsingExcel && (
                <div className="flex items-center justify-center gap-2 py-4 text-emerald-700 font-semibold">
                  <Loader2 className="animate-spin" size={18} /> Parsing rows...
                </div>
              )}

              {!isParsingExcel && parsedUploadRows.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-600">
                    Preview ({Math.min(5, parsedUploadRows.length)} of {parsedUploadRows.length} records)
                  </div>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-bold">
                        <tr>
                          <th className="p-2.5">Child Name</th>
                          <th className="p-2.5">Gender</th>
                          <th className="p-2.5">DOB</th>
                          <th className="p-2.5">Phone(s)</th>
                          <th className="p-2.5">Dedication Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedUploadRows.slice(0, 5).map((r, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-semibold">{r.child_name}</td>
                            <td className="p-2.5">{r.gender || '—'}</td>
                            <td className="p-2.5">{r.dob || '—'}</td>
                            <td className="p-2.5 font-mono">{r.phone || '—'}</td>
                            <td className="p-2.5">{r.dedication_date || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {uploadProgress.total > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 size={15} className="text-emerald-600" />
                      {uploadProgress.status}
                    </span>
                    <span className="tabular-nums">
                      {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-emerald-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || parsedUploadRows.length === 0}
                onClick={handleConfirmExcelUpload}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting && <Loader2 className="animate-spin" size={15} />}
                <span>Import {parsedUploadRows.length || ''} Records</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT DEDICATION */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Baby size={20} className="text-emerald-400" />
                {editingRecord ? 'Edit Child Dedication Record' : 'Record Child Dedication'}
              </h3>
              <button onClick={() => setIsRecordModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 text-sm overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-slate-800 font-semibold mb-1">Child's Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.childName}
                    onChange={(e) => setFormData({ ...formData, childName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={formData.fatherName}
                    onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Mother's Name</label>
                  <input
                    type="text"
                    value={formData.motherName}
                    onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Date of Dedication</label>
                  <input
                    type="date"
                    value={formData.dedicationDate}
                    onChange={(e) => setFormData({ ...formData, dedicationDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Officiating Pastor</label>
                  <select
                    value={formData.officiatingPastor}
                    onChange={(e) => setFormData({ ...formData, officiatingPastor: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {pastorOptions.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Parent Phone(s) *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+254 7..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-800 font-semibold mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Processing">Processing</option>
                  <option value="Certificate Ready">Certificate Ready</option>
                  <option value="Pending Collection">Pending Collection</option>
                  <option value="Certificate Collected">Certificate Collected</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                  <span>{editingRecord ? 'Update Record' : 'Save Record'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SCHEDULE NEW DEDICATION DATE */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white">
              <h3 className="font-bold text-base flex items-center gap-2">
                <CalendarCheck size={20} className="text-emerald-400" />
                Schedule Upcoming Dedication Date
              </h3>
              <button onClick={() => setIsScheduleModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleScheduleSubmit} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-slate-800 font-semibold mb-1">Title</label>
                <input
                  type="text"
                  value={scheduleData.title}
                  onChange={(e) => setScheduleData({ ...scheduleData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={scheduleData.scheduledDate}
                    onChange={(e) => setScheduleData({ ...scheduleData, scheduledDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 font-semibold mb-1">Time</label>
                  <input
                    type="time"
                    value={scheduleData.scheduledTime}
                    onChange={(e) => setScheduleData({ ...scheduleData, scheduledTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-800 font-semibold mb-1">Officiating Pastor *</label>
                <select
                  value={scheduleData.officiatingPastor}
                  onChange={(e) => setScheduleData({ ...scheduleData, officiatingPastor: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {pastorOptions.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
                <button type="button" onClick={() => setIsScheduleModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-slate-300 font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl cursor-pointer">
                  Set Date
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT SCHEDULE DETAILS */}
      {editingSchedule && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white">
              <h3 className="font-bold text-base flex items-center gap-2">
                <UserPlus size={20} className="text-emerald-400" />
                Set Service Date & Pastor
              </h3>
              <button onClick={() => setEditingSchedule(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveScheduleDetails} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-slate-800 font-semibold mb-1">Scheduled Date *</label>
                <input
                  type="date"
                  required
                  value={scheduleDetailForm.scheduledDate}
                  onChange={(e) => setScheduleDetailForm({ ...scheduleDetailForm, scheduledDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-slate-800 font-semibold mb-1">Officiating Pastor *</label>
                <select
                  value={scheduleDetailForm.officiatingPastor}
                  onChange={(e) => setScheduleDetailForm({ ...scheduleDetailForm, officiatingPastor: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {pastorOptions.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
                <button type="button" onClick={() => setEditingSchedule(null)} className="px-4 py-2.5 rounded-xl border border-slate-300 font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl cursor-pointer">
                  Save Details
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