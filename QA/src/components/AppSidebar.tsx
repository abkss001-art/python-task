import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  BellOff,
  BellRing,
  Bot,
  Check,
  ChevronDown,
  Columns3,
  Download,
  FolderPlus,
  Home,
  Layers,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Moon,
  PanelRightClose,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Table2,
  Terminal,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { StdIssue, SyncStatusInfo, TeamRole } from '../types/std';
import { useModalUx } from '../utils/modalViewportAndBack';

export interface AppSidebarProps {
  isDesktopOpen: boolean;
  isMobileOpen: boolean;
  onCloseDesktop: () => void;
  onCloseMobile: () => void;
  systems: string[];
  archivedSystems: string[];
  activeSystem: string;
  issues: StdIssue[];
  unreadChatBySystem: Record<string, number>;
  typingBySystem: Record<string, { author: string }[]>;
  viewMode: 'cards' | 'table' | 'kanban';
  onViewModeChange: (mode: 'cards' | 'table' | 'kanban') => void;
  onSelectSystem: (sys: string) => void;
  onAddSystem: (newSys: string) => void;
  onManageSystem?: (sys: string) => void;
  canCreateOrEdit: boolean;
  onOpenNewIssue: () => void;
  onOpenSystemChat: (sys: string) => void;
  onOpenMcpModal?: () => void;
  notificationsEnabled: boolean;
  onInstallAndNotify: () => void;
  canInstallApp: boolean;
  onInstallAppClick: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isAdmin: boolean;
  pendingJoinRequestsCount: number;
  onOpenAdminToolsModal: () => void;
  onOpenTeamModal: () => void;
  onOpenJoinRequestsModal: () => void;
  onOpenAdminReport: () => void;
  onOpenArchiveModal: () => void;
  onOpenDevVaultModal: () => void;
  currentUserName: string;
  currentUserRole: TeamRole;
  syncStatus: SyncStatusInfo;
  onManualSync: () => void;
  onOpenProfileModal: () => void;
  onLogoutUser: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  isDesktopOpen,
  isMobileOpen,
  onCloseDesktop,
  onCloseMobile,
  systems,
  archivedSystems,
  activeSystem,
  issues,
  unreadChatBySystem,
  typingBySystem,
  viewMode,
  onViewModeChange,
  onSelectSystem,
  onAddSystem,
  onManageSystem,
  canCreateOrEdit,
  onOpenNewIssue,
  onOpenSystemChat,
  onOpenMcpModal,
  notificationsEnabled,
  onInstallAndNotify,
  canInstallApp,
  onInstallAppClick,
  theme,
  onToggleTheme,
  isAdmin,
  pendingJoinRequestsCount,
  onOpenAdminToolsModal,
  onOpenTeamModal,
  onOpenJoinRequestsModal,
  onOpenAdminReport,
  onOpenArchiveModal,
  onOpenDevVaultModal,
  currentUserName,
  currentUserRole,
  syncStatus,
  onManualSync,
  onOpenProfileModal,
  onLogoutUser
}) => {
  const [isAddingSystem, setIsAddingSystem] = useState(false);
  const [newSystemName, setNewSystemName] = useState('');
  const [isSyncSpinning, setIsSyncSpinning] = useState(false);
  // Collapsible systems accordion: starts collapsed on HOME (cards already visible), open inside a system
  const [isSystemsOpen, setIsSystemsOpen] = useState<boolean>(() =>
    Boolean(activeSystem && activeSystem !== 'HOME')
  );
  const [systemSearch, setSystemSearch] = useState('');

  // Mobile drawer locks body scroll and closes cleanly on phone Back button / swipe-back
  useModalUx(isMobileOpen, onCloseMobile);

  const isInSystem = Boolean(activeSystem && activeSystem !== 'HOME');

  // Sync accordion default cleanly when transitioning between HOME and a system
  useEffect(() => {
    setIsSystemsOpen(isInSystem);
    if (!isInSystem) {
      setSystemSearch('');
    }
  }, [isInSystem]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const systemCounters = useMemo(() => {
    const openBySys: Record<string, number> = {};
    const criticalBySys: Record<string, number> = {};
    for (const iss of issues) {
      const sys = iss.system;
      if (iss.status !== 'נבדק תקין') {
        openBySys[sys] = (openBySys[sys] || 0) + 1;
        if (iss.severity === 'קריטית') {
          criticalBySys[sys] = (criticalBySys[sys] || 0) + 1;
        }
      }
    }
    return { openBySys, criticalBySys };
  }, [issues]);

  const filteredSystems = useMemo(() => {
    const q = systemSearch.trim().toLowerCase();
    if (!q) return systems;
    return systems.filter((s) => s.toLowerCase().includes(q));
  }, [systems, systemSearch]);

  const isViewingArchivedSystem = isInSystem && archivedSystems.includes(activeSystem);
  const activeUnreadChat = isInSystem ? unreadChatBySystem[activeSystem] || 0 : 0;
  const activeTyping = isInSystem ? (typingBySystem[activeSystem] || []).length > 0 : false;

  const userInitials = useMemo(() => {
    const parts = (currentUserName || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'צמ';
    if (parts.length === 1) return parts[0].slice(0, 2);
    return `${parts[0][0] || ''}${parts[1][0] || ''}`;
  }, [currentUserName]);

  const roleMeta = useMemo(() => {
    if (isAdmin) {
      return {
        label: 'מנהל מערכת',
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
      };
    }
    if (currentUserRole === 'dev') {
      return {
        label: 'צוות פיתוח',
        badge: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300'
      };
    }
    return {
      label: 'בודק QA',
      badge: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
    };
  }, [isAdmin, currentUserRole]);

  const handleCreateSystem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSystemName.trim();
    if (!cleaned) return;
    onAddSystem(cleaned);
    setNewSystemName('');
    setIsAddingSystem(false);
  };

  const runAction = (fn: () => void, closeOnMobile = true) => {
    if (closeOnMobile && isMobileOpen) {
      onCloseMobile();
    }
    fn();
  };

  const renderSidebarBody = (mode: 'desktop' | 'mobile') => (
    <div
      className="flex flex-col h-full bg-white dark:bg-[#0e1420] text-slate-900 dark:text-slate-100 select-none"
      dir="rtl"
    >
      {/* Top Strip inside Sidebar */}
      <div
        className={`flex items-center justify-between gap-2 px-3.5 py-3 border-b border-slate-200/80 dark:border-slate-800 shrink-0 ${
          mode === 'mobile' ? 'safe-top' : ''
        }`}
      >
        <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 tracking-tight">
          ניווט ופעולות מהירות
        </span>
        <button
          type="button"
          onClick={mode === 'mobile' ? onCloseMobile : onCloseDesktop}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label="סגור חלון צד"
          title="סגור חלון צד"
        >
          {mode === 'mobile' ? (
            <X className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Scrollable Categorized Menu */}
      <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-area px-3 py-3 space-y-5">
        {/* Category 1: Navigation & Systems */}
        <section aria-label="ניווט ומערכות" className="space-y-1">
          <div className="px-2 pb-1 text-[11px] font-extrabold text-slate-400 dark:text-slate-500">
            ניווט ומערכות
          </div>

          <button
            type="button"
            onClick={() => runAction(() => onSelectSystem('HOME'))}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              !isInSystem
                ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-500/30'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">דף הבית</span>
            </span>
          </button>

          {/* Collapsible Systems Accordion ("מערכות (N)") — keeps Tools & Admin always visible even with 20-50+ systems */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsSystemsOpen((prev) => !prev)}
              aria-expanded={isSystemsOpen}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span className="truncate">מערכות ({systems.length})</span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                  isSystemsOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isSystemsOpen && (
              <div className="mt-1 space-y-1.5 pr-1">
                {/* Quick Search inside Systems Accordion when > 5 systems */}
                {systems.length > 5 && (
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={systemSearch}
                      onChange={(e) => setSystemSearch(e.target.value)}
                      placeholder="חיפוש מערכת…"
                      aria-label="חיפוש ברשימת המערכות"
                      className="w-full pr-8 pl-7 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 rtl-safe"
                    />
                    {systemSearch && (
                      <button
                        type="button"
                        onClick={() => setSystemSearch('')}
                        aria-label="נקה חיפוש מערכת"
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}

                {/* Bounded Scrollable Systems List (max-h-[185px]) */}
                <div className="max-h-[185px] overflow-y-auto modal-scroll-area space-y-0.5 pl-0.5">
                  {filteredSystems.length === 0 ? (
                    <div className="px-2.5 py-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
                      לא נמצאו מערכות תואמות
                    </div>
                  ) : (
                    filteredSystems.map((sys) => {
                      const isSelected = activeSystem === sys;
                      const openCount = systemCounters.openBySys[sys] || 0;
                      const criticalCount = systemCounters.criticalBySys[sys] || 0;
                      const unreadChat = unreadChatBySystem[sys] || 0;

                      return (
                        <div key={sys} className="group flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => runAction(() => onSelectSystem(sys))}
                            className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer text-right ${
                              isSelected
                                ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-500/30'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  isSelected
                                    ? 'bg-blue-600 dark:bg-blue-400'
                                    : criticalCount > 0
                                    ? 'bg-rose-500'
                                    : openCount > 0
                                    ? 'bg-amber-500'
                                    : 'bg-slate-300 dark:bg-slate-600'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="truncate bidi-isolate">{sys}</span>
                            </span>

                            <span className="flex items-center gap-1.5 shrink-0 tabular-nums">
                              {unreadChat > 0 && (
                                <span
                                  className="w-2 h-2 rounded-full bg-rose-500"
                                  title={`${unreadChat} הודעות צ׳אט שלא נקראו`}
                                />
                              )}
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                                  isSelected
                                    ? 'bg-blue-600/10 dark:bg-blue-400/20 text-blue-700 dark:text-blue-200'
                                    : openCount > 0
                                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    : 'text-slate-400 dark:text-slate-500'
                                }`}
                                title={`${openCount} תקלות פתוחות`}
                              >
                                {openCount}
                              </span>
                            </span>
                          </button>

                          {isAdmin && onManageSystem && (
                            <button
                              type="button"
                              onClick={() => runAction(() => onManageSystem(sys))}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 opacity-75 group-hover:opacity-100 transition-colors cursor-pointer shrink-0"
                              title={`ניהול מערכת ${sys}`}
                              aria-label={`ניהול מערכת ${sys}`}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {isAdmin && isViewingArchivedSystem && (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold">
                    <span className="flex items-center gap-1.5 truncate">
                      <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate bidi-isolate">{activeSystem} (ארכיון)</span>
                    </span>
                  </div>
                )}

                {isAdmin && (
                  <div className="pt-0.5">
                    {!isAddingSystem ? (
                      <button
                        type="button"
                        onClick={() => setIsAddingSystem(true)}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <FolderPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>+ הוסף מערכת</span>
                      </button>
                    ) : (
                      <form onSubmit={handleCreateSystem} className="flex items-center gap-1 pt-0.5">
                        <input
                          type="text"
                          value={newSystemName}
                          onChange={(e) => setNewSystemName(e.target.value)}
                          placeholder="שם מערכת חדשה…"
                          aria-label="שם מערכת חדשה"
                          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-blue-400 dark:border-blue-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 rtl-safe"
                        />
                        <button
                          type="submit"
                          aria-label="אשר הוספת מערכת"
                          className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingSystem(false);
                            setNewSystemName('');
                          }}
                          aria-label="ביטול"
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Category 2: Quick Actions (Only when inside a system) */}
        {isInSystem && (
          <section
            aria-label="פעולות מהירות"
            className="space-y-1.5 pt-3 border-t border-slate-200/80 dark:border-slate-800"
          >
            <div className="px-2 pb-0.5 text-[11px] font-extrabold text-slate-400 dark:text-slate-500">
              פעולות מהירות
            </div>

            {canCreateOrEdit && (
              <button
                type="button"
                onClick={() => runAction(onOpenNewIssue)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span>תקלה חדשה</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => runAction(() => onOpenSystemChat(activeSystem))}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                activeUnreadChat > 0
                  ? 'bg-rose-50/90 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 hover:bg-rose-100/80'
                  : 'bg-slate-50/80 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <MessageCircle
                  className={`w-4 h-4 shrink-0 ${
                    activeUnreadChat > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">צ׳אט מערכתי</span>
                {activeTyping && (
                  <span
                    className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"
                    title="מישהו כותב עכשיו…"
                  />
                )}
              </span>
              {activeUnreadChat > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold tabular-nums">
                  {activeUnreadChat > 99 ? '99+' : activeUnreadChat}
                </span>
              )}
            </button>

            {/* Quick View Switcher (Smart Table / Cards / Kanban) */}
            <div className="pt-1">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
                <button
                  type="button"
                  onClick={() => runAction(() => onViewModeChange('table'))}
                  className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                  title="טבלה חכמה"
                >
                  <Table2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">טבלה</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => onViewModeChange('cards'))}
                  className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    viewMode === 'cards'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                  title="כרטיסיות"
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">כרטיסיות</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => onViewModeChange('kanban'))}
                  className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    viewMode === 'kanban'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                  title="לוח קנבן"
                >
                  <Columns3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">קנבן</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Category 3: Tools & Preferences (Visible to ALL logged-in users) */}
        <section
          aria-label="כלים והעדפות"
          className="space-y-1 pt-3 border-t border-slate-200/80 dark:border-slate-800"
        >
          <div className="px-2 pb-0.5 text-[11px] font-extrabold text-slate-400 dark:text-slate-500">
            כלים והעדפות
          </div>

          {onOpenMcpModal && (
            <button
              type="button"
              onClick={() => runAction(onOpenMcpModal)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              title="חבר את Antigravity או Claude לחשבון שלך (MCP)"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Bot className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>סוכן AI</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-mono font-bold">
                MCP
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => runAction(onInstallAndNotify)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              {notificationsEnabled ? (
                <BellRing className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <BellOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              )}
              <span>התראות</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                notificationsEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {notificationsEnabled ? 'פעיל' : 'כבוי'}
            </span>
          </button>

          {canInstallApp && (
            <button
              type="button"
              onClick={() => runAction(onInstallAppClick)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-500/10 hover:bg-blue-100/80 dark:hover:bg-blue-500/20 border border-blue-200/70 dark:border-blue-500/25 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>התקן כאפליקציה</span>
              </span>
              <span className="text-[10px] font-mono opacity-80">PWA</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? 'מצב בהיר' : 'מצב כהה'}</span>
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {theme === 'dark' ? 'לילה' : 'יום'}
            </span>
          </button>
        </section>

        {/* Category 4: Admin Shortcuts (Admins only) */}
        {isAdmin && (
          <section
            aria-label="ניהול"
            className="space-y-1 pt-3 border-t border-slate-200/80 dark:border-slate-800"
          >
            <div className="px-2 pb-0.5 text-[11px] font-extrabold text-slate-400 dark:text-slate-500">
              ניהול
            </div>

            <button
              type="button"
              onClick={() => runAction(onOpenAdminToolsModal)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>כלי מנהל</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => runAction(onOpenTeamModal)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <span>ניהול חברי צוות</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => runAction(onOpenJoinRequestsModal)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <UserPlus
                  className={`w-4 h-4 shrink-0 ${
                    pendingJoinRequestsCount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>בקשות הצטרפות</span>
              </span>
              {pendingJoinRequestsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono font-black tabular-nums animate-pulse">
                  {pendingJoinRequestsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => runAction(onOpenAdminReport)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <span>דוח מנהלים</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => runAction(onOpenArchiveModal)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Archive className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <span>ארכיון</span>
              </span>
              {archivedSystems.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-mono font-bold tabular-nums">
                  {archivedSystems.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => runAction(onOpenDevVaultModal)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <span>כספת מפתח</span>
              </span>
            </button>
          </section>
        )}
      </div>

      {/* Sticky Clean Footer: User + Role, Live Sync Status, Logout */}
      <div
        className={`shrink-0 border-t border-slate-200/80 dark:border-slate-800 p-3 space-y-2 bg-slate-50/70 dark:bg-slate-950/50 ${
          mode === 'mobile' ? 'safe-bottom' : ''
        }`}
      >
        {/* Live Sync Status Button */}
        <button
          type="button"
          onClick={() => {
            setIsSyncSpinning(true);
            onManualSync();
            setTimeout(() => setIsSyncSpinning(false), 900);
          }}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
            syncStatus.connected
              ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/80'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300'
          }`}
          title="לחץ לרענון סנכרון חי"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2 w-2 shrink-0">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  syncStatus.connected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  syncStatus.connected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            </span>
            <span className="truncate">{syncStatus.connected ? 'סנכרון חי' : 'מתחבר…'}</span>
          </span>
          <span className="flex items-center gap-1.5 shrink-0 tabular-nums">
            <span dir="ltr">{syncStatus.onlineCount}</span>
            <span>מחוברים</span>
            <RefreshCw
              className={`w-3 h-3 ${isSyncSpinning ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </span>
        </button>

        {/* User Profile Row + Logout */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => runAction(onOpenProfileModal)}
            className="flex-1 min-w-0 flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer text-right"
            title="צפה בפרופיל ובפעילות שלך"
          >
            <span className="w-8 h-8 rounded-full bg-blue-600 dark:bg-blue-500 text-white text-xs font-black flex items-center justify-center shrink-0">
              {userInitials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate rtl-safe">
                {currentUserName}
              </span>
              <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold ${roleMeta.badge}`}>
                {roleMeta.label}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => runAction(onLogoutUser)}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 transition-colors cursor-pointer shrink-0"
            title="התנתק / החלף משתמש"
            aria-label="התנתק"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Docked Collapsible Right Rail (lg+) */}
      {isDesktopOpen && (
        <aside
          aria-label="תפריט צד ראשי"
          className="hidden lg:block w-[256px] shrink-0 border-l border-slate-200/80 dark:border-slate-800 sticky top-14 h-[calc(100dvh-3.5rem)] z-20"
        >
          {renderSidebarBody('desktop')}
        </aside>
      )}

      {/* Mobile / Tablet Slide-Over Drawer (< lg) — z-40 strictly below z-50 modals */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 flex justify-start bg-slate-950/55 backdrop-blur-[2px] overscroll-none animate-in fade-in"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="תפריט ניווט וכלים"
          onClick={onCloseMobile}
        >
          <div
            className="w-[84vw] max-w-[310px] h-[100dvh] shadow-2xl border-l border-slate-200 dark:border-slate-800 overflow-hidden drawer-slide-in-right"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody('mobile')}
          </div>
        </div>
      )}
    </>
  );
};
