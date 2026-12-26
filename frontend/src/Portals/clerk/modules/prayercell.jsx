import React, { useState, useEffect, useCallback, useMemo } from 'react';
import API from '../../../api/api';
import {
  Users,
  Plus,
  Search,
  Phone,
  UserCheck,
  MapPin,
  Pencil,
  X,
  CheckCircle2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';

const ZONE_OPTIONS = ['A', 'B', 'C'];

const PASTOR_OPTIONS = [
  { value: 'gerald_mochoge', label: 'Gerald Mochoge', defaultZone: 'A' },
  { value: 'elvis_otieno', label: 'Elvis Otieno', defaultZone: 'B' },
  { value: 'polycarp_nyangau', label: 'Polycarp Nyangau', defaultZone: 'C' },
];

const ZONE_DEFAULT_PASTOR = {
  A: 'gerald_mochoge',
  B: 'elvis_otieno',
  C: 'polycarp_nyangau',
};

const ZONE_BADGE_STYLES = {
  A: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  B: 'bg-amber-50 text-amber-800 border-amber-200',
  C: 'bg-sky-50 text-sky-800 border-sky-200',
};

const INITIAL_FORM_STATE = {
  name: '',
  leader: '',
  phoneNumber: '',
  elderInCharge: '',
  zone: 'A',
  pastorInCharge: 'gerald_mochoge',
};

const PrayerCell = () => {
  const [prayerCells, setPrayerCells] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedPastor, setSelectedPastor] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  // Modals & Toast
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCell, setEditingCell] = useState(null);
  const [viewingCell, setViewingCell] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [notification, setNotification] = useState(null);

  const showToast = useCallback((message, isError = false) => {
    setNotification({ message, isError });
    setTimeout(() => setNotification(null), 4000);
  }, []);

  // --- MODEL NORMALIZERS ---
  const getCellId = (cell) => cell.id ?? cell._id;
  const getName = (cell) => cell.name || '';
  const getLeader = (cell) => cell.leader || '';
  const getPhone = (cell) => cell.phone_number || cell.phoneNumber || '';
  const getElder = (cell) => cell.elder_in_charge || cell.elderInCharge || '';
  const getZone = (cell) => (cell.zone || 'A').toUpperCase();
  const getZoneLabel = (cell) => cell.zone_display || `Zone ${getZone(cell)}`;
  const getPastorCode = (cell) => {
    const raw = (cell.pastor_in_charge || cell.pastorInCharge || '').toLowerCase();
    if (PASTOR_OPTIONS.some((p) => p.value === raw)) return raw;
    if (raw.includes('mochoge')) return 'gerald_mochoge';
    if (raw.includes('elvis')) return 'elvis_otieno';
    if (raw.includes('polycarp')) return 'polycarp_nyangau';
    return 'gerald_mochoge';
  };
  const getPastorLabel = (cell) => {
    if (cell.pastor_in_charge_display) return cell.pastor_in_charge_display;
    const code = getPastorCode(cell);
    return PASTOR_OPTIONS.find((p) => p.value === code)?.label || cell.pastor_in_charge || '—';
  };

  const extractApiError = (err, fallback) => {
    const data = err?.response?.data;
    if (!data) return fallback;
    if (typeof data === 'string') return data;
    if (data.message || data.detail) return data.message || data.detail;
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      return Array.isArray(val) ? `${firstKey}: ${val[0]}` : `${firstKey}: ${val}`;
    }
    return fallback;
  };

  // --- FETCH FROM DATABASE ---
  const fetchPrayerCells = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await API.get('/prayer-cells/', {
        params: {
          zone: selectedZone || undefined,
          pastor_in_charge: selectedPastor || undefined,
          page_size: 200,
        },
      });
      const payload = response.data;
      const rows = Array.isArray(payload)
        ? payload
        : payload?.results || payload?.data || [];
      setPrayerCells(rows);
    } catch (err) {
      console.error('Failed to fetch prayer cells:', err);
      showToast(extractApiError(err, 'Failed to load prayer cells from database.'), true);
    } finally {
      setIsLoading(false);
    }
  }, [selectedZone, selectedPastor, showToast]);

  useEffect(() => {
    fetchPrayerCells();
  }, [fetchPrayerCells]);

  // --- OPEN ADD / EDIT ---
  const openAddModal = () => {
    setEditingCell(null);
    setFormData(INITIAL_FORM_STATE);
    setIsAddModalOpen(true);
  };

  const openEditModal = (cell) => {
    setViewingCell(null);
    setEditingCell(cell);
    const zone = ZONE_OPTIONS.includes(getZone(cell)) ? getZone(cell) : 'A';
    setFormData({
      name: getName(cell),
      leader: getLeader(cell),
      phoneNumber: getPhone(cell),
      elderInCharge: getElder(cell),
      zone,
      pastorInCharge: getPastorCode(cell),
    });
    setIsAddModalOpen(true);
  };

  const closeFormModal = () => {
    setIsAddModalOpen(false);
    setEditingCell(null);
    setFormData(INITIAL_FORM_STATE);
  };

  const handleZoneChange = (nextZone) => {
    setFormData((prev) => {
      const prevDefaultPastor = ZONE_DEFAULT_PASTOR[prev.zone];
      const shouldSyncPastor = !editingCell || prev.pastorInCharge === prevDefaultPastor;
      return {
        ...prev,
        zone: nextZone,
        pastorInCharge: shouldSyncPastor
          ? ZONE_DEFAULT_PASTOR[nextZone] || prev.pastorInCharge
          : prev.pastorInCharge,
      };
    });
  };

  // --- SAVE (CREATE OR UPDATE) ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      name: formData.name.trim(),
      leader: formData.leader.trim(),
      phone_number: formData.phoneNumber.trim(),
      elder_in_charge: formData.elderInCharge.trim(),
      zone: formData.zone,
      pastor_in_charge: formData.pastorInCharge,
    };

    try {
      if (editingCell) {
        const id = getCellId(editingCell);
        await API.patch(`/prayer-cells/${id}/`, payload);
        showToast('Prayer cell updated successfully.');
      } else {
        await API.post('/prayer-cells/', payload);
        showToast('Prayer cell added successfully.');
      }
      closeFormModal();
      await fetchPrayerCells();
    } catch (err) {
      console.error('Failed to save prayer cell:', err);
      showToast(extractApiError(err, 'Could not save prayer cell.'), true);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- FILTERING & PAGINATION ---
  const filteredCells = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return prayerCells.filter((cell) => {
      const zone = getZone(cell);
      const pastorCode = getPastorCode(cell);
      if (selectedZone && zone !== selectedZone) return false;
      if (selectedPastor && pastorCode !== selectedPastor) return false;
      if (!q) return true;
      return (
        getName(cell).toLowerCase().includes(q) ||
        getLeader(cell).toLowerCase().includes(q) ||
        getPhone(cell).toLowerCase().includes(q) ||
        getElder(cell).toLowerCase().includes(q) ||
        getPastorLabel(cell).toLowerCase().includes(q) ||
        getZoneLabel(cell).toLowerCase().includes(q)
      );
    });
  }, [prayerCells, searchTerm, selectedZone, selectedPastor]);

  const totalPages = Math.ceil(filteredCells.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCells = filteredCells.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-6 font-sans text-slate-800 antialiased">
      {/* TOAST */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 text-white px-5 py-3.5 rounded-xl shadow-xl flex items-center gap-3 text-sm sm:text-base ${
            notification.isError ? 'bg-rose-900' : 'bg-slate-900'
          }`}
        >
          <CheckCircle2
            size={20}
            className={notification.isError ? 'text-rose-400' : 'text-emerald-400'}
          />
          <span>{notification.message}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Prayer Cells
          </h1>
          
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl text-sm sm:text-base font-semibold transition cursor-pointer shadow-xs shrink-0"
        >
          <Plus size={20} />
          <span>Add Prayer Cell</span>
        </button>
      </div>

      {/* SEARCH & ZONE / PASTOR FILTERS */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="relative w-full sm:w-80">
            <Search
              size={19}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search cell, leader, elder, pastor, or phone..."
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm sm:text-base font-medium focus:outline-none focus:border-emerald-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setSelectedZone('');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition cursor-pointer ${
                selectedZone === ''
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            {ZONE_OPTIONS.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => {
                  setSelectedZone(z);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  selectedZone === z
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Zone {z}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by pastor in charge"
            value={selectedPastor}
            onChange={(e) => {
              setSelectedPastor(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="">All Pastors</option>
            {PASTOR_OPTIONS.map((pastor) => (
              <option key={pastor.value} value={pastor.value}>
                {pastor.label}
              </option>
            ))}
          </select>
        </div>

        <div className="text-sm font-medium text-slate-500 shrink-0">
          {filteredCells.length} {filteredCells.length === 1 ? 'prayer cell' : 'prayer cells'}
        </div>
      </div>

      {/* COMPACT CARDS GRID (Prayer Cell Name + Leader Name only; details open on click) */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200/80 py-16 text-center text-slate-500">
          <div className="inline-flex items-center gap-2.5">
            <Loader2 size={22} className="animate-spin text-emerald-600" />
            <span>Loading prayer cells...</span>
          </div>
        </div>
      ) : paginatedCells.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {paginatedCells.map((cell) => {
            const id = getCellId(cell);
            const zone = getZone(cell);
            const badgeStyle =
              ZONE_BADGE_STYLES[zone] || 'bg-slate-100 text-slate-700 border-slate-200';

            return (
              <article
                key={id}
                onClick={() => setViewingCell(cell)}
                className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-emerald-500/80 hover:shadow-md transition-all duration-200 cursor-pointer flex items-start justify-between gap-4"
              >
                <div className="min-w-0 space-y-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle}`}
                  >
                    <MapPin size={11} />
                    {getZoneLabel(cell)}
                  </span>

                  <h2 className="font-bold text-lg sm:text-xl text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors truncate">
                    {getName(cell) || 'Unnamed Prayer Cell'}
                  </h2>

                  <p className="text-sm text-slate-600 flex items-center gap-1.5 truncate">
                    <Users size={15} className="text-emerald-600 shrink-0" />
                    <span className="font-semibold text-slate-800 truncate">
                      {getLeader(cell) || 'Unassigned'}
                    </span>
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="mt-1 p-2 rounded-xl bg-slate-50 text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-700 transition-colors shrink-0"
                >
                  <ArrowUpRight size={18} />
                </span>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 py-14 text-center text-slate-500">
          No prayer cells match the current search or filter.
        </div>
      )}

      {/* PAGINATION */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm font-medium text-slate-600">
        <div>
          Showing{' '}
          <span className="font-semibold text-slate-800">
            {filteredCells.length === 0 ? 0 : startIndex + 1}
          </span>{' '}
          to{' '}
          <span className="font-semibold text-slate-800">
            {Math.min(startIndex + itemsPerPage, filteredCells.length)}
          </span>{' '}
          of <span className="font-semibold text-slate-800">{filteredCells.length}</span>{' '}
          prayer cells
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            className="p-2 bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            className="p-2 bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* VIEW DETAILS MODAL (Opens on card click) */}
      {viewingCell && (
        <div
          onClick={() => setViewingCell(null)}
          className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {getZoneLabel(viewingCell)} • Prayer Cell Details
                </span>
                <h3 className="text-xl font-bold mt-0.5">{getName(viewingCell)}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingCell(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm sm:text-base">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1.5">
                    <Users size={13} className="text-emerald-600" />
                    Leader
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">
                    {getLeader(viewingCell) || '—'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1.5">
                    <Phone size={13} className="text-emerald-600" />
                    Phone Number
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">
                    {getPhone(viewingCell) || '—'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1.5">
                    <UserCheck size={13} className="text-slate-500" />
                    Elder in Charge
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">
                    {getElder(viewingCell) || '—'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck size={13} className="text-slate-500" />
                    Pastor in Charge
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">
                    {getPastorLabel(viewingCell)}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => openEditModal(viewingCell)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition cursor-pointer"
              >
                <Pencil size={15} />
                <span>Edit Details</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingCell(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {isAddModalOpen && (
        <div
          onClick={closeFormModal}
          className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white shrink-0">
              <h3 className="text-lg font-bold">
                {editingCell ? 'Edit Prayer Cell' : 'Add Prayer Cell'}
              </h3>
              <button
                type="button"
                onClick={closeFormModal}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-4 text-sm sm:text-base overflow-y-auto"
            >
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Name of Prayer Cell *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Jamhuri / Riara / Kenya Science"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Leader *</label>
                  <input
                    type="text"
                    required
                    value={formData.leader}
                    onChange={(e) => setFormData((prev) => ({ ...prev, leader: e.target.value }))}
                    placeholder="Full name"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phoneNumber}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, phoneNumber: e.target.value }))
                    }
                    placeholder="+254 7XX XXX XXX"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Zone *</label>
                  <select
                    value={formData.zone}
                    onChange={(e) => handleZoneChange(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {ZONE_OPTIONS.map((z) => (
                      <option key={z} value={z}>
                        Zone {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    Elder in Charge *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.elderInCharge}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, elderInCharge: e.target.value }))
                    }
                    placeholder="Elder's name"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Pastor in Charge *
                </label>
                <select
                  required
                  value={formData.pastorInCharge}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, pastorInCharge: e.target.value }))
                  }
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {PASTOR_OPTIONS.map((pastor) => (
                    <option key={pastor.value} value={pastor.value}>
                      {pastor.label} (Zone {pastor.defaultZone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeFormModal}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={17} className="animate-spin" />}
                  <span>{editingCell ? 'Save Changes' : 'Create Prayer Cell'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrayerCell;