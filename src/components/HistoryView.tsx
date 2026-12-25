import { useMemo, useState } from 'react';
import {
  Check,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Conversation } from '../types/medichat';

interface HistoryViewProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onRenameConversation: (id: string, title: string) => void;
  onRequestDeleteConversation: (conv: Conversation) => void;
  onRequestClearAll: () => void;
}

function getBucket(iso: string): 'Today' | 'Yesterday' | 'Previous' {
  const d = new Date(iso);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - 86400000;
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (target >= startToday) return 'Today';
  if (target >= startYesterday) return 'Yesterday';
  return 'Previous';
}

export function HistoryView({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onRenameConversation,
  onRequestDeleteConversation,
  onRequestClearAll,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = conversations.filter((c) => {
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
      );
    });

    const buckets: Array<{ label: 'Today' | 'Yesterday' | 'Previous'; items: Conversation[] }> = [
      { label: 'Today', items: [] },
      { label: 'Yesterday', items: [] },
      { label: 'Previous', items: [] },
    ];

    for (const c of filtered) {
      const b = buckets.find((x) => x.label === getBucket(c.updatedAt));
      if (b) b.items.push(c);
    }

    return buckets.filter((b) => b.items.length > 0);
  }, [conversations, search]);

  function saveEdit() {
    if (editingId && editingText.trim()) {
      onRenameConversation(editingId, editingText.trim());
    }
    setEditingId(null);
    setEditingText('');
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#102A43] dark:text-slate-50">
            Chat History
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Conversations are stored locally in this browser session and are not synced across
            devices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNewConversation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D92] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C8077]"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </button>
          {conversations.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-red-50 dark:border-red-900/60 dark:bg-[#112132] dark:text-red-300 dark:hover:bg-red-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search conversations or message contents..."
          aria-label="Search chat history"
          className="w-full rounded-xl border border-[#E5EAF0] bg-white py-2.5 pl-10 pr-4 text-sm text-[#102A43] placeholder:text-[#94A3B8] focus:border-[#0F9D92] focus:outline-none dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-100"
        />
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-[#E5EAF0] bg-white p-12 text-center dark:border-[#1E344A] dark:bg-[#112132]">
          <MessageSquare className="mx-auto h-8 w-8 text-[#94A3B8]" />
          <p className="mt-3 font-display text-sm font-bold text-[#102A43] dark:text-slate-100">
            {search ? 'No matching conversations' : 'No saved conversations yet'}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            {search
              ? 'Try searching for a different medical topic or keyword.'
              : 'Start a conversation with MediChat to review it here later.'}
          </p>
          {!search && (
            <button
              type="button"
              onClick={onNewConversation}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D92] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C8077]"
            >
              <Plus className="h-4 w-4" />
              Start Conversation
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <div key={group.label} className="space-y-2.5">
              <h2 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                {group.label}
              </h2>
              <div className="divide-y divide-[#E5EAF0] overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white dark:divide-[#1E344A] dark:border-[#1E344A] dark:bg-[#112132]">
                {group.items.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  const isEditing = editingId === conv.id;
                  const formatted = new Date(conv.updatedAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={conv.id}
                      className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                        isActive
                          ? 'bg-[#E7F5F2]/60 dark:bg-teal-950/30'
                          : 'hover:bg-[#F8FAFC] dark:hover:bg-[#0E1D2D]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              saveEdit();
                            }}
                            className="flex max-w-md items-center gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="flex-1 rounded-lg border border-[#0F9D92] bg-white px-3 py-1.5 text-sm text-[#102A43] focus:outline-none dark:bg-[#0D1A28] dark:text-slate-100"
                            />
                            <button
                              type="submit"
                              aria-label="Save title"
                              className="rounded-lg bg-[#0F9D92] p-1.5 text-white hover:bg-[#0C8077]"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectConversation(conv.id)}
                            className="block w-full text-left"
                          >
                            <div className="flex items-center gap-2">
                              <p className="truncate font-display text-sm font-semibold text-[#102A43] dark:text-slate-100">
                                {conv.title}
                              </p>
                              {isActive && (
                                <span className="font-mono text-[10px] font-semibold text-[#0F9D92] dark:text-teal-300">
                                  · Active
                                </span>
                              )}
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
                              {formatted} · {conv.messages.length} message
                              {conv.messages.length === 1 ? '' : 's'}
                            </p>
                          </button>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectConversation(conv.id)}
                            className="rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#102A43] hover:border-[#0F9D92] hover:bg-[#E7F5F2] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-100 dark:hover:bg-teal-950/50"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(conv.id);
                              setEditingText(conv.title);
                            }}
                            aria-label={`Rename ${conv.title}`}
                            className="rounded-lg border border-[#E5EAF0] p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#102A43] dark:border-[#1E344A] dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteConversation(conv)}
                            aria-label={`Delete ${conv.title}`}
                            className="rounded-lg border border-[#E5EAF0] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] dark:border-[#1E344A] dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
