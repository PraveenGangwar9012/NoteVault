import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  RotateCcw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeAnalyticsInsights,
  type SemesterActivityDatum,
  type StatusDistributionDatum,
} from '../utils/analytics';
import { InteractiveHeading, SectionFrame } from './SectionFrame';
import {
  ActivityChartVisual,
  RepositoryStatusVisual,
} from './SectionVisuals';

interface AnalyticsSectionProps {
  semesterSeries: SemesterActivityDatum[];
  statusDist: StatusDistributionDatum[];
  totalNotes: number;
  activeSemesterFilter: string;
  activeStatusFilter: string;
  onSelectSemesterFilter: (semester: string) => void;
  onSelectStatusFilter: (status: string) => void;
  onNavigateReview: () => void;
  theme: 'light' | 'dark';
}

type SeriesKey = 'Approved' | 'Pending' | 'Rejected';

interface DonutSectorShapeProps {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  fill: string;
  index?: number;
}

function renderDonutSector(
  props: unknown,
  activeIdx: number | null
) {
  const {
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
    index,
  } = props as DonutSectorShapeProps;

  const isActive = activeIdx !== null && index === activeIdx;
  const isDimmed = activeIdx !== null && index !== activeIdx;

  return (
    <g>
      {isActive && (
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={outerRadius + 6}
          outerRadius={outerRadius + 10}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
          opacity={0.34}
          cornerRadius={4}
        />
      )}
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={isActive ? innerRadius - 2 : innerRadius}
        outerRadius={isActive ? outerRadius + 5 : outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        fillOpacity={isDimmed ? 0.42 : 1}
        cornerRadius={6}
      />
    </g>
  );
}

interface SemesterTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    payload?: SemesterActivityDatum;
  }>;
}

const SemesterCustomTooltip: React.FC<SemesterTooltipProps> = ({
  active,
  label,
  payload,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  const total = datum?.total ?? 0;
  const approvedPct =
    total > 0 && datum ? Math.round((datum.Approved / total) * 100) : 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-indigo-500/40 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md shadow-xl p-3.5 min-w-[184px] text-xs space-y-2">
      <div className="flex items-center justify-between gap-4 pb-1.5 border-b border-slate-100 dark:border-slate-800">
        <span className="font-bold text-slate-900 dark:text-white">{label}</span>
        <span className="nv-tabular font-semibold text-indigo-600 dark:text-cyan-400">
          {total} {total === 1 ? 'note' : 'notes'}
        </span>
      </div>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-3 text-slate-600 dark:text-slate-300"
          >
            <span className="inline-flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="nv-tabular font-semibold text-slate-900 dark:text-white">
              {entry.value ?? 0}
            </span>
          </div>
        ))}
      </div>
      {total > 0 && (
        <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Approval share</span>
            <span className="nv-tabular font-semibold">{approvedPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
              style={{ width: `${approvedPct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({
  semesterSeries,
  statusDist,
  totalNotes,
  activeSemesterFilter,
  activeStatusFilter,
  onSelectSemesterFilter,
  onSelectStatusFilter,
  onNavigateReview,
  theme,
}) => {
  const [chartMode, setChartMode] = useState<'bars' | 'area'>('bars');
  const [visibleSeries, setVisibleSeries] = useState<Record<SeriesKey, boolean>>({
    Approved: true,
    Pending: true,
    Rejected: true,
  });
  const [hoveredSemester, setHoveredSemester] = useState<number | null>(null);
  const [activeStatusIdx, setActiveStatusIdx] = useState<number | null>(null);

  const insights = useMemo(
    () => computeAnalyticsInsights(semesterSeries, statusDist),
    [semesterSeries, statusDist]
  );

  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(148,163,184,0.13)' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Prevent turning off all three series at once
      if (!next.Approved && !next.Pending && !next.Rejected) {
        return prev;
      }
      return next;
    });
  };

  const handleBarClick = (entry: SemesterActivityDatum | undefined) => {
    if (!entry) return;
    const semStr = String(entry.semesterNumber);
    onSelectSemesterFilter(activeSemesterFilter === semStr ? 'All' : semStr);
  };

  const selectedStatusSlice =
    activeStatusIdx !== null ? statusDist[activeStatusIdx] : null;
  const centerValue = selectedStatusSlice ? selectedStatusSlice.value : totalNotes;
  const centerLabel = selectedStatusSlice
    ? `${selectedStatusSlice.name} (${
        totalNotes > 0
          ? Math.round((selectedStatusSlice.value / totalNotes) * 100)
          : 0
      }%)`
    : 'Total Notes';

  const statusMeta: Record<
    'Approved' | 'Pending' | 'Flagged',
    {
      icon: React.ComponentType<{ className?: string }>;
      filterTarget: string;
      gradientId: string;
      barClass: string;
      textClass: string;
      dotColor: string;
    }
  > = {
    Approved: {
      icon: CheckCircle2,
      filterTarget: 'Approved',
      gradientId: 'nvStatusGradApproved',
      barClass: 'from-indigo-600 to-violet-500 dark:from-indigo-500 dark:to-violet-400',
      textClass: 'text-indigo-600 dark:text-indigo-300',
      dotColor: isDark ? '#6366F1' : '#4F46E5',
    },
    Pending: {
      icon: Clock,
      filterTarget: 'Pending',
      gradientId: 'nvStatusGradPending',
      barClass: 'from-sky-500 to-cyan-400 dark:from-cyan-400 dark:to-sky-400',
      textClass: 'text-sky-600 dark:text-cyan-300',
      dotColor: isDark ? '#22D3EE' : '#0EA5E9',
    },
    Flagged: {
      icon: AlertTriangle,
      filterTarget: 'Rejected',
      gradientId: 'nvStatusGradFlagged',
      barClass: 'from-rose-500 to-pink-500 dark:from-rose-400 dark:to-pink-400',
      textClass: 'text-rose-600 dark:text-rose-300',
      dotColor: isDark ? '#FB7185' : '#F43F5E',
    },
  };

  const handleStatusInteract = (name: 'Approved' | 'Pending' | 'Flagged') => {
    if (name === 'Flagged') {
      onSelectStatusFilter(activeStatusFilter === 'Rejected' ? 'All' : 'Rejected');
      return;
    }
    onSelectStatusFilter(activeStatusFilter === name ? 'All' : name);
  };

  return (
    <section
      aria-label="Notes analytics and status distribution"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5"
    >
      {/* Left 8 Cols: Interactive Notes Activity by Semester */}
      <SectionFrame
        as="div"
        accent="indigo-cyan"
        data-testid="section-notes-activity"
        className="p-6 lg:col-span-8 flex flex-col justify-between"
      >
        {/* Header & Interactive Mode + Series Controls */}
        <div className="space-y-4 mb-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <ActivityChartVisual />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <InteractiveHeading
                    as="h2"
                    accent="indigo-cyan"
                    className="text-base font-bold text-slate-900 dark:text-white"
                  >
                    Notes Activity by Semester
                  </InteractiveHeading>
                  {activeSemesterFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => onSelectSemesterFilter('All')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Filtered: Sem {activeSemesterFilter} (Clear)
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Peak activity in{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {insights.peakSemesterLabel}
                  </span>{' '}
                  (<span className="nv-tabular">{insights.peakSemesterCount}</span>{' '}
                  uploads) · Click any semester to filter the table below
                </p>
              </div>
            </div>

            {/* Chart Visualization Mode Switcher */}
            <div
              role="group"
              aria-label="Chart visualization style"
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 shrink-0"
            >
              <button
                type="button"
                onClick={() => setChartMode('bars')}
                aria-pressed={chartMode === 'bars'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  chartMode === 'bars'
                    ? 'bg-white dark:bg-[#131826] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Stacked Bars
              </button>
              <button
                type="button"
                onClick={() => setChartMode('area')}
                aria-pressed={chartMode === 'area'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  chartMode === 'area'
                    ? 'bg-white dark:bg-[#131826] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                Area Trend
              </button>
            </div>
          </div>

          {/* Interactive Series Filter Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Toggle chart series visibility"
              className="flex flex-wrap items-center gap-2"
            >
              {(
                [
                  {
                    key: 'Approved' as const,
                    swatch: 'bg-indigo-600 dark:bg-indigo-400',
                  },
                  {
                    key: 'Pending' as const,
                    swatch: 'bg-sky-500 dark:bg-cyan-400',
                  },
                  {
                    key: 'Rejected' as const,
                    swatch: 'bg-rose-500 dark:bg-rose-400',
                  },
                ] as const
              ).map((s) => {
                const enabled = visibleSeries[s.key];
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => toggleSeries(s.key)}
                    aria-pressed={enabled}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      enabled
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                        : 'border-transparent bg-transparent text-slate-400 dark:text-slate-500 line-through opacity-70 hover:opacity-100'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-xs ${s.swatch}`} />
                    {s.key}
                  </button>
                );
              })}
            </div>

            {/* Quick Semester Interactive Selector Strip */}
            <div
              role="group"
              aria-label="Quick semester filter"
              className="hidden sm:flex items-center gap-1"
            >
              {semesterSeries.map((sem) => {
                const isSelected =
                  activeSemesterFilter === String(sem.semesterNumber);
                return (
                  <button
                    key={sem.semesterNumber}
                    type="button"
                    onClick={() => handleBarClick(sem)}
                    onMouseEnter={() => setHoveredSemester(sem.semesterNumber)}
                    onMouseLeave={() => setHoveredSemester(null)}
                    aria-pressed={isSelected}
                    aria-label={`Filter Semester ${sem.semesterNumber} (${sem.total} notes)`}
                    className={`px-2 py-1 rounded-md text-[11px] nv-tabular font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#5E5CE6] text-white dark:bg-cyan-500 dark:text-slate-950'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    S{sem.semesterNumber}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Chart Canvas */}
        <div className="w-full h-[252px]" data-testid="activity-chart-container">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'bars' ? (
              <BarChart
                data={semesterSeries}
                margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                barCategoryGap="24%"
                onMouseMove={(state) => {
                  const idx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : null;
                  setHoveredSemester(idx !== null ? idx + 1 : null);
                }}
                onMouseLeave={() => setHoveredSemester(null)}
                onClick={(state) => {
                  const idx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : null;
                  if (idx !== null && semesterSeries[idx]) {
                    handleBarClick(semesterSeries[idx]);
                  }
                }}
              >
                <defs>
                  <linearGradient id="nvBarApproved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isDark ? '#818CF8' : '#6366F1'} />
                    <stop offset="100%" stopColor={isDark ? '#4F46E5' : '#4338CA'} />
                  </linearGradient>
                  <linearGradient id="nvBarPending" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isDark ? '#38BDF8' : '#38BDF8'} />
                    <stop offset="100%" stopColor={isDark ? '#06B6D4' : '#0284C7'} />
                  </linearGradient>
                  <linearGradient id="nvBarRejected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isDark ? '#FDA4AF' : '#FB7185'} />
                    <stop offset="100%" stopColor={isDark ? '#F43F5E' : '#E11D48'} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 4"
                  stroke={gridStroke}
                  vertical={false}
                />
                <XAxis
                  dataKey="semester"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<SemesterCustomTooltip />}
                  cursor={{
                    fill: isDark
                      ? 'rgba(34, 211, 238, 0.08)'
                      : 'rgba(94, 92, 230, 0.07)',
                    radius: 8,
                  }}
                />
                {visibleSeries.Approved && (
                  <Bar
                    dataKey="Approved"
                    stackId="a"
                    fill="url(#nvBarApproved)"
                    radius={[4, 4, 4, 4]}
                    className="cursor-pointer"
                  >
                    {semesterSeries.map((entry) => {
                      const dimmed =
                        (activeSemesterFilter !== 'All' &&
                          activeSemesterFilter !== String(entry.semesterNumber)) ||
                        (hoveredSemester !== null &&
                          hoveredSemester !== entry.semesterNumber);
                      return (
                        <Cell
                          key={`app-${entry.semesterNumber}`}
                          fill="url(#nvBarApproved)"
                          fillOpacity={dimmed ? 0.38 : 1}
                        />
                      );
                    })}
                  </Bar>
                )}
                {visibleSeries.Pending && (
                  <Bar
                    dataKey="Pending"
                    stackId="a"
                    fill="url(#nvBarPending)"
                    radius={[4, 4, 4, 4]}
                    className="cursor-pointer"
                  >
                    {semesterSeries.map((entry) => {
                      const dimmed =
                        (activeSemesterFilter !== 'All' &&
                          activeSemesterFilter !== String(entry.semesterNumber)) ||
                        (hoveredSemester !== null &&
                          hoveredSemester !== entry.semesterNumber);
                      return (
                        <Cell
                          key={`pen-${entry.semesterNumber}`}
                          fill="url(#nvBarPending)"
                          fillOpacity={dimmed ? 0.38 : 1}
                        />
                      );
                    })}
                  </Bar>
                )}
                {visibleSeries.Rejected && (
                  <Bar
                    dataKey="Rejected"
                    stackId="a"
                    fill="url(#nvBarRejected)"
                    radius={[6, 6, 4, 4]}
                    className="cursor-pointer"
                  >
                    {semesterSeries.map((entry) => {
                      const dimmed =
                        (activeSemesterFilter !== 'All' &&
                          activeSemesterFilter !== String(entry.semesterNumber)) ||
                        (hoveredSemester !== null &&
                          hoveredSemester !== entry.semesterNumber);
                      return (
                        <Cell
                          key={`rej-${entry.semesterNumber}`}
                          fill="url(#nvBarRejected)"
                          fillOpacity={dimmed ? 0.38 : 1}
                        />
                      );
                    })}
                  </Bar>
                )}
              </BarChart>
            ) : (
              <AreaChart
                data={semesterSeries}
                margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                onClick={(state) => {
                  const idx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : null;
                  if (idx !== null && semesterSeries[idx]) {
                    handleBarClick(semesterSeries[idx]);
                  }
                }}
              >
                <defs>
                  <linearGradient id="nvAreaApproved" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={isDark ? '#818CF8' : '#5E5CE6'}
                      stopOpacity={0.48}
                    />
                    <stop
                      offset="95%"
                      stopColor={isDark ? '#4F46E5' : '#5E5CE6'}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient id="nvAreaPending" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={isDark ? '#22D3EE' : '#0EA5E9'}
                      stopOpacity={0.45}
                    />
                    <stop
                      offset="95%"
                      stopColor={isDark ? '#06B6D4' : '#0EA5E9'}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient id="nvAreaRejected" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={isDark ? '#FB7185' : '#F43F5E'}
                      stopOpacity={0.4}
                    />
                    <stop
                      offset="95%"
                      stopColor={isDark ? '#F43F5E' : '#F43F5E'}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 4"
                  stroke={gridStroke}
                  vertical={false}
                />
                <XAxis
                  dataKey="semester"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<SemesterCustomTooltip />} />
                {visibleSeries.Approved && (
                  <Area
                    type="monotone"
                    dataKey="Approved"
                    stroke={isDark ? '#818CF8' : '#4F46E5'}
                    strokeWidth={2.5}
                    fill="url(#nvAreaApproved)"
                    activeDot={{ r: 6, strokeWidth: 2, stroke: isDark ? '#0B0F19' : '#FFFFFF' }}
                  />
                )}
                {visibleSeries.Pending && (
                  <Area
                    type="monotone"
                    dataKey="Pending"
                    stroke={isDark ? '#22D3EE' : '#0EA5E9'}
                    strokeWidth={2.5}
                    fill="url(#nvAreaPending)"
                    activeDot={{ r: 6, strokeWidth: 2, stroke: isDark ? '#0B0F19' : '#FFFFFF' }}
                  />
                )}
                {visibleSeries.Rejected && (
                  <Area
                    type="monotone"
                    dataKey="Rejected"
                    stroke={isDark ? '#FB7185' : '#F43F5E'}
                    strokeWidth={2.5}
                    fill="url(#nvAreaRejected)"
                    activeDot={{ r: 6, strokeWidth: 2, stroke: isDark ? '#0B0F19' : '#FFFFFF' }}
                  />
                )}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </SectionFrame>

      {/* Right 4 Cols: Interactive Repository Status Donut + Animated Graphic Breakdown */}
      <SectionFrame
        as="div"
        accent="violet-magenta"
        data-testid="section-repository-status"
        className="p-6 lg:col-span-4 flex flex-col justify-between"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <RepositoryStatusVisual />
            <div>
              <InteractiveHeading
                as="h2"
                accent="violet-magenta"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Repository Status
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Hover or click a status to inspect &amp; filter
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateReview}
            className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 nv-interactive-link whitespace-nowrap shrink-0 cursor-pointer"
          >
            Moderate
          </button>
        </div>

        {/* Interactive Radial Donut Graphic */}
        <div className="relative w-full h-[206px] my-1">
          {/* Decorative subtle concentric graphic ring behind donut */}
          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <circle
              cx="100"
              cy="100"
              r="88"
              fill="none"
              stroke={isDark ? 'rgba(99,102,241,0.16)' : 'rgba(79,70,229,0.12)'}
              strokeWidth="1"
              strokeDasharray="4 6"
            />
          </svg>

          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                <linearGradient id="nvStatusGradApproved" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#818CF8' : '#6366F1'} />
                  <stop offset="100%" stopColor={isDark ? '#4F46E5' : '#4338CA'} />
                </linearGradient>
                <linearGradient id="nvStatusGradPending" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#38BDF8' : '#38BDF8'} />
                  <stop offset="100%" stopColor={isDark ? '#06B6D4' : '#0284C7'} />
                </linearGradient>
                <linearGradient id="nvStatusGradFlagged" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#FDA4AF' : '#FB7185'} />
                  <stop offset="100%" stopColor={isDark ? '#F43F5E' : '#E11D48'} />
                </linearGradient>
              </defs>
              <Pie
                data={statusDist}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={78}
                paddingAngle={4}
                stroke="none"
                cornerRadius={5}
                shape={(props: unknown) =>
                  renderDonutSector(props, activeStatusIdx)
                }
                onMouseEnter={(_, idx) => setActiveStatusIdx(idx)}
                onMouseLeave={() => setActiveStatusIdx(null)}
                onClick={(entry) => {
                  if (entry?.name) {
                    handleStatusInteract(
                      entry.name as 'Approved' | 'Pending' | 'Flagged'
                    );
                  }
                }}
                className="cursor-pointer"
              >
                {statusDist.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={`url(#${statusMeta[entry.name].gradientId})`}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Dynamic Center Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
            <span
              className="text-2xl font-bold nv-tabular text-slate-900 dark:text-white transition-all"
              data-testid="status-donut-center-value"
            >
              {centerValue}
            </span>
            <span
              className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 leading-tight mt-0.5"
              data-testid="status-donut-center-label"
            >
              {centerLabel}
            </span>
          </div>
        </div>

        {/* Interactive Graphic Breakdown Bars */}
        <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          {statusDist.map((item, idx) => {
            const meta = statusMeta[item.name];
            const Icon = meta.icon;
            const sharePct = insights.statusShares[item.name];
            const isActiveFilter = activeStatusFilter === meta.filterTarget;
            const isHovered = activeStatusIdx === idx;

            return (
              <button
                key={item.name}
                type="button"
                onMouseEnter={() => setActiveStatusIdx(idx)}
                onMouseLeave={() => setActiveStatusIdx(null)}
                onClick={() => handleStatusInteract(item.name)}
                aria-pressed={isActiveFilter}
                aria-label={`Filter by ${item.name} notes (${item.value} notes, ${sharePct}%)`}
                className={`w-full p-2 rounded-xl text-left transition-all cursor-pointer ${
                  isActiveFilter
                    ? 'bg-indigo-50/90 dark:bg-indigo-950/60 ring-1 ring-indigo-400/50 dark:ring-cyan-400/50'
                    : isHovered
                    ? 'bg-slate-50 dark:bg-slate-800/70'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                    <Icon className={`w-3.5 h-3.5 ${meta.textClass}`} />
                    {item.name}
                  </span>
                  <span className="nv-tabular text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">
                      {item.value}
                    </strong>{' '}
                    · {sharePct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${meta.barClass} transition-all duration-300`}
                    style={{ width: `${Math.max(4, sharePct)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </SectionFrame>
    </section>
  );
};
