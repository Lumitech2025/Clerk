import React, { useState, useEffect, useCallback } from 'react';
import * as XLSX from 'xlsx';
import API from '../../../api/api';
import { 
  Users, 
  UserPlus, 
  ArrowLeftRight, 
  Droplets, 
  BookOpen, 
  Search, 
  X, 
  UploadCloud, 
  FileText, 
  Edit3,
  Paperclip,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  Download,
  Printer,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Send,
  FileCheck2,
  Filter,
  Eye,
  Plus
} from 'lucide-react';

// --- HELPER: PARSE EXCEL DATES SAFELY (IGNORING ACMS 1800/1900 PLACEHOLDERS) ---
const formatAcmsDate = (rawVal) => {
  if (!rawVal) return null;

  let dateObj = null;
  if (typeof rawVal === 'number') {
    const parsed = XLSX.SSF.parse_date_code(rawVal);
    if (parsed && parsed.y > 1910) {
      dateObj = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
    }
  } else {
    const str = String(rawVal).trim();
    if (!str || str === 'NaN' || str === 'None') return null;
    const parts = str.split('/');
    if (parts.length === 3) {
      const m = parseInt(parts[0], 10);
      const d = parseInt(parts[1], 10);
      const y = parseInt(parts[2], 10);
      if (y > 1910 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        dateObj = new Date(Date.UTC(y, m - 1, d));
      }
    } else {
      const attempt = new Date(str);
      if (!isNaN(attempt.getTime()) && attempt.getUTCFullYear() > 1910) {
        dateObj = attempt;
      }
    }
  }

  if (!dateObj || isNaN(dateObj.getTime())) return null;
  return dateObj.toISOString().split('T')[0];
};

// --- HELPER: MAP ACMS "LAST TRANSACTION" TO PORTAL JOINING METHOD ---
const mapAcmsJoiningMethod = (rawTransaction) => {
  const val = String(rawTransaction || '').trim().toLowerCase();
  if (val.includes('baptism')) return 'Baptism';
  if (val.includes('transfer')) return 'Transfer';
  if (val.includes('adjustment') || val.includes('profession')) return 'Profession of Faith';
  return 'Transfer';
};

export default function MembershipRecords() {
  // 'all' | 'transfers' | 'baptisms' | 'pof'
  const [activeSubTab, setActiveSubTab] = useState('all'); 
  // 'incoming' | 'outgoing' | 'transfer-requests'
  const [transferDirection, setTransferDirection] = useState('incoming'); 
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditTransferModalOpen, setIsEditTransferModalOpen] = useState(false);
  const [isUploadArchiveModalOpen, setIsUploadArchiveModalOpen] = useState(false);
  const [isNewTransferRequestModalOpen, setIsNewTransferRequestModalOpen] = useState(false);
  const [isViewRequestModalOpen, setIsViewRequestModalOpen] = useState(false);
  
  const [selectedTransferRow, setSelectedTransferRow] = useState(null);
  const [selectedRequestRow, setSelectedRequestRow] = useState(null);
  
  // API State
  const [members, setMembers] = useState([]);
  const [transferRequests, setTransferRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const pendingRequestsCount = transferRequests.filter(r => r.status === 'Pending' || r.status === 'In Progress').length;

  // ACMS Excel Import State
  const [acmsFile, setAcmsFile] = useState(null);
  const [parsedAcmsRecords, setParsedAcmsRecords] = useState([]);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0, status: '' });

  // Transfer Request Form State
  const [transferRequestForm, setTransferRequestForm] = useState({
    memberName: '',
    phone: '',
    email: '',
    requestType: 'Incoming',
    otherChurchName: '',
    conferenceName: 'Central Kenya Conference (CKC)',
    unionName: 'East-Central Africa Division (ECD)',
    reasonForTransfer: '',
    acmsReferenceNo: '',
    boardMinuteNo: '',
    cbmMinuteNo: '',
    requestDate: new Date().toISOString().split('T')[0],
    supportingDocument: null
  });

  // Member Registration Form State
  const [memberForm, setMemberForm] = useState({
    memberNumber: '',
    joiningMethod: 'Baptism',
    fullName: '',
    dob: '',
    gender: 'Male',
    citizenship: 'Kenyan',
    phone: '',
    email: '',
    fatherName: '',
    fatherPhone: '',
    fatherEmail: '',
    motherName: '',
    motherPhone: '',
    motherEmail: '',
    baptismDate: '',
    officiatingPastor: '',
    baptismLocation: 'Newlife SDA Church',
    baptismCard: null,
    transferType: 'Transfer In',
    transferStatus: 'Request Made',
    originChurch: '',
    targetChurch: 'Newlife SDA Church',
    cbmMinute: '',
    boardMeetingDate: '',
    approvalMinute: '',
    firstReadingDate: '',
    secondReadingDate: '',
    formerFaith: '',
    previousChurchLetter: null,
    parentsLetter: null,
    homeChurch: 'Newlife SDA Church'
  });

  // --- ACMS EXCEL PARSER & FILTER FUNCTION ---
  const handleAcmsExcelSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAcmsFile(file);
    setIsParsingExcel(true);
    setImportProgress({ current: 0, total: 0, status: '' });

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames.includes('ACMS') ? 'ACMS' : workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      const cleaned = rawRows
        .filter((row) => String(row['Full Name'] || row['Name'] || '').trim() !== '')
        .map((row) => {
          const firstName = String(row['Name'] || '').trim();
          const lastName = String(row['Last Name'] || '').trim();
          const fullName = String(row['Full Name'] || `${firstName} ${lastName}`).trim();

          const rawPhone = String(row['Cellular'] || row['Phone'] || '').trim();
          const cleanPhone = rawPhone ? rawPhone.replace(/\s+/g, ' ') : '';

          const rawGender = String(row['Gender'] || '').trim();
          const gender = ['Male', 'Female'].includes(rawGender) ? rawGender : (rawGender || 'Male');

          const moveDate = formatAcmsDate(row['Last move date']);
          const baptismDate = formatAcmsDate(row['Baptism date']);
          const dob = formatAcmsDate(row['Birth Date']);

          const yearJoined = moveDate
            ? moveDate.slice(0, 4)
            : baptismDate
              ? baptismDate.slice(0, 4)
              : '2026';

          const joiningMethod = mapAcmsJoiningMethod(row['Last transaction']);
          const rawChurch = String(row['Church'] || '').trim();
          const homeChurch = rawChurch.toLowerCase().includes('newlife')
            ? 'Newlife SDA Church'
            : (rawChurch || 'Newlife SDA Church');

          return {
            member_number: String(row['Person code'] || '').trim(),
            full_name: fullName,
            gender,
            date_of_birth: dob,
            citizenship: String(row['Country of Birth'] || 'Kenyan').trim() === 'Kenya'
              ? 'Kenyan'
              : (String(row['Country of Birth'] || '').trim() || 'Kenyan'),
            phone_number: cleanPhone,
            email: String(row['Email'] || '').trim(),
            father_name: String(row["Father's Name"] || '').trim(),
            mother_name: String(row["Mother's name"] || '').trim(),
            joining_method: joiningMethod,
            home_church: homeChurch,
            year_joined: yearJoined,
            baptism_date: baptismDate,
            officiating_pastor: String(row['Baptism by'] || '').trim(),
            baptism_location: String(row['Baptism Place'] || '').trim(),
            last_move_date: moveDate,
            transfer_type: 'Transfer In',
            transfer_status: '2nd Reading / Transfer Granted',
            is_active: true
          };
        });

      setParsedAcmsRecords(cleaned);
    } catch (err) {
      console.error('Error parsing ACMS Excel file:', err);
      alert('Failed to read the Excel file. Please ensure it is a valid .xlsx, .xls, or .csv file.');
      setParsedAcmsRecords([]);
    } finally {
      setIsParsingExcel(false);
    }
  };

  // --- BATCH UPLOAD FILTERED ACMS RECORDS TO BACKEND ---
  const handleConfirmAcmsImport = async () => {
    if (!parsedAcmsRecords.length) return;

    setIsSubmitting(true);
    const batchSize = 500;
    const total = parsedAcmsRecords.length;
    setImportProgress({ current: 0, total, status: 'Uploading filtered ACMS records...' });

    try {
      for (let i = 0; i < total; i += batchSize) {
        const batch = parsedAcmsRecords.slice(i, i + batchSize);
        await API.post('member-records/bulk-import/', {
          records: batch,
          replace_all: i === 0,
        });
        setImportProgress({
          current: Math.min(i + batchSize, total),
          total,
          status: `Imported ${Math.min(i + batchSize, total).toLocaleString()} of ${total.toLocaleString()} members...`
        });
      }

      setImportProgress({
        current: total,
        total,
        status: `Successfully imported ${total.toLocaleString()} ACMS members!`
      });

      await fetchMembers();
      setTimeout(() => {
        setIsUploadArchiveModalOpen(false);
        setAcmsFile(null);
        setParsedAcmsRecords([]);
        setImportProgress({ current: 0, total: 0, status: '' });
      }, 1200);
    } catch (err) {
      console.error('Bulk import error:', err);
      alert(
        `Import interrupted: ${err.response?.data?.detail || err.message}. ` +
        'Ensure the backend bulk-import endpoint is active.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fetch Member Records & Transfer Requests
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
        if (activeSubTab === 'pof') params.joining_method = 'Profession of Faith';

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
      console.error('Failed to fetch registry data:', err);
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

  // Form Field Handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setMemberForm(prev => ({ ...prev, [name]: value }));
  };

  const handleTransferRequestInputChange = (e) => {
    const { name, value } = e.target;
    setTransferRequestForm(prev => ({ ...prev, [name]: value }));
  };

  // Export to CSV/Excel
  const handleExportExcel = () => {
    if (activeSubTab === 'transfers' && transferDirection === 'transfer-requests') {
      if (!transferRequests.length) {
        alert('No transfer requests available to export.');
        return;
      }

      const headers = ['ACMS Ref No.', 'Member Name', 'Phone Number', 'Request Type', 'Other SDA Church', 'Conference', 'Status Stage', 'CBM Min No.', 'Request Date'];
      const rows = transferRequests.map(r => [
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

      const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `acms_transfer_requests_${new Date().toISOString().split('T')[0]}.csv`);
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
      headers = ['S/No.', 'Member No.', 'Full Name', 'Gender', 'Birthdate', 'Phone', 'Method of Entry', 'Baptism Date', 'Baptism Place', 'Baptised By', 'Last Move Date'];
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
      headers = ['Member Name', 'Transfer Direction', 'Status Progress', 'Incoming Church', 'Outgoing Church', 'CBM Min No.', '1st Reading', '2nd Reading / Approved'];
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
    }

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${activeSubTab}_registry_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to PDF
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
      ? 'ACMS MEMBERSHIP TRANSFER REQUESTS LEDGER' 
      : activeSubTab.toUpperCase() + (activeSubTab === 'transfers' ? ` (${transferDirection.toUpperCase()})` : '') + ' REGISTRY REPORT';
    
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
            ${transferRequests.map(r => `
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
            ${members.map(m => `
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

  // Submit New Member Form
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      if (memberForm.memberNumber) formData.append('member_number', memberForm.memberNumber);
      formData.append('full_name', memberForm.fullName);
      formData.append('gender', memberForm.gender);
      if (memberForm.dob) formData.append('date_of_birth', memberForm.dob);
      formData.append('citizenship', memberForm.citizenship);
      formData.append('phone_number', memberForm.phone);
      formData.append('email', memberForm.email);
      formData.append('is_active', 'true');
      formData.append('father_name', memberForm.fatherName);
      formData.append('father_phone', memberForm.fatherPhone);
      formData.append('father_email', memberForm.fatherEmail);
      formData.append('mother_name', memberForm.motherName);
      formData.append('mother_phone', memberForm.motherPhone);
      formData.append('mother_email', memberForm.motherEmail);
      formData.append('joining_method', memberForm.joiningMethod);
      formData.append('home_church', memberForm.homeChurch);
      formData.append('year_joined', new Date().getFullYear().toString());

      if (memberForm.joiningMethod === 'Baptism') {
        if (memberForm.baptismDate) formData.append('baptism_date', memberForm.baptismDate);
        if (memberForm.officiatingPastor) formData.append('officiating_pastor', memberForm.officiatingPastor);
        if (memberForm.baptismLocation) formData.append('baptism_location', memberForm.baptismLocation);
      }

      if (memberForm.joiningMethod === 'Transfer') {
        formData.append('transfer_status', memberForm.transferStatus);
        formData.append('transfer_type', memberForm.transferType);
        formData.append('origin_church', memberForm.originChurch);
        formData.append('target_church', memberForm.targetChurch);
        if (memberForm.cbmMinute) formData.append('cbm_minute', memberForm.cbmMinute);
        if (memberForm.boardMeetingDate) formData.append('board_meeting_date', memberForm.boardMeetingDate);
        if (memberForm.firstReadingDate) formData.append('first_reading_date', memberForm.firstReadingDate);
        if (memberForm.secondReadingDate) formData.append('second_reading_date', memberForm.secondReadingDate);
      }

      await API.post('member-records/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setIsAddModalOpen(false);
      fetchMembers();
    } catch (err) {
      console.error('Error adding member:', err);
      alert(`Failed to save member: ${err.response?.data?.detail || JSON.stringify(err.response?.data) || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit New Transfer Request Form
  const handleTransferRequestSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('member_name', transferRequestForm.memberName);
      formData.append('phone_number', transferRequestForm.phone);
      formData.append('email', transferRequestForm.email);
      formData.append('request_type', transferRequestForm.requestType);
      formData.append('other_church', transferRequestForm.otherChurchName);
      formData.append('conference', transferRequestForm.conferenceName);
      formData.append('union', transferRequestForm.unionName);
      formData.append('reason', transferRequestForm.reasonForTransfer);
      formData.append('request_date', transferRequestForm.requestDate);
      formData.append('status', 'Pending');
      if (transferRequestForm.acmsReferenceNo) formData.append('acms_ref', transferRequestForm.acmsReferenceNo);
      if (transferRequestForm.boardMinuteNo) formData.append('board_minute', transferRequestForm.boardMinuteNo);
      if (transferRequestForm.cbmMinuteNo) formData.append('cbm_minute', transferRequestForm.cbmMinuteNo);
      if (transferRequestForm.supportingDocument instanceof File) {
        formData.append('supporting_document', transferRequestForm.supportingDocument);
      }

      await API.post('transfer-requests/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setIsNewTransferRequestModalOpen(false);
      fetchMembers();
    } catch (err) {
      console.error('Error submitting transfer request:', err);
      alert(`Failed to log transfer request: ${err.response?.data?.detail || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenTransferEdit = (row) => {
    setSelectedTransferRow({ ...row });
    setIsEditTransferModalOpen(true);
  };

  const handleOpenRequestView = (row) => {
    setSelectedRequestRow({ ...row });
    setIsViewRequestModalOpen(true);
  };

  const handleSaveTransferEdit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        transfer_status: selectedTransferRow.transfer_status,
        transfer_type: selectedTransferRow.transfer_type,
        origin_church: selectedTransferRow.origin_church || '',
        target_church: selectedTransferRow.target_church || '',
        cbm_minute: selectedTransferRow.cbm_minute || '',
        board_meeting_date: selectedTransferRow.board_meeting_date || null,
        approval_minute: selectedTransferRow.approval_minute || '',
        first_reading_date: selectedTransferRow.first_reading_date || null,
        second_reading_date: selectedTransferRow.second_reading_date || null,
      };

      const response = await API.patch(`member-records/${selectedTransferRow.id}/`, payload);
      setMembers(prev => prev.map(m => m.id === selectedTransferRow.id ? response.data : m));
      setIsEditTransferModalOpen(false);
    } catch (err) {
      console.error('Error updating transfer:', err);
      alert(`Failed to update transfer status: ${err.response?.data?.detail || JSON.stringify(err.response?.data) || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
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
    return Array.from(pages).filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  };

  return (
    <div className="font-sans space-y-6 text-slate-800 text-sm leading-relaxed">
      {/* HEADER SECTION */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl shrink-0">
              <Users size={24} />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Membership Records & Registers</h1>
              <p className="text-xs text-slate-500 font-medium">ACMS Integrated Church Clerk Desk Membership Portal</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap w-full md:w-auto">
          <button
            onClick={() => setIsUploadArchiveModalOpen(true)}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm px-4 py-2.5 rounded-xl border border-slate-300/80 transition cursor-pointer"
          >
            <FileSpreadsheet size={18} className="text-emerald-700" /> Import ACMS Excel
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
          >
            <UserPlus size={18} /> Add New Member
          </button>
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
            <BookOpen size={17} /> Profession of Faith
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
              placeholder={activeSubTab === 'transfers' && transferDirection === 'transfer-requests' ? "Search ACMS Ref or member..." : "Search member name, no. or phone..."}
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200/80 rounded-xl text-sm font-medium focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={18} /> {error}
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
                <Send size={15} /> Transfer Requests
                {pendingRequestsCount > 0 && (
                  <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-1">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            </div>

            {transferDirection === 'transfer-requests' ? (
              <button
                onClick={() => setIsNewTransferRequestModalOpen(true)}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3 py-2 rounded-lg transition cursor-pointer"
              >
                <Plus size={15} /> New Transfer Request
              </button>
            ) : (
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                ACMS Aligned Transfers Registry
              </span>
            )}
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
                        <tr key={m.id} className="hover:bg-slate-50 transition">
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

            {/* TAB 2: TRANSFERS REGISTER (INCOMING / OUTGOING) */}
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
                      <th className="border border-slate-300 py-3.5 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-normal text-slate-800">
                    {members.length > 0 ? (
                      members.map((m) => (
                        <tr 
                          key={m.id} 
                          onClick={() => handleOpenTransferEdit(m)}
                          className="hover:bg-amber-50/50 transition cursor-pointer group"
                        >
                          <td className="border border-slate-300 py-3 px-4 font-semibold text-slate-900 group-hover:text-amber-900">{m.full_name}</td>
                          <td className="border border-slate-300 py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border uppercase tracking-wider ${getTransferStatusBadge(m.transfer_status)}`}>
                              {m.transfer_status || 'Request Made'}
                            </span>
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-medium text-slate-800">
                            {transferDirection === 'incoming' 
                              ? (m.origin_church || <span className="text-slate-400 italic">Not Specified</span>)
                              : (m.target_church || <span className="text-slate-400 italic">Not Specified</span>)
                            }
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-mono text-xs font-semibold text-slate-700">
                            {m.cbm_minute ? m.cbm_minute : <span className="text-slate-400 font-normal">—</span>}
                          </td>
                          <td className="border border-slate-300 py-3 px-4">
                            {m.board_meeting_date ? m.board_meeting_date : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="border border-slate-300 py-3 px-4">
                            {m.first_reading_date ? m.first_reading_date : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="border border-slate-300 py-3 px-4 font-medium text-emerald-800">
                            {m.second_reading_date ? m.second_reading_date : <span className="text-slate-400 font-normal">—</span>}
                          </td>
                          <td className="border border-slate-300 py-3 px-4 text-center">
                            <span className="text-amber-700 font-semibold hover:underline inline-flex items-center gap-1">
                              <Edit3 size={15} /> Edit
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="8" className="text-center py-10 text-slate-400 font-medium text-sm">
                          No {transferDirection === 'incoming' ? 'Incoming' : 'Outgoing'} transfer records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 3: TRANSFER REQUESTS */}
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
                    {members.map((m) => (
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
                            <a href={m.baptism_card} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200 font-semibold hover:bg-blue-100">
                              <FileText size={14} /> View Card
                            </a>
                          ) : (
                            <span className="text-slate-400 text-xs italic">None</span>
                          )}
                        </td>
                      </tr>
                    ))}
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
                    {members.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50 transition">
                        <td className="border border-slate-300 py-3 px-4 font-semibold text-slate-900">{m.full_name}</td>
                        <td className="border border-slate-300 py-3 px-4 text-purple-900 font-medium">{m.former_faith || 'ACMS Adjustment'}</td>
                        <td className="border border-slate-300 py-3 px-4">{m.phone_number || 'N/A'}</td>
                        <td className="border border-slate-300 py-3 px-4">{m.citizenship || 'Kenyan'}</td>
                        <td className="border border-slate-300 py-3 px-4">{m.year_joined || m.date_joined}</td>
                        <td className="border border-slate-300 py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {m.previous_church_letter && (
                              <a href={m.previous_church_letter} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200 font-semibold hover:bg-purple-100">
                                <Paperclip size={13} /> Previous Letter
                              </a>
                            )}
                            {m.parents_consent_letter && (
                              <a href={m.parents_consent_letter} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-semibold hover:bg-slate-100">
                                <Paperclip size={13} /> Parents Letter
                              </a>
                            )}
                            {!m.previous_church_letter && !m.parents_consent_letter && (
                              <span className="text-slate-400 text-xs italic">None</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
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
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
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
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-2 border rounded-xl hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* EXPORT REGISTRY BAR */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/60">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Download Registry Records</h4>
            <p className="text-xs text-slate-500">Export active register view to Excel (.csv) or PDF.</p>
          </div>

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

      {/* MODAL: IMPORT ACMS EXCEL & FILTER */}
      {isUploadArchiveModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="text-emerald-400" size={22} />
                <div>
                  <h3 className="font-bold text-base">Import ACMS Excel Member Register</h3>
                  <p className="text-xs text-slate-400">Automatically filters Member No., Name, Gender, Phone, Mode of Entry & Dates</p>
                </div>
              </div>
              <button
                onClick={() => !isSubmitting && setIsUploadArchiveModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50/30 rounded-2xl p-6 cursor-pointer transition text-center">
                <UploadCloud size={32} className="text-emerald-600 mb-2" />
                <span className="font-bold text-slate-900 text-sm">
                  {acmsFile ? acmsFile.name : 'Click to select ACMS Excel file (report.xlsx)'}
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Supports .xlsx, .xls, and .csv exports from ACMS
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleAcmsExcelSelect}
                  disabled={isSubmitting}
                  className="hidden"
                />
              </label>

              {isParsingExcel && (
                <div className="flex items-center justify-center gap-2 py-6 text-emerald-700 font-semibold">
                  <Loader2 className="animate-spin" size={20} /> Filtering ACMS columns and cleaning records...
                </div>
              )}

              {!isParsingExcel && parsedAcmsRecords.length > 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <p className="text-[11px] font-bold text-slate-500 uppercase">Total Filtered</p>
                      <p className="text-xl font-black text-slate-900 mt-0.5">{parsedAcmsRecords.length.toLocaleString()}</p>
                    </div>
                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                      <p className="text-[11px] font-bold text-amber-700 uppercase">Transfers</p>
                      <p className="text-xl font-black text-amber-900 mt-0.5">
                        {parsedAcmsRecords.filter(r => r.joining_method === 'Transfer').length.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-xl border border-blue-200">
                      <p className="text-[11px] font-bold text-blue-700 uppercase">Baptisms</p>
                      <p className="text-xl font-black text-blue-900 mt-0.5">
                        {parsedAcmsRecords.filter(r => r.joining_method === 'Baptism').length.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-xl border border-purple-200">
                      <p className="text-[11px] font-bold text-purple-700 uppercase">Prof. of Faith</p>
                      <p className="text-xl font-black text-purple-900 mt-0.5">
                        {parsedAcmsRecords.filter(r => r.joining_method === 'Profession of Faith').length.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                      Filtered Data Preview (First 5 of {parsedAcmsRecords.length.toLocaleString()} records)
                    </h4>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 font-bold">
                          <tr>
                            <th className="p-2.5">Member No.</th>
                            <th className="p-2.5">Full Name</th>
                            <th className="p-2.5">Gender</th>
                            <th className="p-2.5">Phone</th>
                            <th className="p-2.5">Entry Mode</th>
                            <th className="p-2.5">Year</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedAcmsRecords.slice(0, 5).map((rec, idx) => (
                            <tr key={idx}>
                              <td className="p-2.5 font-mono font-bold text-slate-700">{rec.member_number}</td>
                              <td className="p-2.5 font-semibold text-slate-900">{rec.full_name}</td>
                              <td className="p-2.5">{rec.gender}</td>
                              <td className="p-2.5">{rec.phone_number || '—'}</td>
                              <td className="p-2.5 font-semibold text-emerald-800">{rec.joining_method}</td>
                              <td className="p-2.5">{rec.year_joined}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {importProgress.total > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                    <span className="flex items-center gap-1.5">
                      {importProgress.current === importProgress.total
                        ? <CheckCircle2 size={16} className="text-emerald-600" />
                        : <Loader2 size={16} className="animate-spin text-emerald-600" />}
                      {importProgress.status}
                    </span>
                    <span>{Math.round((importProgress.current / importProgress.total) * 100)}%</span>
                  </div>
                  <div className="w-full h-2 bg-emerald-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsUploadArchiveModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || parsedAcmsRecords.length === 0}
                onClick={handleConfirmAcmsImport}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting && <Loader2 className="animate-spin" size={16} />}
                Import {parsedAcmsRecords.length > 0 ? `${parsedAcmsRecords.length.toLocaleString()} Members` : 'Records'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD NEW MEMBER */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white shrink-0">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <UserPlus className="text-emerald-400" size={20} /> Register New Church Member
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X size={20} /></button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 text-sm overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">ACMS Member Number</label>
                  <input
                    type="text"
                    name="memberNumber"
                    placeholder="e.g. 25437824"
                    value={memberForm.memberNumber}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Method of Entry *</label>
                  <select
                    name="joiningMethod"
                    value={memberForm.joiningMethod}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="Baptism">Baptism</option>
                    <option value="Transfer">Transfer</option>
                    <option value="Profession of Faith">Profession of Faith</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    value={memberForm.fullName}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Gender *</label>
                  <select
                    name="gender"
                    value={memberForm.gender}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Phone Number</label>
                  <input
                    type="text"
                    name="phone"
                    placeholder="+254 7..."
                    value={memberForm.phone}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={memberForm.email}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {memberForm.joiningMethod === 'Baptism' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Baptism Date</label>
                    <input type="date" name="baptismDate" value={memberForm.baptismDate} onChange={handleInputChange} className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Officiating Pastor</label>
                    <input type="text" name="officiatingPastor" value={memberForm.officiatingPastor} onChange={handleInputChange} className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl" />
                  </div>
                </div>
              )}

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium cursor-pointer">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer flex items-center gap-2">
                  {isSubmitting && <Loader2 className="animate-spin" size={16} />} Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW TRANSFER REQUEST */}
      {isNewTransferRequestModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white flex-shrink-0">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Send className="text-emerald-400" size={20} /> Submit ACMS Transfer Request
              </h3>
              <button onClick={() => setIsNewTransferRequestModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X size={20} /></button>
            </div>

            <form onSubmit={handleTransferRequestSubmit} className="p-6 space-y-4 text-sm font-normal overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Transfer Direction *</label>
                  <select
                    name="requestType"
                    value={transferRequestForm.requestType}
                    onChange={handleTransferRequestInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                  >
                    <option value="Incoming">Incoming (Transfer In to Newlife)</option>
                    <option value="Outgoing">Outgoing (Transfer Out from Newlife)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Request Date *</label>
                  <input
                    type="date"
                    name="requestDate"
                    required
                    value={transferRequestForm.requestDate}
                    onChange={handleTransferRequestInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Member Full Name *</label>
                <input
                  type="text"
                  name="memberName"
                  required
                  placeholder="First Middle Last"
                  value={transferRequestForm.memberName}
                  onChange={handleTransferRequestInputChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Mobile Phone Number</label>
                  <input
                    type="text"
                    name="phone"
                    placeholder="+254 7..."
                    value={transferRequestForm.phone}
                    onChange={handleTransferRequestInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="member@example.com"
                    value={transferRequestForm.email}
                    onChange={handleTransferRequestInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h4 className="font-semibold text-slate-900 text-xs uppercase text-emerald-800">Church & Conference Details</h4>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {transferRequestForm.requestType === 'Incoming' ? 'Originating SDA Church *' : 'Destination SDA Church *'}
                  </label>
                  <input
                    type="text"
                    name="otherChurchName"
                    required
                    placeholder="e.g. Nairobi Central SDA Church"
                    value={transferRequestForm.otherChurchName}
                    onChange={handleTransferRequestInputChange}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Conference *</label>
                    <input
                      type="text"
                      name="conferenceName"
                      required
                      value={transferRequestForm.conferenceName}
                      onChange={handleTransferRequestInputChange}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Union Division</label>
                    <input
                      type="text"
                      name="unionName"
                      value={transferRequestForm.unionName}
                      onChange={handleTransferRequestInputChange}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">ACMS Reference No.</label>
                  <input
                    type="text"
                    name="acmsReferenceNo"
                    placeholder="ACMS-2026-TR-..."
                    value={transferRequestForm.acmsReferenceNo}
                    onChange={handleTransferRequestInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">CBM Minute Ref.</label>
                  <input
                    type="text"
                    name="cbmMinuteNo"
                    placeholder="CBM/MIN/..."
                    value={transferRequestForm.cbmMinuteNo}
                    onChange={handleTransferRequestInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Reason for Transfer</label>
                <textarea
                  name="reasonForTransfer"
                  rows="2"
                  placeholder="Relocation, employment change, marriage, etc."
                  value={transferRequestForm.reasonForTransfer}
                  onChange={handleTransferRequestInputChange}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Upload Request Letter (PDF)</label>
                <label className="flex items-center gap-2 border border-slate-200 bg-slate-50 p-3 rounded-xl cursor-pointer text-slate-600">
                  <UploadCloud size={18} className="text-emerald-600" />
                  <span className="truncate">{transferRequestForm.supportingDocument ? transferRequestForm.supportingDocument.name : 'Choose PDF file...'}</span>
                  <input type="file" accept=".pdf" onChange={(e) => setTransferRequestForm(prev => ({ ...prev, supportingDocument: e.target.files[0] }))} className="hidden" />
                </label>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200">
                <button type="button" onClick={() => setIsNewTransferRequestModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium cursor-pointer hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer flex items-center gap-2">
                  {isSubmitting && <Loader2 className="animate-spin" size={16} />} Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW TRANSFER REQUEST DETAILS */}
      {isViewRequestModalOpen && selectedRequestRow && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <FileCheck2 className="text-emerald-400" size={20} /> ACMS Transfer Request File
              </h3>
              <button onClick={() => setIsViewRequestModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X size={20} /></button>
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
                <button type="button" onClick={() => setIsViewRequestModalOpen(false)} className="px-5 py-2 bg-slate-900 hover:bg-slate-950 text-white font-medium rounded-xl cursor-pointer">
                  Close File
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT TRANSFER STATUS */}
      {isEditTransferModalOpen && selectedTransferRow && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-slate-900 p-5 flex items-center justify-between text-white">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Edit3 className="text-amber-400" size={20} /> ACMS Transfer Update: {selectedTransferRow.full_name}
              </h3>
              <button onClick={() => setIsEditTransferModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveTransferEdit} className="p-6 space-y-4 text-sm font-normal">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Transfer Type</label>
                  <select 
                    value={selectedTransferRow.transfer_type || 'Transfer In'} 
                    onChange={(e) => setSelectedTransferRow({...selectedTransferRow, transfer_type: e.target.value})}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold text-sm"
                  >
                    <option value="Transfer In">Transfer In (Incoming)</option>
                    <option value="Transfer Out">Transfer Out (Outgoing)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Current Status Stage *</label>
                  <select 
                    value={selectedTransferRow.transfer_status || 'Request Made'} 
                    onChange={(e) => setSelectedTransferRow({...selectedTransferRow, transfer_status: e.target.value})}
                    className="w-full px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 font-semibold focus:outline-none text-sm"
                  >
                    <option value="Request Made">Request Made</option>
                    <option value="Board Approval">Board Approval</option>
                    <option value="1st Reading">1st Reading</option>
                    <option value="2nd Reading / Transfer Granted">2nd Reading / Transfer Granted</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Incoming Church</label>
                  <input type="text" value={selectedTransferRow.origin_church || ''} onChange={(e) => setSelectedTransferRow({...selectedTransferRow, origin_church: e.target.value})} className="w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Outgoing Church</label>
                  <input type="text" value={selectedTransferRow.target_church || ''} onChange={(e) => setSelectedTransferRow({...selectedTransferRow, target_church: e.target.value})} className="w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">CBM Minute No.</label>
                <input type="text" placeholder="e.g. CBM/MIN/04/2026" value={selectedTransferRow.cbm_minute || ''} onChange={(e) => setSelectedTransferRow({...selectedTransferRow, cbm_minute: e.target.value})} className="w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl font-mono text-xs" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Board Meeting Date</label>
                  <input type="date" value={selectedTransferRow.board_meeting_date || ''} onChange={(e) => setSelectedTransferRow({...selectedTransferRow, board_meeting_date: e.target.value})} className="w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Board Minute Ref.</label>
                  <input type="text" placeholder="MIN/BRD/..." value={selectedTransferRow.approval_minute || ''} onChange={(e) => setSelectedTransferRow({...selectedTransferRow, approval_minute: e.target.value})} className="w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl font-mono text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">First Reading Date</label>
                  <input type="date" value={selectedTransferRow.first_reading_date || ''} onChange={(e) => setSelectedTransferRow({...selectedTransferRow, first_reading_date: e.target.value})} className="w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">2nd Reading / Approval Date</label>
                  <input type="date" value={selectedTransferRow.second_reading_date || ''} onChange={(e) => setSelectedTransferRow({...selectedTransferRow, second_reading_date: e.target.value})} className="w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl" />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button type="button" onClick={() => setIsEditTransferModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium cursor-pointer">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer flex items-center gap-2">
                  {isSubmitting && <Loader2 className="animate-spin" size={16} />} Update Transfer Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}