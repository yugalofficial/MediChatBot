import { useMemo, useState } from 'react';
import { Check, MessageSquare, Pencil, Plus, Search, Trash2 } from 'lucide-react';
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

function getBucket(iso: string): 'Today' | 'Earlier' {
  const d = new Date(iso);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return target >= startToday ? 'Today' : 'Earlier';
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

    const today: Conversation[] = [];
    const earlier: Conversation[] = [];
    for (const c of filtered) {
      if (getBucket(c.updatedAt) === 'Today') today.push(c);
      else earlier.push(c);
    }
    return [
      { label: 'Today' as const, items: today },
      { label: 'Earlier' as const, items: earlier },
    ].filter((b) => b.items.length > 0);
  }, [conversations, search]);

  function saveEdit() {
    if (editingId && editingText.trim()) {
      onRenameConversation(editingId, editingText.trim());
    }
    setEditingId(null);
    setEditingText('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-[#F2F2F5]">
            Chat History
          </h1>
          <p className="mt-1 text-sm text-[rgba(242,242,245,0.64)]">
            Conversations are stored locally in this browser.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNewConversation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2F2F5] px-4 py-2 text-xs font-medium text-[#07050C] transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            New question
          </button>
          {conversations.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(255,111,160,0.3)] bg-[rgba(255,111,160,0.08)] px-3.5 py-2 text-xs font-medium text-[#FF6FA0] transition-colors hover:bg-[rgba(255,111,160,0.16)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[rgba(242,242,245,0.4)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search conversations or messages…"
          aria-label="Search chat history"
          className="glass-surface w-full rounded-xl py-2.5 pl-10 pr-4 text-sm text-[#F2F2F5] placeholder:text-[rgba(242,242,245,0.4)] focus:border-[rgba(201,184,255,0.4)] focus:outline-none"
        />
      </div>

      {grouped.length === 0 ? (
        <div className="glass-surface rounded-2xl p-12 text-center">
          <MessageSquare className="mx-auto h-7 w-7 text-[rgba(242,242,245,0.4)]" />
          <p className="mt-3 text-sm font-medium text-[#F2F2F5]">
            {search ? 'No matching conversations' : 'No saved conversations yet'}
          </p>
          <p className="mt-1 text-xs text-[rgba(242,242,245,0.56)]">
            {search
              ? 'Try a different keyword or topic.'
              : 'Ask MediChat a question to see it here later.'}
          </p>
          {!search && (
            <button
              type="button"
              onClick={onNewConversation}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#F2F2F5] px-4 py-2 text-xs font-medium text-[#07050C] hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Start a question
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <div key={group.label} className="space-y-2">
              <h2 className="px-1 text-xs font-medium text-[rgba(242,242,245,0.48)]">
                {group.label}
              </h2>
              <div className="glass-surface divide-y divide-[rgba(242,242,245,0.08)] overflow-hidden rounded-2xl">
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
                        isActive ? 'bg-[rgba(201,184,255,0.08)]' : 'hover:bg-white/[0.03]'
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
                              className="flex-1 rounded-lg border border-[rgba(201,184,255,0.45)] bg-[rgba(7,5,12,0.7)] px-3 py-1.5 text-sm text-[#F2F2F5] focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Save title"
                              className="rounded-lg bg-[#F2F2F5] p-1.5 text-[#07050C]"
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
                              <p className="truncate text-sm font-medium text-[#F2F2F5]">
                                {conv.title}
                              </p>
                              {isActive && (
                                <span className="font-mono text-[10px] text-[#C9B8FF]">
                                  · active
                                </span>
                              )}
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-[rgba(242,242,245,0.48)] tabular-nums">
                              {formatted} · {conv.messages.length} message
                              {conv.messages.length === 1 ? '' : 's'}
                            </p>
                          </button>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectConversation(conv.id)}
                            className="rounded-lg border border-[rgba(242,242,245,0.12)] px-3 py-1.5 text-xs font-medium text-[#F2F2F5] hover:border-[rgba(201,184,255,0.35)] hover:bg-white/[0.05]"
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
                            className="rounded-lg border border-[rgba(242,242,245,0.12)] p-1.5 text-[rgba(242,242,245,0.58)] hover:bg-white/10 hover:text-[#F2F2F5]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteConversation(conv)}
                            aria-label={`Delete ${conv.title}`}
                            className="rounded-lg border border-[rgba(242,242,245,0.12)] p-1.5 text-[rgba(242,242,245,0.58)] hover:border-[rgba(255,111,160,0.4)] hover:bg-[rgba(255,111,160,0.14)] hover:text-[#FF6FA0]"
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
