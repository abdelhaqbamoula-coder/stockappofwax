import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { PartnerNote } from '../types';
import { getTodayYmd } from '../data/catalog';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';

interface NoteModalProps {
  isOpen: boolean;
  editingNote?: PartnerNote;
  onClose: () => void;
}

export const NoteModal: React.FC<NoteModalProps> = ({ isOpen, editingNote, onClose }) => {
  const { t } = useLanguage();
  const { saveNote, isMutating } = useStock();

  const [date, setDate] = useState<string>(getTodayYmd());
  const [partnerName, setPartnerName] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingNote) {
      setDate(editingNote.date || getTodayYmd());
      setPartnerName(editingNote.partnerName || '');
      setNote(editingNote.note || '');
    } else {
      setDate(getTodayYmd());
      setPartnerName('');
      setNote('');
    }
    setValidationError(null);
  }, [isOpen, editingNote]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isMutating) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isMutating, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date.trim() || !partnerName.trim() || !note.trim()) {
      setValidationError(t.notes.requiredFields);
      return;
    }
    setValidationError(null);

    const ok = await saveNote({
      id: editingNote?.id,
      date: date.trim(),
      partnerName: partnerName.trim(),
      note: note.trim(),
    });
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isMutating) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#151518] border border-[#29292D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#29292D] px-6 py-4">
          <h2
            id="note-modal-title"
            className="text-lg font-semibold tracking-tight text-white"
          >
            {editingNote ? t.notes.editNote : t.notes.addNote}
          </h2>
          <button
            type="button"
            disabled={isMutating}
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#B9B9BD] transition-colors hover:bg-[#1F1F24] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 pb-safe">
          {/* Strictly 3 fields: Date, Partner Name, Note */}
          <div>
            <label
              htmlFor="note-date"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]"
            >
              {t.notes.date}
            </label>
            <input
              id="note-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] px-3.5 text-sm text-white tabular-nums focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
            />
          </div>

          <div>
            <label
              htmlFor="note-partner"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]"
            >
              {t.notes.partnerName}
            </label>
            <input
              id="note-partner"
              type="text"
              required
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder={t.notes.partnerPlaceholder}
              className="h-11 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] px-3.5 text-sm text-white placeholder:text-[#7D7D84] focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
            />
          </div>

          <div>
            <label
              htmlFor="note-content"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]"
            >
              {t.notes.noteContent}
            </label>
            <textarea
              id="note-content"
              required
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.notes.notePlaceholder}
              className="w-full resize-none rounded-xl border border-[#29292D] bg-[#0F0F12] px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-[#7D7D84] focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
            />
          </div>

          {validationError && (
            <p className="text-xs font-medium text-[#F87171]">{validationError}</p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={onClose}
              className="min-h-[44px] w-full sm:w-auto rounded-xl border border-[#29292D] bg-[#0F0F12] px-5 text-sm font-medium text-[#B9B9BD] transition-colors hover:text-white hover:border-[#404048] disabled:opacity-50 cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isMutating}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-6 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#D8B45A] disabled:opacity-50 cursor-pointer"
            >
              {isMutating && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t.common.save}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
