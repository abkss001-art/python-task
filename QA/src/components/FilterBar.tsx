import React, { useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  Columns3,
  Download,
  Filter,
  Flame,
  LayoutGrid,
  MessageCircle,
  MonitorSmartphone,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Table2,
  UserCheck,
  X
} from 'lucide-react';
import {
  PLATFORMS,
  STATUSES,
  STATUS_CONFIG,
  StdIssue,
  StdPlatform,
  StdStatus
} from '../types/std';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  platformFilter: StdPlatform | 'ALL';
  onPlatformFilterChange: (p: StdPlatform | 'ALL') => void;
  statusFilter: StdStatus | 'ALL';
  onStatusFilterChange: (s: StdStatus | 'ALL') => void;
  quickPreset: 'ALL' | 'MY_ISSUES' | 'CRITICAL';
  onQuickPresetChange: (preset: 'ALL' | 'MY_ISSUES' | 'CRITICAL') => void;
  myIssuesCount: number;
  criticalIssuesCount: number;
  viewMode: 'cards' | 'table' | 'kanban';
  onViewModeChange: (mode: 'cards' | 'table' | 'kanban') => void;
  systemIssues: StdIssue[];
  filteredCount: number;
  onExportCsv: () => void;
  onResetFilters: () => void;
  canCreateOrEdit?: boolean;
  onOpenNewIssue?: () => void;
  onOpenSystemChat?: () => void;
  unreadChatCount?: number;
  isChatOpen?: boolean;
  hasChatTyping?: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  onSearchChange,
  platformFilter,
  onPlatformFilterChange,
  statusFilter,
  onStatusFilterChange,
  quickPreset,
  onQuickPresetChange,
  myIssuesCount,
  criticalIssuesCount,
  viewMode,
  onViewModeChange,
  systemIssues,
  filteredCount,
  onExportCsv,
  onResetFilters,
  canCreateOrEdit = false,
  onOpenNewIssue,
  onOpenSystemChat,
  unreadChatCount = 0,
  isChatOpen = false,
  hasChatTyping = false
}) => {
  // Status summary strip: collapsed by default for a clean screen, opens on click
  const [showStatusSummary, setShowStatusSummary] = useState<boolean>(false);
  // Filters & view controls: open by default, collapsible on click for maximum workspace height
  const [showFiltersPanel, setShowFiltersPanel] = useState<boolean>(true);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    platformFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    quickPreset !== 'ALL';

  const getStatusCount = (status: StdStatus) =>
    systemIssues.filter((i) => i.status === status).length;

  return (
    <div className="space-y-2.5 mb-4" dir="rtl">
      {/* Compact Top Control Row: Summary + Filters Toggle + Desktop Quick Chat / New Issue */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setShowStatusSummary((prev) => !prev)}
            aria-expanded={showStatusSummary}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
              showStatusSummary
                ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-300 dark:border-blue-500/40 text-blue-700 dark:text-blue-300'
                : 'bg-white dark:bg-[#111826] border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>סיכום תקלות</span>
            <span className="px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[11px] tabular-nums">
              {systemIssues.length}
            </span>
            {!showStatusSummary && statusFilter !== 'ALL' && (
              <span className="px-1.5 py-0.2 rounded-md bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-200 text-[10px]">
                {statusFilter}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                showStatusSummary ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setShowFiltersPanel((prev) => !prev)}
            aria-expanded={showFiltersPanel}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
              showFiltersPanel
                ? 'bg-slate-900 dark:bg-blue-600 border-slate-900 dark:border-blue-500 text-white'
                : hasActiveFilters
                ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-300 dark:border-blue-500/40 text-blue-700 dark:text-blue-300'
                : 'bg-white dark:bg-[#111826] border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>סינון ותצוגה</span>
            {!showFiltersPanel && hasActiveFilters && (
              <span className="px-1.5 py-0.2 rounded-md bg-blue-600 text-white text-[10px] font-bold tabular-nums">
                סינון פעיל • {filteredCount}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                showFiltersPanel ? 'rotate-180 text-white/80' : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
          </button>

          {!showFiltersPanel && hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer"
              title="איפוס כל הסינונים"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>איפוס</span>
            </button>
          )}
        </div>

        {/* Desktop Quick Actions (always reachable in 1 click even when Sidebar is closed) */}
        <div className="hidden sm:flex items-center gap-2">
          {onOpenSystemChat && (
            <button
              type="button"
              onClick={onOpenSystemChat}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                isChatOpen
                  ? 'bg-blue-600 text-white border-blue-600'
                  : unreadChatCount > 0
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-800 hover:bg-rose-100/80'
                  : 'bg-white dark:bg-[#111826] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200/90 dark:border-slate-800'
              }`}
              title="פתח צ׳אט קבוצתי של המערכת"
            >
              <MessageCircle
                className={`w-3.5 h-3.5 ${
                  isChatOpen ? 'text-white' : unreadChatCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'
                }`}
                aria-hidden="true"
              />
              <span>צ׳אט צוות</span>
              {hasChatTyping && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" title="מישהו כותב עכשיו…" />
              )}
              {unreadChatCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-mono tabular-nums">
                  {unreadChatCount > 99 ? '99+' : unreadChatCount}
                </span>
              )}
            </button>
          )}

          {canCreateOrEdit && onOpenNewIssue && (
            <button
              type="button"
              onClick={onOpenNewIssue}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
              <span>תקלה חדשה</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Interactive Status Summary Strip */}
      {showStatusSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 animate-in fade-in">
          <button
            type="button"
            onClick={() => onStatusFilterChange('ALL')}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-right transition-colors cursor-pointer tabular-nums ${
              statusFilter === 'ALL'
                ? 'bg-blue-50/90 border-blue-400 ring-2 ring-blue-500/25 dark:bg-blue-500/15 dark:border-blue-500'
                : 'bg-white hover:bg-slate-50 border-slate-200/90 dark:bg-[#111826] dark:border-slate-800 dark:hover:bg-slate-800/70'
            }`}
          >
            <div>
              <div
                className={`text-[11px] font-bold ${
                  statusFilter === 'ALL'
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                סה״כ תקלות
              </div>
              <div className="text-lg font-extrabold font-mono text-slate-900 dark:text-slate-100">
                {systemIssues.length}
              </div>
            </div>
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                statusFilter === 'ALL' ? 'bg-blue-600 dark:bg-blue-400' : 'bg-slate-300 dark:bg-slate-600'
              }`}
              aria-hidden="true"
            />
          </button>

          {STATUSES.map((st) => {
            const cfg = STATUS_CONFIG[st];
            const count = getStatusCount(st);
            const isSelected = statusFilter === st;

            return (
              <button
                key={st}
                type="button"
                onClick={() => onStatusFilterChange(isSelected ? 'ALL' : st)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-right transition-colors cursor-pointer tabular-nums ${
                  isSelected
                    ? `${cfg.bgBadge} ${cfg.borderBadge} ring-2 ${cfg.activeRing}`
                    : 'bg-white hover:bg-slate-50 border-slate-200/90 dark:bg-[#111826] dark:border-slate-800 dark:hover:bg-slate-800/70'
                }`}
              >
                <div>
                  <div className={`text-[11px] font-bold ${cfg.textBadge}`}>{st}</div>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100 font-mono">
                    {count}
                  </div>
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${cfg.dotColor}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}

      {/* Slim Compact Controls Bar (Concept A Engineering Density — high on screen!) */}
      {showFiltersPanel && (
        <div className="bg-white dark:bg-[#111826] rounded-xl border border-slate-200/90 dark:border-slate-800 p-2.5 sm:p-3 space-y-2.5 animate-in fade-in">
          {/* Row 1: Search + View Switcher + Excel Export inline on desktop */}
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="חיפוש חופשי או לפי מזהה (#10, כותרת, מהות שגיאה, כותב)…"
                aria-label="חיפוש תקלות"
                className="w-full pr-9 pl-8 py-1.5 sm:py-2 rounded-lg border border-slate-200 dark:border-slate-700/90 bg-slate-50/80 dark:bg-[#0b0f17] focus:bg-white dark:focus:bg-[#0b0f17] text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-colors rtl-safe"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  title="נקה חיפוש"
                  aria-label="נקה חיפוש"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
              <div className="flex items-center bg-slate-100 dark:bg-[#172033] p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
                <button
                  type="button"
                  onClick={() => onViewModeChange('table')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>טבלה חכמה</span>
                </button>

                <button
                  type="button"
                  onClick={() => onViewModeChange('cards')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    viewMode === 'cards'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>כרטיסיות</span>
                </button>

                <button
                  type="button"
                  onClick={() => onViewModeChange('kanban')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    viewMode === 'kanban'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>קנבן</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onExportCsv}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                title="ייצא את התקלות המסוננות לקובץ Excel / CSV"
                aria-label="ייצוא Excel"
              >
                <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" aria-hidden="true" />
                <span className="hidden sm:inline">ייצוא Excel</span>
              </button>
            </div>
          </div>

          {/* Row 2: Quick Presets + Platform & Status Dropdowns */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => onQuickPresetChange(quickPreset === 'MY_ISSUES' ? 'ALL' : 'MY_ISSUES')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 tabular-nums ${
                quickPreset === 'MY_ISSUES'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500/50'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>התקלות שלי</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                  quickPreset === 'MY_ISSUES'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {myIssuesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickPresetChange(quickPreset === 'CRITICAL' ? 'ALL' : 'CRITICAL')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 tabular-nums ${
                quickPreset === 'CRITICAL'
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-50/70 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/90 dark:border-rose-900/70 hover:bg-rose-100/70'
              }`}
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  quickPreset === 'CRITICAL' ? 'text-white fill-white' : 'text-rose-500 fill-rose-500'
                }`}
                aria-hidden="true"
              />
              <span>קריטיות</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                  quickPreset === 'CRITICAL'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200'
                }`}
              >
                {criticalIssuesCount}
              </span>
            </button>

            <div className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" />

            {/* Platform Dropdown */}
            <div
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                platformFilter !== 'ALL'
                  ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-300 dark:border-blue-500/40 text-blue-700 dark:text-blue-300'
                  : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70'
              }`}
            >
              <MonitorSmartphone className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 pointer-events-none" aria-hidden="true" />
              <span className="pointer-events-none">
                {platformFilter === 'ALL' ? 'כל הפלטפורמות' : platformFilter}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none" aria-hidden="true" />
              <select
                value={platformFilter}
                onChange={(e) => onPlatformFilterChange(e.target.value as StdPlatform | 'ALL')}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                aria-label="סנן לפי פלטפורמה"
              >
                <option value="ALL">כל הפלטפורמות</option>
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Dropdown */}
            <div
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                statusFilter !== 'ALL'
                  ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-300 dark:border-blue-500/40 text-blue-700 dark:text-blue-300'
                  : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70'
              }`}
            >
              <Filter className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 pointer-events-none" aria-hidden="true" />
              <span className="pointer-events-none">
                {statusFilter === 'ALL' ? 'כל הסטטוסים' : statusFilter}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none" aria-hidden="true" />
              <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value as StdStatus | 'ALL')}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                aria-label="סנן לפי סטטוס"
              >
                <option value="ALL">כל הסטטוסים</option>
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer shrink-0 tabular-nums"
                title="איפוס כל הסינונים"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>איפוס ({filteredCount})</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
