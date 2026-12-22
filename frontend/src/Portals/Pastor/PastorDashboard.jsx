import React, { useState, useEffect, useCallback, useContext, useMemo } from 'react';
import { AuthContext } from '../../context/AuthContext';
import API from '../../api/api';
import PastorSidebar from './PastorSidebar';
import MembershipRecords from './modules/PastorMembership';
import PastorMeetingRecords from './modules/MeetingRecords';
import PastorChildDedications from './modules/ChildDedications';
import PastorWeddingsAndNotifications from './modules/WeddingsAndNotifications';
import PastorDepartments from './modules/PastorDepartments';
import PastorCommunication from './modules/PastorCommunication';

// Icons
import {
  FaUsers,
  FaWater,
  FaBaby,
  FaCalendarAlt,
  FaArrowRight,
  FaSpinner,
  FaFileAlt,
  FaClock,
  FaMapMarkerAlt,
  FaBars,
  FaChevronDown,
  FaSyncAlt
} from 'react-icons/fa';

import { X, FileSpreadsheet } from 'lucide-react';

import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList
} from 'recharts';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULT_YEARS = [2026, 2025, 2024, 2023, 2022, 2021];

// Shared cache key aligned with ClerkDashboard.jsx / MembershipRecords.jsx
const MEMBERS_CACHE_KEY = 'ccis_members_cache_v3';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
let memoryMembersCache = null;

const getRawEntryMethod = (record) => {
  return (
    record?.joining_method ??
    record?.last_transaction ??
    record?.method_of_entry ??
    record?.entry_method ??
    record?.reception_method ??
    record?.admission_method ??
    record?.mode_of_entry ??
    record?.entry_type ??
    ''
  );
};

const classifyJoiningMethod = (record) => {
  const raw = String(getRawEntryMethod(record)).trim().toLowerCase();
  if (!raw) return 'Other';
  if (raw.includes('transfer')) return 'Transfer';
  if (raw.includes('baptis')) return 'Baptism';
  if (raw.includes('adjustment') || raw.includes('profession')) return 'Profession of Faith';
  return 'Other';
};

const getStrictLastMoveDate = (record) => record?.last_move_date || null;

const getMoveOrFallbackDate = (record) => {
  return (
    record?.last_move_date ||
    record?.second_reading_date ||
    record?.baptism_date ||
    record?.date_joined ||
    null
  );
};

// Safe date parser (ignores ACMS 1800/1900 placeholders)
const parseValidMoveDate = (dateStr) => {
  if (!dateStr) return null;
  const raw = String(dateStr).trim();
  if (!raw || raw === 'NaN' || raw === 'None') return null;

  let dt = null;
  const slashParts = raw.split('/');
  if (slashParts.length === 3) {
    const m = parseInt(slashParts[0], 10);
    const d = parseInt(slashParts[1], 10);
    const y = parseInt(slashParts[2], 10);
    if (y > 1910 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      dt = new Date(Date.UTC(y, m - 1, d));
    }
  } else {
    const attempt = new Date(raw);
    if (!Number.isNaN(attempt.getTime()) && attempt.getUTCFullYear() > 1910) {
      dt = attempt;
    }
  }

  if (!dt || Number.isNaN(dt.getTime())) return null;
  const yr = dt.getUTCFullYear();
  if (yr < 1911 || yr > 2026) return null;
  return { year: yr, monthIdx: dt.getUTCMonth(), date: dt };
};

const readMembersCache = () => {
  if (memoryMembersCache && Date.now() - memoryMembersCache.timestamp < CACHE_TTL_MS) {
    return memoryMembersCache.data;
  }
  try {
    const raw = sessionStorage.getItem(MEMBERS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.data && Date.now() - parsed.timestamp < CACHE_TTL_MS) {
      memoryMembersCache = parsed;
      return parsed.data;
    }
  } catch {
    // Ignore storage quota/JSON errors
  }
  return null;
};

const writeMembersCache = (records) => {
  const slim = records.map((m) => ({
    is_active: m.is_active !== false,
    joining_method: getRawEntryMethod(m),
    last_move_date: getStrictLastMoveDate(m),
    fallback_date: getMoveOrFallbackDate(m),
    baptism_date: m.baptism_date || null,
    year_joined: m.year_joined || null,
  }));
  const payload = { timestamp: Date.now(), data: slim };
  memoryMembersCache = payload;
  try {
    sessionStorage.setItem(MEMBERS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Keep in-memory cache even if sessionStorage is full
  }
  return slim;
};

const fetchAllMemberRecords = async (forceRefresh = false) => {
  if (!forceRefresh) {
    const cached = readMembersCache();
    if (cached && cached.length > 0) return cached;
  }

  const collected = [];
  const pageSize = 100;

  const firstRes = await API.get('member-records/', {
    params: { page: 1, page_size: pageSize, ordering: 'full_name' }
  });
  const firstData = firstRes?.data;

  if (Array.isArray(firstData)) {
    return writeMembersCache(firstData);
  }
  if (!Array.isArray(firstData?.results)) {
    return [];
  }

  collected.push(...firstData.results);
  const totalCount = firstData.count || collected.length;
  const totalPages = Math.ceil(totalCount / pageSize);

  const batchSize = 8;
  for (let start = 2; start <= totalPages; start += batchSize) {
    const pageNums = [];
    for (let p = start; p < start + batchSize && p <= totalPages; p += 1) {
      pageNums.push(p);
    }
    const responses = await Promise.all(
      pageNums.map((page) =>
        API.get('member-records/', {
          params: { page, page_size: pageSize, ordering: 'full_name' }
        }).catch(() => null)
      )
    );
    responses.forEach((res) => {
      if (Array.isArray(res?.data?.results)) {
        collected.push(...res.data.results);
      }
    });
  }

  return writeMembersCache(collected);
};

// Build cumulative monthly growth series from March 2021 through December 2026
const buildCumulativeGrowthSeries = (membersList) => {
  let preMar2021Count = 0;
  const monthlyAdds = new Map();

  membersList.forEach((m) => {
    if (m.is_active === false) return;
    const parsed = parseValidMoveDate(m.fallback_date || m.last_move_date);
    if (!parsed) {
      preMar2021Count += 1;
      return;
    }
    const { year, monthIdx } = parsed;
    if (year < 2021 || (year === 2021 && monthIdx < 2)) {
      preMar2021Count += 1;
      return;
    }
    const key = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
    monthlyAdds.set(key, (monthlyAdds.get(key) || 0) + 1);
  });

  const series = [];
  let runningTotal = preMar2021Count;
  let baselineTotal = null;

  for (let yr = 2021; yr <= 2026; yr += 1) {
    const startMonth = yr === 2021 ? 2 : 0; // Start at March 2021
    for (let mIdx = startMonth; mIdx < 12; mIdx += 1) {
      const key = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;
      const added = monthlyAdds.get(key) || 0;
      const prevTotal = runningTotal;
      runningTotal += added;

      if (baselineTotal === null) {
        baselineTotal = runningTotal;
      }

      const cumGrowthPct = baselineTotal > 0
        ? Number((((runningTotal - baselineTotal) / baselineTotal) * 100).toFixed(2))
        : 0;

      const momGrowthPct = prevTotal > 0 && !(yr === 2021 && mIdx === 2)
        ? Number(((added / prevTotal) * 100).toFixed(2))
        : 0;

      const isMilestone =
        (yr === 2021 && mIdx === 2) ||
        (yr === 2021 && mIdx === 11) ||
        (yr === 2022 && mIdx === 11) ||
        (yr === 2023 && mIdx === 11) ||
        (yr === 2024 && mIdx === 11) ||
        (yr === 2025 && mIdx === 11) ||
        (yr === 2026 && mIdx === 11);

      series.push({
        key,
        label: `${MONTH_NAMES[mIdx]} ${String(yr).slice(2)}`,
        fullLabel: `${MONTH_NAMES[mIdx]} ${yr}`,
        year: yr,
        added,
        totalMembers: runningTotal,
        cumGrowthPct,
        momGrowthPct,
        isMilestone,
        milestoneCountLabel: isMilestone ? runningTotal.toLocaleString() : '',
        milestonePctLabel: isMilestone ? `${cumGrowthPct}%` : '',
      });
    }
  }

  return series;
};

const renderMilestoneLabel = () => (props) => {
  const { x, y, value } = props;
  if (!value) return null;
  return (
    <text
      x={x}
      y={y - 10}
      textAnchor="middle"
      fill="#064E3B"
      fontSize={10}
      fontWeight={900}
    >
      {value}
    </text>
  );
};

const renderMilestoneDot = (props) => {
  const { cx, cy, payload } = props;
  if (!payload?.isMilestone || cx == null || cy == null) return null;
  return (
    <circle
      key={`dot-${payload.key}`}
      cx={cx}
      cy={cy}
      r={4}
      fill="#047857"
      stroke="#FFFFFF"
      strokeWidth={1.5}
    />
  );
};

const renderBarCountLabel = (props) => {
  const { x, y, width, value } = props;
  if (!value || value <= 0 || x == null || y == null || width == null) return null;
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      textAnchor="middle"
      fill="#0F172A"
      fontSize={10}
      fontWeight={900}
    >
      {value.toLocaleString()}
    </text>
  );
};

const PastorDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // KPI & chart year filters
  const [selectedYear, setSelectedYear] = useState(2026);
  // 'Baptisms' | 'Transfers' | 'MembersAdded' | 'CumulativeGrowth'
  const [movementMode, setMovementMode] = useState('Baptisms');
  const [movementYear, setMovementYear] = useState(2026);
  const [cumulativeUnit, setCumulativeUnit] = useState('count'); // 'count' | 'percent'
  const [availableYears, setAvailableYears] = useState(DEFAULT_YEARS);
  const [allMembersCache, setAllMembersCache] = useState(() => readMembersCache() || []);

  // RBAC User Role resolution
  const currentUserRole = user?.role || user?.designation || 'Senior Pastor';

  const [kpiStats, setKpiStats] = useState({
    activeMembers: 0,
    baptismsForYear: 0,
    dedicationsCount: 0,
    upcomingEventsCount: 0,
  });

  // Upcoming Church Events State
  const [eventsList, setEventsList] = useState([]);

  // Data Import Modal State
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importType, setImportType] = useState('membership');
  const [importFile, setImportFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Fetch analytics, member records cache, and upcoming events
  const fetchPastorAnalytics = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else if (allMembersCache.length === 0) {
      setLoading(true);
    }
    setError(null);

    try {
      const [allMembers, analyticsRes, eventsRes] = await Promise.all([
        fetchAllMemberRecords(forceRefresh),
        API.get('analytics/').catch((err) => {
          console.error('Analytics fetch failed:', err);
          return null;
        }),
        API.get('events/upcoming/').catch((err) => {
          console.error('Upcoming events fetch failed:', err);
          return null;
        })
      ]);

      setAllMembersCache(allMembers);

      const activeMembersList = allMembers.filter((m) => m.is_active !== false);
      const yearsSet = new Set(DEFAULT_YEARS);
      activeMembersList.forEach((m) => {
        const parsed = parseValidMoveDate(m.last_move_date || m.fallback_date);
        if (parsed && parsed.year >= 2021 && parsed.year <= 2026) {
          yearsSet.add(parsed.year);
        }
      });
      setAvailableYears(Array.from(yearsSet).sort((a, b) => b - a));

      // Robust parsing for Events data
      let fetchedEvents = [];
      if (eventsRes?.data) {
        if (Array.isArray(eventsRes.data)) {
          fetchedEvents = eventsRes.data;
        } else if (Array.isArray(eventsRes.data.results)) {
          fetchedEvents = eventsRes.data.results;
        }
      }
      setEventsList(fetchedEvents);

      // Parse KPI Metrics
      const data = analyticsRes?.data || {};
      setKpiStats((prev) => ({
        ...prev,
        activeMembers: data.total_active_members || activeMembersList.length,
        dedicationsCount: data.child_dedications_total || 0,
        upcomingEventsCount: data.upcoming_events_count ?? fetchedEvents.length,
      }));
    } catch (err) {
      console.error('Failed to load Pastoral analytics:', err);
      setError('Failed to fetch system metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [allMembersCache.length]);

  useEffect(() => {
    fetchPastorAnalytics(false);
  }, [fetchPastorAnalytics]);

  // Baptisms count for the KPI year dropdown
  const baptismsForSelectedKpiYear = useMemo(() => {
    let total = 0;
    allMembersCache.forEach((m) => {
      if (m.is_active === false) return;
      const parsed = parseValidMoveDate(m.last_move_date || m.fallback_date);
      if (parsed && parsed.year === selectedYear && classifyJoiningMethod(m) === 'Baptism') {
        total += 1;
      }
    });
    return total;
  }, [allMembersCache, selectedYear]);

  useEffect(() => {
    setKpiStats((prev) => ({ ...prev, baptismsForYear: baptismsForSelectedKpiYear }));
  }, [baptismsForSelectedKpiYear]);

  // Dynamic monthly Baptisms, Transfers & Members Added aggregated from member-records/
  const movementChartData = useMemo(() => {
    const baptismsByMonth = Array(12).fill(0);
    const transfersByMonth = Array(12).fill(0);
    const addedByMonth = Array(12).fill(0);

    allMembersCache.forEach((m) => {
      if (m.is_active === false) return;
      const parsed = parseValidMoveDate(m.last_move_date || m.fallback_date);
      if (!parsed || parsed.year !== movementYear) return;

      addedByMonth[parsed.monthIdx] += 1;

      const strictMove = parseValidMoveDate(m.last_move_date);
      if (!strictMove || strictMove.year !== movementYear) return;

      const method = classifyJoiningMethod(m);
      if (method === 'Baptism') {
        baptismsByMonth[strictMove.monthIdx] += 1;
      } else if (method === 'Transfer') {
        transfersByMonth[strictMove.monthIdx] += 1;
      }
    });

    return MONTH_NAMES.map((month, idx) => ({
      month,
      Baptisms: baptismsByMonth[idx],
      Transfers: transfersByMonth[idx],
      MembersAdded: addedByMonth[idx],
    }));
  }, [allMembersCache, movementYear]);

  const cumulativeChartData = useMemo(() => {
    return buildCumulativeGrowthSeries(allMembersCache);
  }, [allMembersCache]);

  const minCumulativeTotal = useMemo(() => {
    if (!cumulativeChartData.length) return 0;
    const minVal = Math.min(...cumulativeChartData.map((d) => d.totalMembers));
    return Math.max(0, Math.floor((minVal - 350) / 100) * 100);
  }, [cumulativeChartData]);

  const latestCumulativePoint = cumulativeChartData[cumulativeChartData.length - 1] || null;

  const movementYearTotal = useMemo(() => {
    if (movementMode === 'CumulativeGrowth') {
      return latestCumulativePoint ? latestCumulativePoint.totalMembers : 0;
    }
    return movementChartData.reduce((sum, row) => {
      if (movementMode === 'Baptisms') return sum + row.Baptisms;
      if (movementMode === 'Transfers') return sum + row.Transfers;
      return sum + row.MembersAdded;
    }, 0);
  }, [movementChartData, movementMode, latestCumulativePoint]);

  const maxMovementVal = Math.max(
    ...movementChartData.map((d) => {
      if (movementMode === 'Baptisms') return d.Baptisms || 0;
      if (movementMode === 'Transfers') return d.Transfers || 0;
      return d.MembersAdded || 0;
    }),
    3
  );

  // Handle Bulk Data Imports
  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importFile) return;

    const formData = new FormData();
    formData.append('file', importFile);
    formData.append('type', importType);

    try {
      setUploading(true);
      await API.post('/pastor/import-data', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert(`Data for ${importType} successfully imported!`);
      setIsImportOpen(false);
      setImportFile(null);
      fetchPastorAnalytics(true);
    } catch (err) {
      console.error('Import failed:', err);
      alert('Failed to upload data. Please verify file format.');
    } finally {
      setUploading(false);
    }
  };

  // Quick Navigation Shortcuts
  const quickAccessModules = [
    { id: 1, title: 'Membership', targetTab: 'membership' },
    { id: 2, title: 'Board & Business Minutes', targetTab: 'meetings' },
    { id: 3, title: 'Weddings', targetTab: 'weddings' },
    { id: 4, title: 'Departments & Reports', targetTab: 'departments' }
  ];

  const chartTitle =
    movementMode === 'Baptisms'
      ? 'Baptisms Overview'
      : movementMode === 'Transfers'
        ? 'Transfers Overview'
        : movementMode === 'MembersAdded'
          ? 'Members Added'
          : 'Cumulative Growth';

  const chartBadgeClass =
    movementMode === 'Baptisms'
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : movementMode === 'Transfers'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <div className="flex min-h-dvh lg:h-screen bg-slate-100 font-['Plus_Jakarta_Sans',sans-serif] antialiased overflow-x-hidden lg:overflow-hidden select-none text-slate-800">

      {/* Mobile / Tablet Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* SIDEBAR NAVIGATION */}
      <PastorSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={logout}
        userRole={currentUserRole}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* MAIN WORKSPACE CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0 min-h-dvh lg:h-screen lg:overflow-hidden">

        {/* Mobile / Tablet Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#020617] text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-400 font-extrabold text-xs uppercase tracking-wider cursor-pointer"
          >
            <FaBars className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-slate-200 truncate">
            NEWLIFE <span className="text-emerald-400">CCIS</span>
          </span>
        </header>

        {/* WORKSPACE BODY */}
        <main className="flex-1 p-3.5 sm:p-5 lg:overflow-y-auto flex flex-col justify-between gap-4">

          {/* Error Banner */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 font-bold text-sm rounded-xl flex items-center justify-between shrink-0">
              <span>{error}</span>
              <button
                onClick={() => fetchPastorAnalytics(true)}
                className="underline font-extrabold text-rose-800 cursor-pointer hover:text-rose-950"
              >
                Retry
              </button>
            </div>
          )}

          {/* OVERVIEW & ANALYTICS TAB */}
          {activeTab === 'dashboard' && (
            <div className="flex-1 flex flex-col justify-between gap-4 lg:overflow-hidden">

              {/* SECTION 1: KPI CARDS */}
              <section className="bg-white/90 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 shadow-2xs shrink-0">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                  <StatCard
                    title="Total Active Members"
                    value={loading ? '...' : kpiStats.activeMembers.toLocaleString()}
                    icon={FaUsers}
                    valueColor="text-emerald-600"
                    iconBg="bg-emerald-500/10 text-emerald-600"
                  />

                  {/* Baptisms KPI Card with Year Dropdown */}
                  <div className="bg-white px-3.5 sm:px-5 py-3.5 sm:py-5 min-h-[96px] sm:min-h-[130px] rounded-2xl border border-slate-200/90 shadow-xs flex items-start sm:items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-1.5">
                        <p className="text-[10px] sm:text-xs font-black uppercase text-slate-700 tracking-wider leading-tight">
                          {selectedYear} BAPTISMS
                        </p>
                        <div className="relative inline-flex items-center self-start sm:self-auto shrink-0">
                          <select
                            aria-label="Select baptism year"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="appearance-none text-[11px] font-extrabold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300/80 rounded-lg pl-2 pr-5 py-0.5 cursor-pointer outline-none transition"
                          >
                            {availableYears.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                          <FaChevronDown className="w-2 h-2 text-slate-600 absolute right-1.5 pointer-events-none" />
                        </div>
                      </div>
                      <h3 className="text-xl sm:text-3xl lg:text-4xl font-black text-blue-600 mt-1.5 tracking-tight truncate">
                        {loading ? '...' : kpiStats.baptismsForYear.toLocaleString()}
                      </h3>
                    </div>
                    <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl shrink-0 bg-blue-500/10 text-blue-600">
                      <FaWater className="w-4 h-4 sm:w-6 lg:w-7 sm:h-6 lg:h-7" />
                    </div>
                  </div>

                  <StatCard
                    title="Child Dedications"
                    value={loading ? '...' : kpiStats.dedicationsCount}
                    icon={FaBaby}
                    valueColor="text-indigo-600"
                    iconBg="bg-indigo-500/10 text-indigo-600"
                  />
                  <StatCard
                    title="Upcoming Events"
                    value={loading ? '...' : kpiStats.upcomingEventsCount}
                    icon={FaCalendarAlt}
                    valueColor="text-amber-600"
                    iconBg="bg-amber-500/10 text-amber-600"
                  />
                </div>
              </section>

              {/* SECTION 2: ASYMMETRIC GRID (EVENTS + MULTI-MODE GROWTH/MOVEMENT CHART) */}
              <section className="bg-slate-200/65 p-3.5 sm:p-4 rounded-2xl border border-slate-300/75 flex-1 lg:min-h-0 flex flex-col">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 flex-1 lg:min-h-0">

                  {/* UPCOMING EVENTS MODULE */}
                  <div className="lg:col-span-2 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col h-full min-h-[260px] lg:min-h-0">
                    <div className="flex items-center justify-between mb-3 shrink-0">
                      <div>
                        <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Upcoming Events</h2>
                      </div>
                      <span className="text-xs font-black text-emerald-800 bg-emerald-100/80 border border-emerald-300/60 px-3 py-1 rounded-lg uppercase tracking-wider">
                        {eventsList.length} Scheduled
                      </span>
                    </div>

                    {/* Dynamic Events List */}
                    <div className="space-y-2.5 overflow-y-auto pr-1 my-1 flex-1">
                      {loading ? (
                        <div className="h-full flex items-center justify-center">
                          <FaSpinner className="animate-spin text-slate-400 w-6 h-6" />
                        </div>
                      ) : eventsList.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-4">
                          <FaCalendarAlt className="w-9 h-9 text-slate-300 mb-2" />
                          <p className="text-sm font-bold text-slate-600">No upcoming events found</p>
                          <p className="text-xs text-slate-400 mt-0.5">Scheduled events will appear here.</p>
                        </div>
                      ) : (
                        eventsList.map((evt) => {
                          const eventCategory = evt.category || evt.eventType || evt.event_type || 'General';
                          const eventDate = evt.date || evt.startDate || evt.start_date || 'TBD';
                          const eventTime = evt.time || evt.startTime || evt.start_time || 'All Day';
                          const eventLocation = evt.location || evt.venue || 'Main Sanctuary';

                          return (
                            <div
                              key={evt.id}
                              className="p-3 bg-slate-50 hover:bg-slate-100/90 rounded-xl border border-slate-200/80 transition flex items-center justify-between gap-3"
                            >
                              <div className="space-y-1 min-w-0">
                                <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-500/15 px-2.5 py-0.5 rounded-md border border-emerald-500/30">
                                  {eventCategory}
                                </span>
                                <h4 className="text-sm font-extrabold text-slate-900 leading-snug truncate">{evt.title}</h4>
                                <div className="flex items-center gap-3 text-xs text-slate-500 font-medium truncate">
                                  <span className="flex items-center gap-1.5 shrink-0">
                                    <FaCalendarAlt className="w-3 h-3 text-slate-400" /> {eventDate}
                                  </span>
                                  <span className="flex items-center gap-1.5 truncate">
                                    <FaClock className="w-3 h-3 text-slate-400" /> {eventTime}
                                  </span>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-xs font-semibold text-slate-600 flex items-center gap-1 justify-end">
                                  <FaMapMarkerAlt className="w-3 h-3 text-emerald-600" /> {eventLocation}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between shrink-0">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overview</span>
                      <button
                        onClick={() => setActiveTab('departments')}
                        className="text-xs font-extrabold text-emerald-700 hover:text-emerald-800 flex items-center gap-1.5 cursor-pointer transition"
                      >
                        View All <FaArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* GRAPH MODULE: Baptisms / Transfers / Members Added / Cumulative Growth */}
                  <div className="lg:col-span-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col h-full min-h-[280px] lg:min-h-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 shrink-0">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                            {chartTitle}
                          </h2>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${chartBadgeClass}`}>
                            {movementMode === 'CumulativeGrowth'
                              ? `${movementYearTotal.toLocaleString()} total${latestCumulativePoint ? ` (+${latestCumulativePoint.cumGrowthPct}%)` : ''}`
                              : `${movementYearTotal.toLocaleString()} in ${movementYear}`}
                          </span>
                        </div>
                        {movementMode === 'CumulativeGrowth' && (
                          <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                            {cumulativeUnit === 'count'
                              ? 'Annual Total Members (Mar 2021 – Dec 2026)'
                              : 'Cumulative Growth % vs. Mar 2021 Baseline'}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
                        <div className="flex flex-wrap items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
                          <button
                            type="button"
                            onClick={() => setMovementMode('Baptisms')}
                            className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition cursor-pointer ${
                              movementMode === 'Baptisms'
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Baptisms
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovementMode('Transfers')}
                            className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition cursor-pointer ${
                              movementMode === 'Transfers'
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Transfers
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovementMode('MembersAdded')}
                            className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition cursor-pointer ${
                              movementMode === 'MembersAdded'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Members Added
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovementMode('CumulativeGrowth')}
                            className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition cursor-pointer ${
                              movementMode === 'CumulativeGrowth'
                                ? 'bg-emerald-700 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Cumulative Growth
                          </button>
                        </div>

                        {movementMode === 'CumulativeGrowth' ? (
                          <div className="flex items-center gap-1 bg-emerald-50 p-1 rounded-lg border border-emerald-200">
                            <button
                              type="button"
                              onClick={() => setCumulativeUnit('count')}
                              className={`px-2 py-0.5 text-[11px] font-extrabold rounded cursor-pointer transition ${
                                cumulativeUnit === 'count' ? 'bg-emerald-700 text-white' : 'text-emerald-700'
                              }`}
                            >
                              #
                            </button>
                            <button
                              type="button"
                              onClick={() => setCumulativeUnit('percent')}
                              className={`px-2 py-0.5 text-[11px] font-extrabold rounded cursor-pointer transition ${
                                cumulativeUnit === 'percent' ? 'bg-emerald-700 text-white' : 'text-emerald-700'
                              }`}
                            >
                              %
                            </button>
                          </div>
                        ) : (
                          <div className="relative flex items-center shrink-0">
                            <select
                              aria-label="Select year for overview chart"
                              value={movementYear}
                              onChange={(e) => setMovementYear(Number(e.target.value))}
                              className={`appearance-none text-[11px] font-extrabold border rounded-lg pl-2.5 pr-6 py-1 cursor-pointer outline-none transition ${
                                movementMode === 'Baptisms'
                                  ? 'text-blue-700 bg-blue-50 hover:bg-blue-100 border-blue-200'
                                  : movementMode === 'Transfers'
                                    ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-200'
                                    : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                              }`}
                            >
                              {availableYears.map((yr) => (
                                <option key={yr} value={yr}>
                                  {yr}
                                </option>
                              ))}
                            </select>
                            <FaChevronDown
                              className={`w-2.5 h-2.5 absolute right-2 pointer-events-none ${
                                movementMode === 'Baptisms'
                                  ? 'text-blue-700'
                                  : movementMode === 'Transfers'
                                    ? 'text-amber-800'
                                    : 'text-emerald-700'
                              }`}
                            />
                          </div>
                        )}

                        <button
                          type="button"
                          title="Refresh cached member metrics"
                          onClick={() => fetchPastorAnalytics(true)}
                          disabled={refreshing}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition"
                        >
                          <FaSyncAlt className={`w-3 h-3 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 w-full min-h-[240px] sm:min-h-[280px] h-full bg-slate-50/60 rounded-xl p-2 sm:p-3 border border-slate-100 flex items-center justify-center">
                      {loading ? (
                        <FaSpinner className="animate-spin text-slate-400 w-7 h-7" />
                      ) : movementMode === 'CumulativeGrowth' ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={cumulativeChartData} margin={{ top: 28, right: 18, left: -10, bottom: 5 }}>
                            <defs>
                              <linearGradient id="gradPastorCumulativeArea" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                                <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                            <XAxis
                              dataKey="label"
                              minTickGap={24}
                              tickLine={false}
                              tick={{ fill: '#475569', fontSize: 10, fontWeight: 800 }}
                            />
                            <YAxis
                              domain={cumulativeUnit === 'count' ? [minCumulativeTotal, 'auto'] : [0, 'auto']}
                              tickLine={false}
                              tickFormatter={(val) =>
                                cumulativeUnit === 'percent' ? `${val}%` : val.toLocaleString()
                              }
                              tick={{ fill: '#475569', fontSize: 10, fontWeight: 800 }}
                            />
                            <Tooltip
                              content={({ active, payload }) => {
                                if (!active || !payload?.length) return null;
                                const d = payload[0].payload;
                                return (
                                  <div className="bg-[#020617] text-white p-3 rounded-xl shadow-xl text-xs space-y-1">
                                    <p className="font-extrabold text-emerald-400">{d.fullLabel}</p>
                                    <p>Total Members: <strong>{d.totalMembers.toLocaleString()}</strong></p>
                                    <p>Added This Month: <strong>+{d.added.toLocaleString()}</strong></p>
                                    <p>Cumulative Growth: <strong>+{d.cumGrowthPct}%</strong></p>
                                    <p className="text-slate-300">Monthly Growth: <strong>+{d.momGrowthPct}%</strong></p>
                                  </div>
                                );
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey={cumulativeUnit === 'count' ? 'totalMembers' : 'cumGrowthPct'}
                              stroke="#059669"
                              strokeWidth={2.5}
                              fill="url(#gradPastorCumulativeArea)"
                              dot={renderMilestoneDot}
                              activeDot={{ r: 5, fill: '#047857' }}
                            >
                              <LabelList
                                dataKey={cumulativeUnit === 'count' ? 'milestoneCountLabel' : 'milestonePctLabel'}
                                content={renderMilestoneLabel()}
                              />
                            </Area>
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={movementChartData} margin={{ top: 24, right: 15, left: -20, bottom: 5 }}>
                            <defs>
                              <linearGradient id="gradPastorBaptisms" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3B82F6" stopOpacity={1} />
                                <stop offset="100%" stopColor="#2563EB" stopOpacity={0.85} />
                              </linearGradient>
                              <linearGradient id="gradPastorTransfers" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#F59E0B" stopOpacity={1} />
                                <stop offset="100%" stopColor="#D97706" stopOpacity={0.85} />
                              </linearGradient>
                              <linearGradient id="gradPastorMembersAdded" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10B981" stopOpacity={1} />
                                <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                            <XAxis dataKey="month" tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontWeight: 800 }} />
                            <YAxis
                              domain={[0, Math.ceil(maxMovementVal * 1.15)]}
                              allowDecimals={false}
                              tickLine={false}
                              tick={{ fill: '#475569', fontSize: 11, fontWeight: 800 }}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#020617',
                                borderRadius: '12px',
                                border: 'none',
                                color: '#fff',
                                fontSize: '12px',
                                fontFamily: 'Plus Jakarta Sans, sans-serif'
                              }}
                            />
                            {movementMode === 'Baptisms' ? (
                              <Bar
                                dataKey="Baptisms"
                                name="Baptisms"
                                fill="url(#gradPastorBaptisms)"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={28}
                              >
                                <LabelList dataKey="Baptisms" content={renderBarCountLabel} />
                              </Bar>
                            ) : movementMode === 'Transfers' ? (
                              <Bar
                                dataKey="Transfers"
                                name="Transfers"
                                fill="url(#gradPastorTransfers)"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={28}
                              >
                                <LabelList dataKey="Transfers" content={renderBarCountLabel} />
                              </Bar>
                            ) : (
                              <Bar
                                dataKey="MembersAdded"
                                name="Members Added"
                                fill="url(#gradPastorMembersAdded)"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={28}
                              >
                                <LabelList dataKey="MembersAdded" content={renderBarCountLabel} />
                              </Bar>
                            )}
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                </div>
              </section>

              {/* SECTION 3: RECORDS AND ARCHIVES MODULES */}
              <section className="bg-emerald-50/65 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 shadow-xs shrink-0">
                <div className="mb-3.5">
                  <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">Records and Archives</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {quickAccessModules.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setActiveTab(item.targetTab)}
                      className="bg-white p-4 sm:p-5 min-h-[85px] rounded-xl border border-slate-200/90 flex items-center justify-between hover:border-emerald-500 hover:bg-emerald-50/20 transition cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-500 group-hover:text-white transition">
                          <FaFileAlt className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-slate-900 leading-snug group-hover:text-emerald-700 transition truncate">{item.title}</h3>
                          <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">{item.date}</p>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTab(item.targetTab);
                        }}
                        className="p-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl transition shadow-xs cursor-pointer shrink-0 ml-2"
                      >
                        <FaArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

            </div>
          )}

          {/* OTHER TAB MODULES */}
          {activeTab === 'membership' ? (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5">
              <MembershipRecords />
            </div>
          ) : activeTab === 'dedications' ? (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5">
              <PastorChildDedications />
            </div>
          ) : activeTab === 'meetings' ? (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5">
              <PastorMeetingRecords />
            </div>
          ) : activeTab === 'weddings' ? (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5">
              <PastorWeddingsAndNotifications />
            </div>
          ) : activeTab === 'departments' ? (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5">
              <PastorDepartments />
            </div>
          ) : activeTab === 'communication' ? (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5">
              <PastorCommunication />
            </div>
          ) : activeTab !== 'dashboard' && (
            <div className="p-6 bg-white rounded-2xl shadow-xs border border-slate-200">
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">{activeTab} Workspace</h2>
            </div>
          )}

        </main>
      </div>

      {/* DATA IMPORT MODAL */}
      {isImportOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setIsImportOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-xl transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3.5 mb-5">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200">
                <FileSpreadsheet size={26} />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg tracking-tight">Import Church Data</h3>
                <p className="text-xs text-slate-500 font-medium">Upload CSV or Excel spreadsheets</p>
              </div>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Target Category</label>
                <select
                  value={importType}
                  onChange={(e) => setImportType(e.target.value)}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-300 rounded-xl p-3 outline-emerald-500"
                >
                  <option value="membership">Membership Records</option>
                  <option value="weddings">Wedding Notifications</option>
                  <option value="pulpit">Pulpit Rosters</option>
                  <option value="events">Church Events</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Select File (.csv, .xlsx)</label>
                <input
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={(e) => setImportFile(e.target.files[0])}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:bg-emerald-100 file:text-emerald-800 hover:file:bg-emerald-200 border border-slate-300 rounded-xl cursor-pointer"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsImportOpen(false)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2.5 text-xs font-black text-slate-950 bg-emerald-500 hover:bg-emerald-600 rounded-xl transition uppercase tracking-wider"
                >
                  {uploading ? 'Uploading...' : 'Start Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Enlarged KPI Stat Card Component
const StatCard = ({ title, value, icon: Icon, valueColor, iconBg }) => {
  return (
    <div className="bg-white px-3.5 sm:px-6 py-4 sm:py-6 min-h-[96px] sm:min-h-[130px] rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between gap-2 min-w-0">
      <div className="min-w-0">
        <p className="text-[10px] sm:text-xs font-black uppercase text-slate-700 tracking-wider leading-tight">
          {title}
        </p>
        <h3 className={`text-xl sm:text-3xl lg:text-4xl font-black ${valueColor} mt-1 sm:mt-1.5 tracking-tight truncate`}>
          {value}
        </h3>
      </div>
      <div className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl shrink-0 ${iconBg}`}>
        <Icon className="w-4 h-4 sm:w-6 lg:w-7 sm:h-6 lg:h-7" />
      </div>
    </div>
  );
};

export default PastorDashboard;