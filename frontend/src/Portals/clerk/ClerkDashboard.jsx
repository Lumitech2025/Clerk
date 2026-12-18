import React, { useState, useEffect, useCallback, useContext, useMemo } from 'react';
import { AuthContext } from '../../context/AuthContext';
import API from '../../api/api';
import ClerkSidebar from './ClerkSidebar';
import AdminUsers from './modules/AdminUsers';
import Baptisms from './modules/Baptisms';
import ChildDedications from './modules/ChildDedications';
import MeetingsRecords from './modules/MeetingsRecords';
import Departments from './modules/Departments';
import Communication from './modules/Communication';
import MembershipRecords from './modules/MembershipRecords';
import WeddingsAndNotifications from './modules/WeddingsAndNotifications';
import HolyCommunion from './modules/HolyCommunion';
import Events from './modules/Events';

import {
  FaUsers,
  FaWater,
  FaBuilding,
  FaUserTie,
  FaArrowRight,
  FaCalendarAlt,
  FaSpinner,
  FaFileAlt,
  FaChevronDown,
  FaBars,
  FaSyncAlt
} from 'react-icons/fa';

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

// Bumped cache key so records match MembershipRecords.jsx normalization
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

// Mirrors MembershipRecords.jsx method normalization (Baptism / Transfer / Profession of Faith)
const classifyJoiningMethod = (record) => {
  const raw = String(getRawEntryMethod(record)).trim().toLowerCase();
  if (!raw) return 'Other';
  if (raw.includes('transfer')) return 'Transfer';
  if (raw.includes('baptis')) return 'Baptism';
  if (raw.includes('adjustment') || raw.includes('profession')) return 'Profession of Faith';
  return 'Other';
};

const getStrictLastMoveDate = (record) => {
  return record?.last_move_date || null;
};

const getMoveOrFallbackDate = (record) => {
  return (
    record?.last_move_date ||
    record?.second_reading_date ||
    record?.baptism_date ||
    record?.date_joined ||
    null
  );
};

// Safe date parser aligned with MembershipRecords.jsx (ignores ACMS 1800/1900 placeholders)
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

const ClerkDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('analytics');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [selectedYear, setSelectedYear] = useState(2026);
  const [membersAddedYear, setMembersAddedYear] = useState(2026);
  const [movementYear, setMovementYear] = useState(2026);
  const [availableYears, setAvailableYears] = useState(DEFAULT_YEARS);

  const [leftChartMode, setLeftChartMode] = useState('monthly');
  const [cumulativeUnit, setCumulativeUnit] = useState('count');
  const [movementMode, setMovementMode] = useState('Baptisms');

  const currentUserRole = user?.role || user?.designation || 'Church Clerk';

  const [allMembersCache, setAllMembersCache] = useState(() => readMembersCache() || []);
  const [kpiStats, setKpiStats] = useState({
    activeMembers: 0,
    baptismsForYear: 0,
    departmentsCount: 0,
    churchWorkersCount: 0,
  });

  const loadDashboardData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else if (allMembersCache.length === 0) {
      setLoading(true);
    }
    setError(null);

    try {
      const [allMembers, deptRes, workersRes] = await Promise.all([
        fetchAllMemberRecords(forceRefresh),
        API.get('departments/').catch(() => null),
        API.get('church-workers/').catch(() => null)
      ]);

      const totalDepts = deptRes?.data?.count ?? (Array.isArray(deptRes?.data) ? deptRes.data.length : 0);
      const totalWorkers = workersRes?.data?.count ?? (Array.isArray(workersRes?.data) ? workersRes.data.length : 0);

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

      setKpiStats((prev) => ({
        ...prev,
        activeMembers: activeMembersList.length,
        departmentsCount: totalDepts,
        churchWorkersCount: totalWorkers,
      }));
    } catch (err) {
      console.error('Failed to load CCIS live analytics:', err);
      setError('Failed to fetch system metrics. Please check network connection or backend state.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [allMembersCache.length]);

  useEffect(() => {
    loadDashboardData(false);
  }, [loadDashboardData]);

  const membersAddedChartData = useMemo(() => {
    const countsByMonth = Array(12).fill(0);
    const baptismByMonth = Array(12).fill(0);
    const transferByMonth = Array(12).fill(0);
    const adjustmentByMonth = Array(12).fill(0);

    allMembersCache.forEach((m) => {
      if (m.is_active === false) return;
      const parsed = parseValidMoveDate(m.last_move_date || m.fallback_date);
      if (!parsed || parsed.year !== membersAddedYear) return;

      countsByMonth[parsed.monthIdx] += 1;
      const method = classifyJoiningMethod(m);
      if (method === 'Baptism') baptismByMonth[parsed.monthIdx] += 1;
      else if (method === 'Transfer') transferByMonth[parsed.monthIdx] += 1;
      else adjustmentByMonth[parsed.monthIdx] += 1;
    });

    return MONTH_NAMES.map((month, idx) => ({
      month,
      MembersAdded: countsByMonth[idx],
      Baptism: baptismByMonth[idx],
      Transfer: transferByMonth[idx],
      Adjustment: adjustmentByMonth[idx],
    }));
  }, [allMembersCache, membersAddedYear]);

  const cumulativeChartData = useMemo(() => {
    return buildCumulativeGrowthSeries(allMembersCache);
  }, [allMembersCache]);

  // Dynamic monthly Baptisms & Transfers aggregated from member-records/ by last_move_date & joining_method
  const movementChartData = useMemo(() => {
    const baptismsByMonth = Array(12).fill(0);
    const transfersByMonth = Array(12).fill(0);

    allMembersCache.forEach((m) => {
      if (m.is_active === false) return;
      const parsed = parseValidMoveDate(m.last_move_date);
      if (!parsed || parsed.year !== movementYear) return;

      const method = classifyJoiningMethod(m);
      if (method === 'Baptism') {
        baptismsByMonth[parsed.monthIdx] += 1;
      } else if (method === 'Transfer') {
        transfersByMonth[parsed.monthIdx] += 1;
      }
    });

    return MONTH_NAMES.map((month, idx) => ({
      month,
      Baptisms: baptismsByMonth[idx],
      Transfers: transfersByMonth[idx],
    }));
  }, [allMembersCache, movementYear]);

  const movementYearTotal = useMemo(() => {
    return movementChartData.reduce(
      (sum, row) => sum + (movementMode === 'Baptisms' ? row.Baptisms : row.Transfers),
      0
    );
  }, [movementChartData, movementMode]);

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

  const maxMembersAddedVal = Math.max(
    ...membersAddedChartData.map((d) => d.MembersAdded || 0),
    3
  );

  const maxMovementVal = Math.max(
    ...movementChartData.map((d) => (movementMode === 'Baptisms' ? (d.Baptisms || 0) : (d.Transfers || 0))),
    3
  );

  const minCumulativeTotal = useMemo(() => {
    if (!cumulativeChartData.length) return 0;
    const minVal = Math.min(...cumulativeChartData.map((d) => d.totalMembers));
    return Math.max(0, Math.floor((minVal - 350) / 100) * 100);
  }, [cumulativeChartData]);

  const quickAccessModules = [
    { id: 1, title: 'Membership', date: 'Quarter 3, 2026', type: 'VIEW REGISTER', targetTab: 'membership' },
    { id: 2, title: 'Board & Church Business Minutes', date: 'Latest - July 2026', type: 'VIEW MINUTES', targetTab: 'meetings' },
    { id: 3, title: 'Baptisms', date: `YTD ${selectedYear}`, type: 'VIEW BAPTISMS', targetTab: 'baptisms' },
    { id: 4, title: 'Transfers', date: 'Active Transfers', type: 'VIEW TRANSFERS', targetTab: 'membership' }
  ];

  return (
    <div className="flex min-h-dvh lg:h-screen bg-[#EEF2F6] font-['Plus_Jakarta_Sans',sans-serif] antialiased overflow-x-hidden lg:overflow-hidden select-none">

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta_Sans:wght@400;500;600;700;800;900&display=swap');
      `}</style>

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <ClerkSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={logout}
        kpiStats={kpiStats}
        userRole={currentUserRole}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-dvh lg:h-screen lg:overflow-hidden">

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

        <main className="flex-1 lg:overflow-y-auto p-3.5 sm:p-5 space-y-4 flex flex-col justify-between">

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs rounded-xl flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => loadDashboardData(true)} className="underline font-extrabold text-rose-800 cursor-pointer">Retry</button>
            </div>
          )}

          {activeTab === 'analytics' && (
            <>
              {/* TIER 1: KPI CARDS */}
              <section className="bg-white/90 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                  <StatCard
                    title="Total Members"
                    value={loading ? '...' : kpiStats.activeMembers.toLocaleString()}
                    icon={FaUsers}
                    valueColor="text-emerald-600"
                    iconBg="bg-emerald-500/10 text-emerald-600"
                  />

                  <div className="bg-white px-3.5 sm:px-5 py-3.5 sm:py-5 min-h-[96px] sm:min-h-[130px] rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="text-[10px] sm:text-xs font-black uppercase text-slate-700 tracking-wider leading-tight truncate">
                          {selectedYear} BAPTISMS
                        </p>
                        <div className="relative flex items-center shrink-0">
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
                      <h3 className="text-xl sm:text-3xl lg:text-4xl font-black text-slate-900 mt-1 sm:mt-1.5 tracking-tight truncate">
                        {loading ? '...' : kpiStats.baptismsForYear.toLocaleString()}
                      </h3>
                    </div>
                    <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl shrink-0 bg-blue-500/10 text-blue-600">
                      <FaWater className="w-4 h-4 sm:w-6 lg:w-7 sm:h-6 lg:h-7" />
                    </div>
                  </div>

                  <StatCard
                    title="Departments"
                    value={loading ? '...' : kpiStats.departmentsCount.toLocaleString()}
                    icon={FaBuilding}
                    valueColor="text-indigo-600"
                    iconBg="bg-indigo-500/10 text-indigo-600"
                  />

                  <StatCard
                    title="Workers"
                    value={loading ? '...' : kpiStats.churchWorkersCount.toLocaleString()}
                    icon={FaUserTie}
                    valueColor="text-violet-600"
                    iconBg="bg-violet-500/10 text-violet-600"
                  />
                </div>
              </section>

              {/* TIER 2: CHARTS */}
              <section className="bg-slate-200/65 p-3.5 sm:p-4 rounded-2xl border border-slate-300/75 flex-1 flex flex-col">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 items-stretch">

                  {/* CHART 1 (LEFT) */}
                  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col h-full">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 shrink-0">
                      <div>
                        <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                          {leftChartMode === 'monthly' ? 'Members Added' : 'Cumulative Growth'}
                        </h2>
                        <p className="text-xs font-bold text-slate-500 mt-0.5">
                          {leftChartMode === 'monthly'
                            ? `Monthly Count by Last Move Date (${membersAddedYear})`
                            : cumulativeUnit === 'count'
                              ? 'Annual Total Members (Mar 2021 – Dec 2026)'
                              : 'Cumulative Growth % vs. Mar 2021 Baseline'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
                        <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
                          <button
                            type="button"
                            onClick={() => setLeftChartMode('monthly')}
                            className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg transition cursor-pointer ${
                              leftChartMode === 'monthly'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Monthly
                          </button>
                          <button
                            type="button"
                            onClick={() => setLeftChartMode('cumulative')}
                            className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg transition cursor-pointer ${
                              leftChartMode === 'cumulative'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Cumulative
                          </button>
                        </div>

                        {leftChartMode === 'monthly' ? (
                          <div className="relative flex items-center shrink-0">
                            <select
                              aria-label="Select year for members added"
                              value={membersAddedYear}
                              onChange={(e) => setMembersAddedYear(Number(e.target.value))}
                              className="appearance-none text-[11px] font-extrabold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg pl-2.5 pr-6 py-1 cursor-pointer outline-none transition"
                            >
                              {availableYears.map((yr) => (
                                <option key={yr} value={yr}>
                                  {yr}
                                </option>
                              ))}
                            </select>
                            <FaChevronDown className="w-2.5 h-2.5 text-emerald-700 absolute right-2 pointer-events-none" />
                          </div>
                        ) : (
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
                        )}

                        <button
                          type="button"
                          title="Refresh cached member metrics"
                          onClick={() => loadDashboardData(true)}
                          disabled={refreshing}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition"
                        >
                          <FaSyncAlt className={`w-3 h-3 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 w-full min-h-[260px] sm:min-h-[300px] h-full bg-slate-50/60 rounded-xl p-2 sm:p-3 border border-slate-100 flex items-center justify-center">
                      {loading ? (
                        <FaSpinner className="animate-spin text-slate-400 w-6 h-6" />
                      ) : leftChartMode === 'monthly' ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={membersAddedChartData} margin={{ top: 20, right: 15, left: -20, bottom: 5 }}>
                            <defs>
                              <linearGradient id="gradMembersAddedBar" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10B981" stopOpacity={1} />
                                <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                            <XAxis dataKey="month" tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontWeight: 800 }} />
                            <YAxis
                              domain={[0, maxMembersAddedVal]}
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
                            <Bar
                              dataKey="MembersAdded"
                              name="Members Added"
                              fill="url(#gradMembersAddedBar)"
                              radius={[6, 6, 0, 0]}
                              maxBarSize={28}
                            >
                              <LabelList dataKey="MembersAdded" content={renderBarCountLabel} />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={cumulativeChartData} margin={{ top: 28, right: 18, left: -10, bottom: 5 }}>
                            <defs>
                              <linearGradient id="gradCumulativeArea" x1="0" y1="0" x2="0" y2="1">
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
                              fill="url(#gradCumulativeArea)"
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
                      )}
                    </div>
                  </div>

                  {/* CHART 2 (RIGHT): Live Baptisms / Transfers by last_move_date & joining_method */}
                  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col h-full">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 shrink-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                            {movementMode === 'Baptisms' ? 'Baptisms Overview' : 'Transfers Overview'}
                          </h2>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              movementMode === 'Baptisms'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {movementYearTotal.toLocaleString()} in {movementYear}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-500 mt-0.5">
                          Live Entry Method by Last Move Date ({movementYear})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
                        <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
                          <button
                            type="button"
                            onClick={() => setMovementMode('Baptisms')}
                            className={`px-3 py-1 text-xs font-extrabold rounded-lg transition cursor-pointer ${
                              movementMode === 'Baptisms' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Baptisms
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovementMode('Transfers')}
                            className={`px-3 py-1 text-xs font-extrabold rounded-lg transition cursor-pointer ${
                              movementMode === 'Transfers' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Transfers
                          </button>
                        </div>

                        <div className="relative flex items-center shrink-0">
                          <select
                            aria-label="Select year for baptisms or transfers overview"
                            value={movementYear}
                            onChange={(e) => setMovementYear(Number(e.target.value))}
                            className={`appearance-none text-[11px] font-extrabold border rounded-lg pl-2.5 pr-6 py-1 cursor-pointer outline-none transition ${
                              movementMode === 'Baptisms'
                                ? 'text-blue-700 bg-blue-50 hover:bg-blue-100 border-blue-200'
                                : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-200'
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
                              movementMode === 'Baptisms' ? 'text-blue-700' : 'text-amber-800'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 w-full min-h-[260px] sm:min-h-[300px] h-full bg-slate-50/60 rounded-xl p-2 sm:p-3 border border-slate-100 flex items-center justify-center">
                      {loading ? (
                        <FaSpinner className="animate-spin text-slate-400 w-6 h-6" />
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={movementChartData} margin={{ top: 24, right: 15, left: -20, bottom: 5 }}>
                            <defs>
                              <linearGradient id="gradBaptismsToggle" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3B82F6" stopOpacity={1} />
                                <stop offset="100%" stopColor="#2563EB" stopOpacity={0.85} />
                              </linearGradient>
                              <linearGradient id="gradTransfersToggle" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#F59E0B" stopOpacity={1} />
                                <stop offset="100%" stopColor="#D97706" stopOpacity={0.85} />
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
                                fill="url(#gradBaptismsToggle)"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={28}
                              >
                                <LabelList dataKey="Baptisms" content={renderBarCountLabel} />
                              </Bar>
                            ) : (
                              <Bar
                                dataKey="Transfers"
                                name="Transfers"
                                fill="url(#gradTransfersToggle)"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={28}
                              >
                                <LabelList dataKey="Transfers" content={renderBarCountLabel} />
                              </Bar>
                            )}
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                </div>
              </section>

              {/* TIER 3: ARCHIVE & QUICK MODULE SHORTCUTS */}
              <section className="bg-emerald-50/65 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 shadow-xs shrink-0">
                <div className="mb-2.5">
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Archive & Quick Module Shortcuts</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {quickAccessModules.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setActiveTab(item.targetTab)}
                      className="bg-white p-3.5 rounded-xl border border-slate-200/90 flex flex-col justify-between hover:border-emerald-500 hover:shadow-xs transition duration-200 cursor-pointer group"
                    >
                      <div>
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-2.5 group-hover:bg-emerald-500 group-hover:text-white transition">
                          <FaFileAlt className="w-3.5 h-3.5" />
                        </div>
                        <h3 className="text-xs font-extrabold text-slate-900 leading-snug group-hover:text-emerald-700 transition">{item.title}</h3>
                        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5 font-bold">
                          <FaCalendarAlt className="w-3 h-3 text-slate-400" /> {item.date}
                        </p>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">{item.type}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveTab(item.targetTab);
                          }}
                          className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-[11px] rounded-lg transition shadow-xs cursor-pointer flex items-center gap-1"
                        >
                          Open <FaArrowRight className="w-2 h-2" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === 'admin-users' && <AdminUsers currentUserRole={currentUserRole} />}
          {activeTab === 'baptisms' && <Baptisms currentUserRole={currentUserRole} />}
          {activeTab === 'weddings' && <WeddingsAndNotifications currentUserRole={currentUserRole} />}
          {activeTab === 'membership' && <MembershipRecords currentUserRole={currentUserRole} />}
          {activeTab === 'dedications' && <ChildDedications currentUserRole={currentUserRole} />}
          {activeTab === 'meetings' && <MeetingsRecords currentUserRole={currentUserRole} />}
          {activeTab === 'departments' && <Departments currentUserRole={currentUserRole} />}
          {activeTab === 'communication' && <Communication currentUserRole={currentUserRole} />}
          {activeTab === 'holycommunion' && <HolyCommunion currentUserRole={currentUserRole} />}
          {activeTab === 'events' && <Events currentUserRole={currentUserRole} />}

        </main>
      </div>
    </div>
  );
};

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

export default ClerkDashboard;