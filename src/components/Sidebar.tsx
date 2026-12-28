import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  FolderOpen,
  History,
  Info,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { MediChatGradientMark } from './MediChatBrand';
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
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function getBucket(isoDate: string): 'Today' | 'Earlier' {
  const date = new Date(isoDate);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return target >= startOfToday ? 'Today' : 'Earlier';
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
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const groupedRecent = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = conversations.filter((conv) => {
      if (!q) return true;
      return (
        conv.title.toLowerCase().includes(q) ||
        conv.messages.some((m) => m.content.toLowerCase().includes(q))
      );
    });

    const today: Conversation[] = [];
    const earlier: Conversation[] = [];

    for (const conv of filtered) {
      if (getBucket(conv.updatedAt) === 'Today') {
        today.push(conv);
      } else {
        earlier.push(conv);
      }
    }

    return [
      { label: 'Today' as const, items: today },
      { label: 'Earlier' as const, items: earlier },
    ].filter((g) => g.items.length > 0);
  }, [conversations, searchQuery]);

  const navItems: Array<{ id: ActiveView; label: string; icon: typeof History }> = [
    { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
    { id: 'documents', label: 'Document Library', icon: FolderOpen },
    { id: 'history', label: 'Chat History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'about', label: 'About', icon: Info },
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

  const sidebarBody = (
    <div className="flex h-full flex-col border-r border-[rgba(242,242,245,0.12)] bg-[rgba(7,5,12,0.82)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] backdrop-blur-[22px]">
      {/* Brand mark */}
      <div className="flex items-center justify-between px-4 pb-4 pt-5">
        <button
          type="button"
          onClick={() => {
            onSelectView('chat');
            onCloseMobile();
          }}
          className="flex min-w-0 items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <MediChatGradientMark className="h-7 w-7 shrink-0" />
          <span className="truncate text-[16px] font-semibold tracking-[-0.02em] text-[#F2F2F5]">
            MediChat
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-[rgba(242,242,245,0.64)] transition-colors hover:bg-white/10 hover:text-[#F2F2F5] min-[820px]:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Outlined "New question" button */}
      <div className="px-3.5 pb-4">
        <button
          type="button"
          onClick={() => {
            onNewConversation();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[rgba(242,242,245,0.16)] bg-transparent px-3.5 py-2.5 text-[13px] font-medium text-[#F2F2F5] transition-colors hover:border-[rgba(201,184,255,0.4)] hover:bg-[rgba(42,35,56,0.42)]"
        >
          <Plus className="h-4 w-4 shrink-0 text-[rgba(242,242,245,0.78)]" />
          <span>New question</span>
        </button>
      </div>

      {/* Quiet navigation links */}
      <nav aria-label="Workspace navigation" className="space-y-0.5 px-2.5 pb-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                isActive
                  ? 'bg-[rgba(242,242,245,0.1)] font-medium text-[#F2F2F5]'
                  : 'text-[rgba(242,242,245,0.62)] hover:bg-[rgba(242,242,245,0.06)] hover:text-[#F2F2F5]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-80" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Past conversations in two quiet groups: Today & Earlier */}
      <div className="flex min-h-0 flex-1 flex-col border-t border-[rgba(242,242,245,0.1)] px-2.5 pt-3.5">
        {conversations.length > 0 && (
          <div className="relative mb-3 px-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[rgba(242,242,245,0.4)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats…"
              aria-label="Search past conversations"
              className="w-full rounded-lg border border-[rgba(242,242,245,0.1)] bg-[rgba(42,35,56,0.3)] py-1.5 pl-8 pr-2.5 text-xs text-[#F2F2F5] placeholder:text-[rgba(242,242,245,0.4)] focus:border-[rgba(201,184,255,0.35)] focus:outline-none"
            />
          </div>
        )}

        <div className="quiet-scroll flex-1 space-y-4 overflow-y-auto px-0.5 pb-4">
          {groupedRecent.length === 0 ? (
            <p className="px-2.5 py-3 text-xs text-[rgba(242,242,245,0.44)]">
              {searchQuery ? 'No matching chats.' : 'Past questions appear here.'}
            </p>
          ) : (
            groupedRecent.map((group) => (
              <div key={group.label}>
                <p className="mb-1 px-2.5 text-[11px] font-medium text-[rgba(242,242,245,0.44)]">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive = activeView === 'chat' && activeConversationId === conv.id;
                    const isEditing = editingId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                          isActive
                            ? 'bg-[rgba(242,242,245,0.1)] text-[#F2F2F5]'
                            : 'text-[rgba(242,242,245,0.68)] hover:bg-[rgba(242,242,245,0.06)] hover:text-[#F2F2F5]'
                        }`}
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitEditing();
                            }}
                            className="flex min-w-0 flex-1 items-center gap-1"
                          >
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              autoFocus
                              onBlur={commitEditing}
                              aria-label="Rename conversation"
                              className="w-full rounded bg-white/10 px-1.5 py-0.5 text-xs text-[#F2F2F5] focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Save conversation name"
                              className="rounded p-0.5 text-[#C9B8FF] hover:bg-white/10"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          </form>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectConversation(conv.id);
                                onCloseMobile();
                              }}
                              className="min-w-0 flex-1 truncate px-0.5 text-left text-[13px]"
                            >
                              {conv.title}
                            </button>
                            <div className="flex shrink-0 items-center gap-0.5 opacity-80 min-[820px]:opacity-0 min-[820px]:group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startEditing(conv);
                                }}
                                aria-label={`Rename ${conv.title}`}
                                className="rounded p-1 text-[rgba(242,242,245,0.52)] hover:bg-white/10 hover:text-[#F2F2F5]"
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
                                className="rounded p-1 text-[rgba(242,242,245,0.52)] hover:bg-[rgba(255,111,160,0.18)] hover:text-[#FF6FA0]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quiet bottom corpus summary & credit */}
      <div className="space-y-1 border-t border-[rgba(242,242,245,0.1)] px-4 py-3 text-[11px] leading-relaxed text-[rgba(242,242,245,0.48)]">
        <p className="truncate font-mono tabular-nums">
          {health
            ? `${health.chunksLoaded.toLocaleString()} chunks · ${
                health.llmConfigured ? health.activeProvider : 'Passage retrieval'
              }`
            : 'Loading index…'}
        </p>
        <p className="truncate">
          By{' '}
          <a
            href="https://www.linkedin.com/in/yugalofficial"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[rgba(201,184,255,0.82)] transition-colors hover:text-[#F2F2F5] hover:underline"
          >
            Yugal (linkedin:yugalofficial)
          </a>
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed 264px sidebar */}
      <aside className="hidden h-[100dvh] w-[264px] shrink-0 min-[820px]:block">
        {sidebarBody}
      </aside>

      {/* Mobile slide-in drawer below 820px */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex min-[820px]:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-[100dvh] w-[272px] max-w-[85vw] shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
