import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, StickyNote } from 'lucide-react';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';
import { PartnerNote } from '../types';
import { formatShortDate } from '../data/catalog';
import { ConfirmModal } from './ConfirmModal';

interface NotesViewProps {
  onOpenAddNote: () => void;
  onOpenEditNote: (note: PartnerNote) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  onOpenAddNote,
  onOpenEditNote,
}) => {
  const { t } = useLanguage();
  const { notes, deleteNote, isMutating } = useStock();
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<PartnerNote | null>(null);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => {
        const dateDiff = (b.date || '').localeCompare(a.date || '');
        if (dateDiff !== 0) return dateDiff;
        return (b.updatedAt || b.createdAt || '').localeCompare(
          a.updatedAt || a.createdAt || ''
        );
      })
      .filter((note) =>
        q ? note.partnerName.toLowerCase().includes(q) : true
      );
  }, [notes, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const ok = await deleteNote(pendingDelete.id);
    if (ok) {
      setPendingDelete(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Search + Add Note */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#8A8A90] absolute top-1/2 -translate-y-1/2 left-3.5 rtl:left-auto rtl:right-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            id="notes-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.notes.searchPlaceholder}
            className="w-full min-h-[44px] bg-[#151518] border border-[#29292D] rounded-xl pl-10 pr-4 rtl:pl-4 rtl:pr-10 text-sm text-white placeholder:text-[#7D7D84] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25 focus:border-[#C9A227]"
          />
        </div>

        <button
          type="button"
          id="notes-add-btn"
          onClick={onOpenAddNote}
          className="min-h-[44px] px-5 rounded-xl bg-[#C9A227] hover:bg-[#D8B45A] text-[#0B0B0D] text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D69C] shadow-[0_6px_18px_rgba(201,162,39,0.18)]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t.notes.addNote}</span>
        </button>
      </div>

      {/* Notes List */}
      {filteredNotes.length === 0 ? (
        <div className="bg-[#151518] border border-[#29292D] rounded-2xl px-6 py-12 text-center space-y-3">
          <StickyNote className="w-8 h-8 text-[#D8B45A] mx-auto opacity-85" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">
              {searchQuery.trim() ? t.notes.noMatches : t.notes.emptyTitle}
            </h2>
            {!searchQuery.trim() && (
              <p className="text-sm text-[#B9B9BD] max-w-sm mx-auto">
                {t.notes.emptySubtitle}
              </p>
            )}
          </div>
          {!searchQuery.trim() && (
            <button
              type="button"
              onClick={onOpenAddNote}
              className="mt-2 min-h-[44px] px-5 rounded-xl border border-[#C9A227]/45 bg-[#1B1810] hover:bg-[#C9A227] text-[#E8D69C] hover:text-[#0B0B0D] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.notes.addNote}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              id={`note-item-${note.id}`}
              className="bg-[#151518] border border-[#29292D] hover:border-[#C9A227]/30 transition-colors rounded-2xl p-4 sm:p-5 flex items-start justify-between gap-4 shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h2 className="text-sm font-bold text-white">{note.partnerName}</h2>
                  <span className="text-xs font-mono tabular-nums text-[#D8B45A]">
                    {formatShortDate(note.date)}
                  </span>
                </div>
                <p className="text-sm text-[#B9B9BD] whitespace-pre-wrap leading-relaxed break-words">
                  {note.note}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  id={`edit-note-${note.id}`}
                  disabled={isMutating}
                  onClick={() => onOpenEditNote(note)}
                  aria-label={`${t.common.edit}: ${note.partnerName}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#29292D] bg-[#0F0F12] hover:border-[#C9A227]/50 hover:text-[#E8D69C] text-[#B9B9BD] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  id={`delete-note-${note.id}`}
                  disabled={isMutating}
                  onClick={() => setPendingDelete(note)}
                  aria-label={`${t.common.delete}: ${note.partnerName}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#29292D] bg-[#0F0F12] hover:bg-[#241315] text-[#B9B9BD] hover:text-[#F87171] hover:border-[#7F2F36] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title={t.notes.deleteConfirmTitle}
        message={t.notes.deleteConfirmMessage}
        confirmLabel={t.common.delete}
        destructive
        busy={isMutating}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
