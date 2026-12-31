import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';
import { Language } from '../i18n/types';
import { getCategoryMeta, getMaterialHexColor } from '../data/catalog';
import { GOOGLE_APPS_SCRIPT_CODE } from '../services/googleAppsScriptCode';
import { sanitizeExternalHref } from '../services/googleSheetsService';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { t, language, setLanguage } = useLanguage();
  const {
    settings,
    stockItems,
    sheetsConnected,
    isSyncing,
    isMutating,
    syncError,
    lastSyncTime,
    saveConnectionSettings,
    initializeSheets,
    refreshFromSheets,
    saveMinThresholds,
    showToast,
  } = useStock();

  const [appsScriptUrl, setAppsScriptUrl] = useState(settings.appsScriptUrl || '');
  const [spreadsheetId, setSpreadsheetId] = useState(settings.spreadsheetId || '');
  const [thresholds, setThresholds] = useState<Record<string, string>>({});
  const [copiedScript, setCopiedScript] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAppsScriptUrl(settings.appsScriptUrl || '');
    setSpreadsheetId(settings.spreadsheetId || '');
    const mapped: Record<string, string> = {};
    for (const item of stockItems) {
      mapped[item.id] = String(settings.minThresholds[item.id] ?? 2);
    }
    setThresholds(mapped);
    setCopiedScript(false);
    setUrlError(null);
  }, [isOpen, settings.appsScriptUrl, settings.spreadsheetId, settings.minThresholds, stockItems]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSyncing && !isMutating) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSyncing, isMutating, onClose]);

  if (!isOpen) return null;

  const busy = isSyncing || isMutating;

  const safeSpreadsheetUrl = sanitizeExternalHref(settings.spreadsheetUrl);

  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    const ok = await saveConnectionSettings(appsScriptUrl, spreadsheetId);
    if (!ok) {
      setUrlError(
        'Enter a valid HTTPS Google Apps Script Web App URL (https://script.google.com/...).'
      );
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      showToast('success', t.settings.scriptCopied);
      window.setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      showToast('error', 'Could not copy automatically. Please copy from google-apps-script.js.');
    }
  };

  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric: Record<string, number> = {};
    for (const item of stockItems) {
      const parsed = Math.round(Number(thresholds[item.id] ?? 0));
      numeric[item.id] = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    }
    await saveMinThresholds(numeric);
  };

  const formattedSync = lastSyncTime
    ? new Date(lastSyncTime).toLocaleString([], {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : t.dashboard.notSyncedYet;

  const languageOptions: { code: Language; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'fr', label: 'FR' },
    { code: 'ar', label: 'AR' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#151518] border border-[#29292D] shadow-2xl overflow-hidden">
        {/* Sticky Modal Header */}
        <div className="flex items-center justify-between border-b border-[#29292D] px-6 py-4 shrink-0 bg-[#151518]">
          <h2
            id="settings-modal-title"
            className="text-lg font-semibold tracking-tight text-white"
          >
            {t.settings.title}
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#B9B9BD] transition-colors hover:bg-[#1F1F24] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-8 pb-safe">
          {/* Section 1: Google Sheets Connection */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {t.settings.sheetsSection}
                </h3>
                <p className="mt-0.5 text-sm text-[#B9B9BD]">
                  {t.settings.sheetsDescription}
                </p>
              </div>
              <span
                className={`text-xs font-semibold ${
                  sheetsConnected ? 'text-[#4ADE80]' : 'text-[#B9B9BD]'
                }`}
              >
                {sheetsConnected ? t.settings.connected : t.settings.notConnected}
              </span>
            </div>

            {(urlError || syncError) && (
              <div
                role="alert"
                className="rounded-xl border border-[#5C2429] bg-[#241315] px-4 py-3 text-sm text-[#FCA5A5]"
              >
                {urlError || syncError}
              </div>
            )}

            <form onSubmit={handleSaveConnection} className="space-y-3.5">
              <div>
                <label
                  htmlFor="apps-script-url"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]"
                >
                  {t.settings.appsScriptUrl}
                </label>
                <input
                  id="apps-script-url"
                  type="url"
                  value={appsScriptUrl}
                  onChange={(e) => {
                    setAppsScriptUrl(e.target.value);
                    if (urlError) setUrlError(null);
                  }}
                  placeholder={t.settings.appsScriptPlaceholder}
                  className="h-11 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] px-3.5 text-sm text-white placeholder:text-[#7D7D84] focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="spreadsheet-id"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]"
                >
                  {t.settings.spreadsheetId}{' '}
                  <span className="font-normal normal-case text-[#8A8A90]">
                    ({t.settings.spreadsheetIdOptional})
                  </span>
                </label>
                <input
                  id="spreadsheet-id"
                  type="text"
                  value={spreadsheetId}
                  onChange={(e) => setSpreadsheetId(e.target.value)}
                  placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                  className="h-11 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] px-3.5 text-sm font-mono text-white placeholder:text-[#7D7D84] focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#C9A227] px-5 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#D8B45A] disabled:opacity-50 cursor-pointer"
                >
                  {t.settings.saveConnection}
                </button>

                <button
                  type="button"
                  disabled={busy || !sheetsConnected}
                  onClick={() => initializeSheets()}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#29292D] bg-[#0F0F12] px-4 text-sm font-medium text-white transition-colors hover:border-[#C9A227]/50 disabled:opacity-40 cursor-pointer"
                >
                  {isSyncing ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#D8B45A]" />
                  ) : (
                    <Database className="h-4 w-4 text-[#D8B45A]" />
                  )}
                  <span>{t.settings.initializeSheets}</span>
                </button>

                <button
                  type="button"
                  disabled={busy || !sheetsConnected}
                  onClick={() => refreshFromSheets(false)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#29292D] bg-[#0F0F12] px-4 text-sm font-medium text-white transition-colors hover:border-[#C9A227]/50 disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 text-[#D8B45A] ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{t.settings.testAndSync}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#29292D] bg-[#0F0F12] px-4 text-sm font-medium text-white transition-colors hover:border-[#C9A227]/50 cursor-pointer"
                >
                  {copiedScript ? (
                    <Check className="h-4 w-4 text-[#4ADE80]" />
                  ) : (
                    <Copy className="h-4 w-4 text-[#D8B45A]" />
                  )}
                  <span>{copiedScript ? t.settings.scriptCopied : t.settings.copyScript}</span>
                </button>

                {safeSpreadsheetUrl && (
                  <a
                    href={safeSpreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#29292D] bg-[#0F0F12] px-4 text-sm font-medium text-white transition-colors hover:border-[#C9A227]/50"
                  >
                    <ExternalLink className="h-4 w-4 text-[#D8B45A]" />
                    <span>{t.settings.openSpreadsheet}</span>
                  </a>
                )}
              </div>
            </form>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs text-[#B9B9BD]">
              <span>{t.settings.pollingNote}</span>
              <span className="tabular-nums text-[#E8D69C]">
                {t.dashboard.lastSynced}: {formattedSync}
              </span>
            </div>

            <div className="rounded-xl bg-[#0F0F12] border border-[#29292D] p-4 space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#E8D69C]">
                {t.settings.deployStepsTitle}
              </div>
              <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed text-[#B9B9BD]">
                <li>{t.settings.deployStep1}</li>
                <li>{t.settings.deployStep2}</li>
                <li>{t.settings.deployStep3}</li>
                <li>{t.settings.deployStep4}</li>
              </ol>
            </div>
          </section>

          <hr className="border-[#29292D]" />

          {/* Section 2: Low-Stock Minimums */}
          <section className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white">
                {t.settings.thresholdsSection}
              </h3>
              <p className="mt-0.5 text-sm text-[#B9B9BD]">
                {t.settings.thresholdsDescription}
              </p>
            </div>

            <form onSubmit={handleSaveThresholds} className="space-y-3">
              <div className="divide-y divide-[#232328] rounded-xl border border-[#29292D] bg-[#0F0F12]">
                {stockItems.map((item) => {
                  const cat = getCategoryMeta(item.machineCategory);
                  const hex =
                    item.color === 'Pink'
                      ? '#E91E63'
                      : item.color === 'Purple'
                      ? '#9D6BFF'
                      : getMaterialHexColor(item.machineCategory, item.materialType);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                          style={{ backgroundColor: hex }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 truncate text-sm text-white">
                          <span className="font-semibold">{cat.shortLabel}</span>
                          <span className="mx-1.5 text-[#6F6F76]">·</span>
                          <span>
                            {item.materialType === 'Support'
                              ? t.common.support
                              : t.common.part}{' '}
                            ({t.common.colors[item.color]})
                          </span>
                          <span className="mx-1.5 text-[#6F6F76]">·</span>
                          <span className="tabular-nums text-[#B9B9BD]">
                            {item.bottleSize}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <label htmlFor={`min-${item.id}`} className="sr-only">
                          {t.settings.minBottles}
                        </label>
                        <input
                          id={`min-${item.id}`}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={1}
                          value={thresholds[item.id] ?? '0'}
                          onChange={(e) =>
                            setThresholds((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="h-10 w-20 rounded-xl border border-[#29292D] bg-[#151518] px-2.5 text-center text-sm font-semibold font-mono tabular-nums text-white focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-5 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#D8B45A] disabled:opacity-50 cursor-pointer"
                >
                  {isMutating && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{t.settings.saveThresholds}</span>
                </button>
              </div>
            </form>
          </section>

          <hr className="border-[#29292D]" />

          {/* Section 3: Language Selector */}
          <section className="space-y-3">
            <h3 className="text-base font-semibold text-white">
              {t.settings.languageSection}
            </h3>
            <div className="inline-flex rounded-xl border border-[#29292D] bg-[#0F0F12] p-1">
              {languageOptions.map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code)}
                    className={`min-h-[40px] min-w-[68px] rounded-lg px-4 text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#C9A227] text-[#0B0B0D]'
                        : 'text-[#B9B9BD] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#29292D]" />

          {/* Section 4: Install App (PWA) */}
          <section className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                {t.settings.installSection}
              </h3>
              <p className="mt-0.5 text-sm text-[#B9B9BD]">
                {t.settings.installDescription}
              </p>
            </div>
            <PWAInstallButton variant="settings" />
          </section>
        </div>
      </div>
    </div>
  );
};
