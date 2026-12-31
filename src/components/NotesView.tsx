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
            className="w-4 h-4 text-[#777770] absolute top-1/2 -translate-y-1/2 left-3.5 rtl:left-auto rtl:right-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            id="notes-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.notes.searchPlaceholder}
            className="w-full min-h-[44px] bg-white border border-[#EAE8E1] rounded-xl pl-10 pr-4 rtl:pl-4 rtl:pr-10 text-sm text-[#202124] placeholder:text-[#999999] focus:outline-none focus:ring-2 focus:ring-[#E6D28A] focus:border-[#C9A227]"
          />
        </div>

        <button
          type="button"
          id="notes-add-btn"
          onClick={onOpenAddNote}
          className="min-h-[44px] px-5 rounded-xl bg-[#C9A227] hover:bg-[#9F7A16] text-[#202124] hover:text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202124]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t.notes.addNote}</span>
        </button>
      </div>

      {/* Notes List */}
      {filteredNotes.length === 0 ? (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl px-6 py-12 text-center space-y-3">
          <StickyNote className="w-8 h-8 text-[#9F7A16] mx-auto opacity-80" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#202124]">
              {searchQuery.trim() ? t.notes.noMatches : t.notes.emptyTitle}
            </h2>
            {!searchQuery.trim() && (
              <p className="text-sm text-[#777777] max-w-sm mx-auto">
                {t.notes.emptySubtitle}
              </p>
            )}
          </div>
          {!searchQuery.trim() && (
            <button
              type="button"
              onClick={onOpenAddNote}
              className="mt-2 min-h-[44px] px-5 rounded-xl bg-[#202124] hover:bg-[#33353A] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.notes.addNote}
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl divide-y divide-[#F0EEE8]">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              id={`note-item-${note.id}`}
              className="p-4 sm:p-5 flex items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <h2 className="text-sm font-bold text-[#202124]">{note.partnerName}</h2>
                  <span className="text-xs font-mono tabular-nums text-[#777777]">
                    {formatShortDate(note.date)}
                  </span>
                </div>
                <p className="text-sm text-[#333330] whitespace-pre-wrap leading-relaxed break-words">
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
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#EAE8E1] bg-[#FFFFFF] hover:bg-[#F7F7F5] text-[#555550] hover:text-[#202124] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  id={`delete-note-${note.id}`}
                  disabled={isMutating}
                  onClick={() => setPendingDelete(note)}
                  aria-label={`${t.common.delete}: ${note.partnerName}`}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#EAE8E1] bg-[#FFFFFF] hover:bg-[#FEF2F2] text-[#555550] hover:text-[#991B1B] hover:border-[#FECACA] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B]"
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
