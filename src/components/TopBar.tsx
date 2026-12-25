import { Menu, Moon, PanelLeftClose, PanelLeftOpen, ShieldCheck, Sun } from 'lucide-react';
import type { ActiveView } from '../types/medichat';

interface TopBarProps {
  activeView: ActiveView;
  isDark: boolean;
  onToggleTheme: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
  onOpenMobileSidebar: () => void;
}

const VIEW_LABELS: Record<ActiveView, string> = {
  chat: 'Trusted · Accurate · Document-Grounded',
  history: 'Chat History',
  kb: 'Medical Knowledge Base',
  documents: 'Document Library',
  settings: 'Settings & Configuration',
  about: 'About MediChat',
};

export function TopBar({
  activeView,
  isDark,
  onToggleTheme,
  sidebarCollapsed,
  onToggleSidebarCollapse,
  onOpenMobileSidebar,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2.5 border-b border-[#E5EAF0] bg-white/95 px-3 backdrop-blur-sm sm:h-16 sm:gap-4 sm:px-6 dark:border-[#1E344A] dark:bg-[#0E1D2D]/95">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {/* Mobile drawer button */}
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5EAF0] text-[#172B4D] transition-colors hover:bg-slate-50 lg:hidden dark:border-[#1E344A] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop sidebar collapse toggle */}
        <button
          type="button"
          onClick={onToggleSidebarCollapse}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[#E5EAF0] text-[#64748B] transition-colors hover:bg-slate-50 hover:text-[#102A43] lg:inline-flex dark:border-[#1E344A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        {/* Trust / Page Context Indicator */}
        <div className="flex min-w-0 items-center gap-2 rounded-lg border border-[#D8ECE8] bg-[#F2FAF8] px-3 py-1.5 dark:border-teal-900/60 dark:bg-teal-950/35">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F9D92] dark:text-teal-400" />
          <span className="truncate text-xs font-semibold text-[#102A43] sm:text-sm dark:text-teal-100">
            {VIEW_LABELS[activeView]}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        {/* Theme toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5EAF0] bg-[#F6F9FC] px-2.5 text-xs font-medium text-[#172B4D] transition-colors hover:border-[#0F9D92]/50 hover:bg-[#E7F5F2] dark:border-[#1E344A] dark:bg-[#132537] dark:text-slate-200 dark:hover:border-teal-600/50 dark:hover:bg-slate-800"
        >
          {isDark ? (
            <>
              <Moon className="h-4 w-4 text-teal-300" />
              <span className="hidden sm:inline whitespace-nowrap">Dark</span>
            </>
          ) : (
            <>
              <Sun className="h-4 w-4 text-amber-500" />
              <span className="hidden sm:inline whitespace-nowrap">Light</span>
            </>
          )}
        </button>

        {/* User badge */}
        <div className="flex items-center gap-2 rounded-full border border-[#E5EAF0] bg-white py-1 pl-1 pr-3 dark:border-[#1E344A] dark:bg-[#132537]">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#102A43] text-xs font-bold text-white dark:bg-[#0F9D92]">
            Y
          </span>
          <span className="hidden text-xs font-semibold text-[#172B4D] sm:inline whitespace-nowrap dark:text-slate-100">
            Yugal
          </span>
        </div>
      </div>
    </header>
  );
}
