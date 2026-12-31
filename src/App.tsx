import React, { useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { LanguageProvider, useLanguage } from './i18n';
import { StockProvider, useStock } from './context/StockContext';
import { NavTab, PartnerNote, StockItem } from './types';
import { Navigation } from './components/Navigation';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DashboardView } from './components/DashboardView';
import { MachineAnalyticsView } from './components/MachineAnalyticsView';
import { StockView } from './components/StockView';
import { NotesView } from './components/NotesView';
import { AddStockModal } from './components/AddStockModal';
import { ConsumeStockModal } from './components/ConsumeStockModal';
import { NoteModal } from './components/NoteModal';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer } from './components/ToastContainer';

const AppShell: React.FC = () => {
  const { t, dir, isRTL } = useLanguage();
  const { sheetsConnected, syncError, isSyncing, refreshFromSheets, clearSyncError } = useStock();
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [addModalState, setAddModalState] = useState<{ open: boolean; item?: StockItem }>({
    open: false,
  });
  const [consumeItem, setConsumeItem] = useState<StockItem | null>(null);
  const [noteModalState, setNoteModalState] = useState<{ open: boolean; note?: PartnerNote }>({
    open: false,
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#0B0B0D] text-white antialiased selection:bg-[#C9A227]/35 selection:text-white"
    >
      <Navigation
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <div
        className={`flex min-h-screen flex-col min-w-0 ${
          isRTL ? 'lg:pr-64 lg:pl-0' : 'lg:pl-64 lg:pr-0'
        }`}
      >
        <OfflineIndicator />

        {sheetsConnected && syncError && (
          <div
            role="alert"
            className="w-full border-b border-[#5C2429] bg-[#241315] px-4 py-2.5 text-xs text-[#FCA5A5]"
          >
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                <span className="truncate font-medium">{syncError}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => refreshFromSheets(false)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#7F2F36] bg-[#151518] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#31181B] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-[#F87171] ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{t.common.retry}</span>
                </button>
                <button
                  type="button"
                  onClick={clearSyncError}
                  aria-label={t.common.close}
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-[#FCA5A5] transition-colors hover:bg-[#31181B] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <Header
          currentTab={currentTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8 pb-24 lg:pb-10">
          {currentTab === 'dashboard' && (
            <DashboardView
              onNavigate={setCurrentTab}
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
          )}

          {currentTab === 'analytics' && (
            <MachineAnalyticsView onNavigate={setCurrentTab} />
          )}

          {currentTab === 'stock' && (
            <StockView
              onOpenAddModal={(item) => setAddModalState({ open: true, item })}
              onOpenConsumeModal={(item) => setConsumeItem(item)}
            />
          )}

          {currentTab === 'notes' && (
            <NotesView
              onOpenAddNote={() => setNoteModalState({ open: true })}
              onOpenEditNote={(note) => setNoteModalState({ open: true, note })}
            />
          )}
        </main>
      </div>

      <AddStockModal
        isOpen={addModalState.open}
        initialItem={addModalState.item}
        onClose={() => setAddModalState({ open: false })}
      />

      <ConsumeStockModal
        item={consumeItem}
        onClose={() => setConsumeItem(null)}
      />

      <NoteModal
        isOpen={noteModalState.open}
        editingNote={noteModalState.note}
        onClose={() => setNoteModalState({ open: false })}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <StockProvider>
        <AppShell />
      </StockProvider>
    </LanguageProvider>
  );
}
