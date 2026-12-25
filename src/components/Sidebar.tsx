import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  FileText,
  FolderOpen,
  HelpCircle,
  History,
  Info,
  MessageSquarePlus,
  Pencil,
  Search,
  Settings,
  Trash2,
  X,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { MediChatLogoMark } from './MediChatBrand';
import type { ActiveView, Conversation, HealthStatus } from '../types/medichat';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewConversation: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onRequestDeleteConversation: (conv: Conversation) => void;
  health: HealthStatus | null;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenHelp: () => void;
}

function getGroupLabel(isoDate: string): 'Today' | 'Yesterday' | 'Previous' {
  const date = new Date(isoDate);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  if (target >= startOfToday) return 'Today';
  if (target >= startOfYesterday) return 'Yesterday';
  return 'Previous';
}

function formatTimeShort(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function Sidebar({
  activeView,
  onSelectView,
  conversations,
  activeConversationId,
  onNewConversation,
  onSelectConversation,
  onRenameConversation,
  onRequestDeleteConversation,
  health,
  collapsed,
  mobileOpen,
  onCloseMobile,
  onOpenHelp,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const groupedRecent = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = conversations
      .filter((conv) => {
        if (!q) return true;
        return (
          conv.title.toLowerCase().includes(q) ||
          conv.messages.some((m) => m.content.toLowerCase().includes(q))
        );
      })
      .slice(0, 6);

    const groups: Array<{ label: 'Today' | 'Yesterday' | 'Previous'; items: Conversation[] }> = [
      { label: 'Today', items: [] },
      { label: 'Yesterday', items: [] },
      { label: 'Previous', items: [] },
    ];

    for (const conv of filtered) {
      const bucket = getGroupLabel(conv.updatedAt);
      const group = groups.find((g) => g.label === bucket);
      if (group) group.items.push(conv);
    }

    return groups.filter((g) => g.items.length > 0);
  }, [conversations, searchQuery]);

  const navItems: Array<{ id: ActiveView; label: string; icon: typeof History }> = [
    { id: 'history', label: 'Chat History', icon: History },
    { id: 'kb', label: 'Medical Knowledge Base', icon: BookOpen },
    { id: 'documents', label: 'Document Library', icon: FolderOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'about', label: 'About MediChat', icon: Info },
  ];

  function startEditing(conv: Conversation) {
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  }

  function commitEditing() {
    if (editingId && editingTitle.trim()) {
      onRenameConversation(editingId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  }

  function handleNavClick(view: ActiveView) {
    onSelectView(view);
    onCloseMobile();
  }

  const sidebarContent = (isCompact: boolean) => (
    <div className="sidebar-gradient flex h-full flex-col text-slate-100">
      {/* Brand section */}
      <div className="flex items-center justify-between px-4 pb-4 pt-5">
        <button
          type="button"
          onClick={() => handleNavClick('chat')}
          className={`flex min-w-0 items-center gap-3 text-left ${isCompact ? 'mx-auto' : ''}`}
        >
          <MediChatLogoMark className="h-9 w-9 shrink-0" />
          {!isCompact && (
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold tracking-tight text-white">
                MediChat
              </p>
              <p className="truncate text-[11px] font-medium text-slate-300/80">
                Medical Knowledge Assistant
              </p>
            </div>
          )}
        </button>

        {/* Close button on mobile */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* New Conversation Button */}
      <div className="px-3.5 pb-4">
        <button
          type="button"
          onClick={() => {
            onNewConversation();
            onCloseMobile();
          }}
          title="New Conversation"
          className={`flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#14B8A6] to-[#0F9D92] py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-[#10A898] hover:to-[#0C8077] focus-visible:ring-2 focus-visible:ring-teal-300 ${
            isCompact ? 'px-2' : 'px-4'
          }`}
        >
          <MessageSquarePlus className="h-4 w-4 shrink-0" />
          {!isCompact && <span className="truncate">New Conversation</span>}
        </button>
      </div>

      {/* Primary Nav */}
      <nav aria-label="Primary navigation" className="space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={isCompact ? item.label : undefined}
              onClick={() => handleNavClick(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white/12 text-white'
                  : 'text-slate-200/85 hover:bg-white/8 hover:text-white'
              } ${isCompact ? 'justify-center' : ''}`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  isActive ? 'text-teal-300' : 'text-slate-300/80'
                }`}
              />
              {!isCompact && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Recent Conversations */}
      {!isCompact && (
        <div className="mt-5 flex min-h-0 flex-1 flex-col border-t border-white/10 px-3.5 pt-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-200">Recent Conversations</h2>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {conversations.length}
            </span>
          </div>

          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              aria-label="Search conversations"
              className="w-full rounded-lg border border-white/15 bg-white/6 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-teal-400/70 focus:bg-white/10 focus:outline-none"
            />
          </div>

          <div className="sidebar-scrollbar mt-3 flex-1 space-y-3 overflow-y-auto pr-0.5">
            {groupedRecent.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-slate-400">
                {searchQuery ? 'No matching chats found.' : 'Your conversations will appear here.'}
              </p>
            ) : (
              groupedRecent.map((group) => (
                <div key={group.label}>
                  <p className="mb-1.5 px-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((conv) => {
                      const isActive = activeView === 'chat' && activeConversationId === conv.id;
                      const isEditing = editingId === conv.id;

                      return (
                        <div
                          key={conv.id}
                          className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                            isActive
                              ? 'bg-[#0F9D92]/25 text-white ring-1 ring-teal-400/35'
                              : 'text-slate-200/85 hover:bg-white/8'
                          }`}
                        >
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              isActive ? 'bg-teal-400/20 text-teal-200' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </div>

                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  commitEditing();
                                }}
                                className="flex items-center gap-1"
                              >
                                <input
                                  type="text"
                                  value={editingTitle}
                                  onChange={(e) => setEditingTitle(e.target.value)}
                                  autoFocus
                                  onBlur={commitEditing}
                                  aria-label="Rename conversation"
                                  className="w-full rounded bg-white/15 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                />
                                <button
                                  type="submit"
                                  aria-label="Save conversation name"
                                  className="rounded p-0.5 text-teal-300 hover:bg-white/10"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                              </form>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectConversation(conv.id);
                                  onCloseMobile();
                                }}
                                className="block w-full text-left"
                              >
                                <p className="truncate text-xs font-medium text-white">
                                  {conv.title}
                                </p>
                                <p className="truncate text-[10px] text-slate-300/75 tabular-nums">
                                  {group.label} · {formatTimeShort(conv.updatedAt)}
                                </p>
                              </button>
                            )}
                          </div>

                          {!isEditing && (
                            <div className="flex shrink-0 items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startEditing(conv);
                                }}
                                aria-label={`Rename ${conv.title}`}
                                className="rounded p-1 text-slate-300 hover:bg-white/15 hover:text-white"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRequestDeleteConversation(conv);
                                }}
                                aria-label={`Delete ${conv.title}`}
                                className="rounded p-1 text-slate-300 hover:bg-red-500/25 hover:text-red-200"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}

                          {isActive && !isEditing && (
                            <span
                              className="h-2 w-2 shrink-0 rounded-full bg-teal-300"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => handleNavClick('history')}
            className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/8 hover:text-white"
          >
            View All History
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Spacer when compact */}
      {isCompact && <div className="flex-1" />}

      {/* Bottom Real Status & Help */}
      <div className="mt-auto space-y-2.5 border-t border-white/10 p-3.5">
        {!isCompact && (
          <div className="rounded-xl border border-white/12 bg-white/5 p-3 text-[11px] leading-relaxed">
            <div className="flex items-center gap-2 text-slate-100">
              <Zap className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="truncate font-medium">
                Model: {health?.activeModel ?? 'Checking...'}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-slate-200">
              {health?.llmConfigured ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              )}
              <span className="truncate">
                Provider: {health?.activeProvider ?? 'Checking...'}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-slate-200">
              <Database
                className={`h-3.5 w-3.5 shrink-0 ${
                  health?.vectorDbStatus === 'Active' ? 'text-emerald-400' : 'text-red-400'
                }`}
              />
              <span className="truncate tabular-nums">
                KB:{' '}
                {health
                  ? `${health.vectorDbStatus === 'Active' ? 'Ready' : 'Unavailable'} (${health.chunksLoaded.toLocaleString()})`
                  : 'Loading...'}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenHelp();
            onCloseMobile();
          }}
          title={isCompact ? 'Help & Documentation' : undefined}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/8 hover:text-white ${
            isCompact ? 'justify-center' : ''
          }`}
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          {!isCompact && <span>Help &amp; Documentation</span>}
        </button>

        {!isCompact && (
          <p className="px-2 font-mono text-[10px] text-slate-400">v1.0.0</p>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 ease-out lg:block ${
          collapsed ? 'w-[76px]' : 'w-[272px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(collapsed)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#081523]/65 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[280px] max-w-[85vw] shadow-2xl">
            {sidebarContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
