import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';
import {
  AppSettings,
  BottleSizeValue,
  ConsumptionRecord,
  MachineCategory,
  MaterialType,
  MonthlyConsumptionStat,
  PartnerNote,
  PhysicalMachineId,
  StockAdditionRecord,
  StockItem,
  ToastMessage,
} from '../types';
import {
  UNASSIGNED_MACHINE_LABEL,
  buildStockItemId,
  createDefaultMinThresholds,
  createEmptyStockItems,
  generateUniqueId,
  getMaterialColor,
  getPhysicalMachineById,
  getTodayYmd,
  isValidStockCombination,
  normalizeBottleSize,
  normalizeMachineCategory,
  normalizeMaterialType,
  normalizePhysicalMachine,
  sanitizePositiveInteger,
} from '../data/catalog';
import {
  GoogleSheetsService,
  SyncConfig,
  isSafeHttpUrl,
  sanitizeExternalHref,
} from '../services/googleSheetsService';
import { useLanguage } from '../i18n';

const STORAGE_KEY_V2 = 'WAX_STOCK_APP_V2';
const LEGACY_STORAGE_KEY = 'JEWELRY_WAX_PREFERENCES_V1';
const POLL_INTERVAL_MS = 60000;

interface StoredStateV2 {
  settings: AppSettings;
  stockItems: StockItem[];
  consumptions: ConsumptionRecord[];
  additions: StockAdditionRecord[];
  notes: PartnerNote[];
  lastSyncTime?: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  companyName: 'ASAWER STOCK OF WAX',
  appsScriptUrl: '',
  spreadsheetId: '',
  spreadsheetName: '',
  spreadsheetUrl: '',
  minThresholds: createDefaultMinThresholds(),
  autoPollEnabled: true,
};

function mergeStockItems(incoming: StockItem[]): StockItem[] {
  const base = createEmptyStockItems();
  const byId = new Map<string, StockItem>();
  base.forEach((item) => byId.set(item.id, item));

  for (const raw of incoming) {
    if (!isValidStockCombination(raw.machineCategory, raw.materialType, raw.bottleSize)) {
      continue;
    }
    const id = buildStockItemId(raw.machineCategory, raw.materialType, raw.bottleSize);
    const target = byId.get(id);
    if (target) {
      target.quantity = Math.max(0, Math.round(Number(raw.quantity) || 0));
      target.updatedAt = raw.updatedAt || '';
    }
  }
  return Array.from(byId.values());
}

/**
 * Safely reads V2 state, or migrates connection details & real data from legacy V1 storage once.
 * Never injects fake sample stock quantities.
 */
function loadInitialState(): StoredStateV2 {
  try {
    const savedV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (savedV2) {
      const parsed = JSON.parse(savedV2) as Partial<StoredStateV2>;
      return {
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
          minThresholds: {
            ...createDefaultMinThresholds(),
            ...(parsed.settings?.minThresholds || {}),
          },
        },
        stockItems: mergeStockItems(parsed.stockItems || []),
        consumptions: Array.isArray(parsed.consumptions) ? parsed.consumptions : [],
        additions: Array.isArray(parsed.additions) ? parsed.additions : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        lastSyncTime: parsed.lastSyncTime,
      };
    }

    // One-time non-destructive migration from legacy storage key
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<string, any>;
      const legacySettings = legacy.settings || {};
      const migratedSettings: AppSettings = {
        ...DEFAULT_SETTINGS,
        appsScriptUrl: String(legacySettings.appsScriptUrl || '').trim(),
        spreadsheetId: String(legacySettings.spreadsheetId || '').trim(),
        spreadsheetName: String(legacySettings.spreadsheetName || '').trim(),
        spreadsheetUrl: String(legacySettings.spreadsheetUrl || '').trim(),
        lastSyncTime: legacySettings.lastSyncTime || undefined,
      };

      const cached = legacy.cachedData || {};
      const migratedStock = createEmptyStockItems();
      const stockMap = new Map<string, StockItem>();
      migratedStock.forEach((s) => stockMap.set(s.id, s));

      // Only migrate discrete bottles that were truly In Stock from legacy cache
      if (Array.isArray(cached.bottles)) {
        for (const b of cached.bottles) {
          if (b?.status !== 'In Stock') continue;
          const cat = normalizeMachineCategory(b.machineGroup || '');
          const mat = normalizeMaterialType(b.function || '');
          if (!cat || !mat) continue;
          const size = normalizeBottleSize(b.bottleSize || '', cat);
          if (!size) continue;
          const id = buildStockItemId(cat, mat, size);
          const item = stockMap.get(id);
          if (item) {
            item.quantity += 1;
            item.updatedAt = b.lastUpdated || '';
          }
        }
      }

      const migratedConsumptions: ConsumptionRecord[] = [];
      if (Array.isArray(cached.consumptions)) {
        for (const c of cached.consumptions) {
          const cat = normalizeMachineCategory(c.machineGroup || '');
          const mat = normalizeMaterialType(c.function || '');
          if (!cat || !mat) continue;
          const size = normalizeBottleSize(c.bottleSize || '', cat);
          if (!size) continue;
          const rawQty = Number(c.quantityConsumed || 0);
          if (rawQty <= 0) continue;
          const pm = normalizePhysicalMachine(c.machineId, c.machineName || c.machine, cat);
          migratedConsumptions.push({
            id: String(c.id || generateUniqueId('CON')),
            date: String(c.date || getTodayYmd()).slice(0, 10),
            machineId: pm?.id,
            machineName: pm ? pm.name : UNASSIGNED_MACHINE_LABEL,
            machineCategory: cat,
            materialType: mat,
            color: getMaterialColor(cat, mat),
            bottleSize: size,
            quantityConsumed: Math.max(1, Math.round(rawQty)),
            createdAt: String(c.createdAt || new Date().toISOString()),
          });
        }
      }

      const migratedNotes: PartnerNote[] = [];
      if (Array.isArray(cached.loans)) {
        for (const l of cached.loans) {
          if (!l?.person) continue;
          const noteText = [
            `${l.quantity || 1} bottle(s) ${l.color || ''} ${l.function || ''} ${l.bottleSize || ''}`.trim(),
            l.reason || '',
            l.notes || '',
          ]
            .filter(Boolean)
            .join(' — ');
          migratedNotes.push({
            id: String(l.id || generateUniqueId('NOTE')),
            date: String(l.dateOut || getTodayYmd()).slice(0, 10),
            partnerName: String(l.person),
            note: noteText,
            createdAt: String(l.createdAt || new Date().toISOString()),
            updatedAt: String(l.createdAt || new Date().toISOString()),
          });
        }
      }

      return {
        settings: migratedSettings,
        stockItems: Array.from(stockMap.values()),
        consumptions: migratedConsumptions,
        additions: [],
        notes: migratedNotes,
        lastSyncTime: migratedSettings.lastSyncTime,
      };
    }
  } catch (err) {
    console.warn('Failed reading local stock storage:', err);
  }

  return {
    settings: DEFAULT_SETTINGS,
    stockItems: createEmptyStockItems(),
    consumptions: [],
    additions: [],
    notes: [],
  };
}

function getMonthLabel(monthKey: string, language: 'en' | 'fr' | 'ar', short: boolean): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  const locale = language === 'ar' ? 'ar-MA' : language === 'fr' ? 'fr-FR' : 'en-US';
  return date.toLocaleDateString(
    locale,
    short ? { month: 'short' } : { month: 'short', year: 'numeric' }
  );
}

interface StockContextType {
  stockItems: StockItem[];
  consumptions: ConsumptionRecord[];
  additions: StockAdditionRecord[];
  notes: PartnerNote[];
  settings: AppSettings;
  sheetsConnected: boolean;
  isSyncing: boolean;
  isMutating: boolean;
  syncError: string | null;
  lastSyncTime: string | null;
  toasts: ToastMessage[];

  // Computed metrics
  totalBottlesAvailable: number;
  currentMonthKey: string;
  currentMonthConsumed: number;
  lowStockItems: StockItem[];
  monthlyConsumptionStats: MonthlyConsumptionStat[];
  getMinThreshold: (itemId: string) => number;
  isLowStock: (item: StockItem) => boolean;

  // Actions
  dismissToast: (id: string) => void;
  showToast: (type: ToastMessage['type'], message: string) => void;
  clearSyncError: () => void;
  refreshFromSheets: (silent?: boolean) => Promise<boolean>;
  initializeSheets: () => Promise<boolean>;
  saveConnectionSettings: (appsScriptUrl: string, spreadsheetId?: string) => Promise<boolean>;
  saveMinThresholds: (thresholds: Record<string, number>) => Promise<void>;

  addStock: (params: {
    machineCategory: MachineCategory;
    materialType: MaterialType;
    bottleSize: BottleSizeValue;
    quantity: number;
    date?: string;
  }) => Promise<boolean>;

  consumeStock: (params: {
    machineId: PhysicalMachineId;
    machineCategory: MachineCategory;
    materialType: MaterialType;
    bottleSize: BottleSizeValue;
    quantityConsumed: number;
    date?: string;
  }) => Promise<boolean>;

  saveNote: (params: {
    id?: string;
    date: string;
    partnerName: string;
    note: string;
  }) => Promise<boolean>;

  deleteNote: (id: string) => Promise<boolean>;
}

const StockContext = createContext<StockContextType | undefined>(undefined);

export const StockProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { t, language } = useLanguage();
  const initialRef = useRef<StoredStateV2 | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadInitialState();
  }

  const [settings, setSettings] = useState<AppSettings>(initialRef.current.settings);
  const [stockItems, setStockItems] = useState<StockItem[]>(initialRef.current.stockItems);
  const [consumptions, setConsumptions] = useState<ConsumptionRecord[]>(initialRef.current.consumptions);
  const [additions, setAdditions] = useState<StockAdditionRecord[]>(initialRef.current.additions);
  const [notes, setNotes] = useState<PartnerNote[]>(initialRef.current.notes);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(initialRef.current.lastSyncTime || null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const inFlightRequests = useRef<Set<string>>(new Set());

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = generateUniqueId('TOAST');
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearSyncError = useCallback(() => {
    setSyncError(null);
  }, []);

  // Persist to localStorage whenever state updates
  useEffect(() => {
    try {
      const payload: StoredStateV2 = {
        settings,
        stockItems,
        consumptions,
        additions,
        notes,
        lastSyncTime: lastSyncTime || undefined,
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(payload));
    } catch (err) {
      console.error('Failed saving local state:', err);
    }
  }, [settings, stockItems, consumptions, additions, notes, lastSyncTime]);

  const syncConfig = useMemo<SyncConfig>(
    () => ({
      appsScriptUrl: settings.appsScriptUrl,
      spreadsheetId: settings.spreadsheetId,
    }),
    [settings.appsScriptUrl, settings.spreadsheetId]
  );

  const sheetsConnected = GoogleSheetsService.isConfigured(syncConfig);

  const parseThresholdsFromSheet = useCallback((sheetSettings: Record<string, string>) => {
    const nextThresholds: Record<string, number> = { ...createDefaultMinThresholds() };
    Object.entries(sheetSettings).forEach(([key, val]) => {
      if (key.startsWith('MIN_')) {
        const itemId = key.replace(/^MIN_/, '');
        const n = Math.round(Number(val));
        if (Number.isFinite(n) && n >= 0) {
          nextThresholds[itemId] = n;
        }
      }
    });
    return nextThresholds;
  }, []);

  const refreshFromSheets = useCallback(
    async (silent: boolean = false): Promise<boolean> => {
      if (!GoogleSheetsService.isConfigured(syncConfig)) {
        return false;
      }
      if (!silent) {
        setIsSyncing(true);
      }
      setSyncError(null);

      try {
        const payload = await GoogleSheetsService.fetchAllData(syncConfig);
        setStockItems(mergeStockItems(payload.stock));
        setConsumptions(payload.consumptions);
        setNotes(payload.notes);

        const nowIso = new Date().toISOString();
        setLastSyncTime(nowIso);
        setSettings((prev) => ({
          ...prev,
          spreadsheetId: payload.spreadsheetId || prev.spreadsheetId,
          spreadsheetName: payload.spreadsheetName || prev.spreadsheetName,
          spreadsheetUrl: payload.spreadsheetUrl || prev.spreadsheetUrl,
          lastSyncTime: nowIso,
          minThresholds: Object.keys(payload.settings || {}).some((k) => k.startsWith('MIN_'))
            ? parseThresholdsFromSheet(payload.settings)
            : prev.minThresholds,
        }));
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load data from Google Sheets.';
        setSyncError(msg);
        if (!silent) {
          showToast('error', msg);
        }
        return false;
      } finally {
        if (!silent) {
          setIsSyncing(false);
        }
      }
    },
    [syncConfig, parseThresholdsFromSheet, showToast]
  );

  // Initial load from Google Sheets if configured
  useEffect(() => {
    if (sheetsConnected) {
      refreshFromSheets(false);
    }
    // Run only when connection config changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.appsScriptUrl, settings.spreadsheetId]);

  // Periodic polling (every 60s when connected & tab visible)
  useEffect(() => {
    if (!sheetsConnected || !settings.autoPollEnabled) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isMutating && !isSyncing) {
        refreshFromSheets(true);
      }
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [sheetsConnected, settings.autoPollEnabled, isMutating, isSyncing, refreshFromSheets]);

  // Auto-refresh quietly when network reconnects
  useEffect(() => {
    if (!sheetsConnected) return;
    const handleOnline = () => {
      setSyncError(null);
      refreshFromSheets(true);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [sheetsConnected, refreshFromSheets]);

  const initializeSheets = useCallback(async (): Promise<boolean> => {
    if (!GoogleSheetsService.isConfigured(syncConfig)) {
      const msg = 'Enter a valid Google Apps Script Web App URL first.';
      setSyncError(msg);
      showToast('error', msg);
      return false;
    }

    setIsSyncing(true);
    setSyncError(null);
    try {
      const res = await GoogleSheetsService.initializeSheets(syncConfig);
      if (res.spreadsheetId || res.spreadsheetName || res.spreadsheetUrl) {
        setSettings((prev) => ({
          ...prev,
          spreadsheetId: res.spreadsheetId || prev.spreadsheetId,
          spreadsheetName: res.spreadsheetName || prev.spreadsheetName,
          spreadsheetUrl: sanitizeExternalHref(res.spreadsheetUrl) || prev.spreadsheetUrl,
        }));
      }
      await refreshFromSheets(true);
      showToast('success', t.settings.initializedMessage);
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize Google Sheets.';
      setSyncError(msg);
      showToast('error', msg);
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [syncConfig, refreshFromSheets, showToast, t.settings.initializedMessage]);

  const saveConnectionSettings = useCallback(
    async (appsScriptUrl: string, spreadsheetId?: string): Promise<boolean> => {
      const cleanUrl = appsScriptUrl.trim();
      const cleanId = (spreadsheetId || '').trim();
      if (cleanUrl && !isSafeHttpUrl(cleanUrl)) {
        const msg = 'Enter a valid https:// Google Apps Script Web App URL.';
        setSyncError(msg);
        showToast('error', msg);
        return false;
      }
      setSyncError(null);
      setSettings((prev) => ({
        ...prev,
        appsScriptUrl: cleanUrl,
        spreadsheetId: cleanId,
      }));
      showToast('success', t.settings.savedMessage);
      return true;
    },
    [showToast, t.settings.savedMessage]
  );

  const saveMinThresholds = useCallback(
    async (thresholds: Record<string, number>) => {
      const sanitized: Record<string, number> = {};
      for (const item of createEmptyStockItems()) {
        const val = Math.round(Number(thresholds[item.id] ?? 0));
        sanitized[item.id] = Number.isFinite(val) && val >= 0 ? val : 0;
      }

      if (GoogleSheetsService.isConfigured(syncConfig)) {
        setIsMutating(true);
        try {
          const payload: Record<string, string> = {};
          Object.entries(sanitized).forEach(([id, val]) => {
            payload[`MIN_${id}`] = String(val);
          });
          await GoogleSheetsService.saveSettings(syncConfig, payload);
          setSettings((prev) => ({ ...prev, minThresholds: sanitized }));
          showToast('success', t.settings.savedMessage);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to save minimums to Google Sheets.';
          setSyncError(msg);
          showToast('error', msg);
        } finally {
          setIsMutating(false);
        }
      } else {
        setSettings((prev) => ({ ...prev, minThresholds: sanitized }));
        showToast('success', t.settings.savedMessage);
      }
    },
    [syncConfig, showToast, t.settings.savedMessage]
  );

  const addStock = useCallback(
    async (params: {
      machineCategory: MachineCategory;
      materialType: MaterialType;
      bottleSize: BottleSizeValue;
      quantity: number;
      date?: string;
    }): Promise<boolean> => {
      if (!isValidStockCombination(params.machineCategory, params.materialType, params.bottleSize)) {
        showToast('error', 'Invalid machine category, material, or bottle size (Project supports 1.5 kg only).');
        return false;
      }
      const qty = sanitizePositiveInteger(params.quantity);
      if (!qty) {
        showToast('error', t.stock.invalidQuantity);
        return false;
      }

      const itemId = buildStockItemId(params.machineCategory, params.materialType, params.bottleSize);
      const lockKey = `ADD_${itemId}`;
      if (inFlightRequests.current.has(lockKey)) {
        return false;
      }
      inFlightRequests.current.add(lockKey);

      const requestId = generateUniqueId('REQ-ADD');
      const recordId = generateUniqueId('ADD');
      const date = params.date || getTodayYmd();
      const nowIso = new Date().toISOString();
      const color = getMaterialColor(params.machineCategory, params.materialType);

      try {
        setIsMutating(true);
        setSyncError(null);

        if (GoogleSheetsService.isConfigured(syncConfig)) {
          const result = await GoogleSheetsService.addStock(syncConfig, {
            id: recordId,
            requestId,
            date,
            machineCategory: params.machineCategory,
            materialType: params.materialType,
            bottleSize: params.bottleSize,
            quantity: qty,
          });
          setStockItems(mergeStockItems(result.stock));
          if (!result.duplicate) {
            setAdditions((prev) => [
              {
                id: recordId,
                date,
                machineCategory: params.machineCategory,
                materialType: params.materialType,
                color,
                bottleSize: params.bottleSize,
                quantityAdded: qty,
                createdAt: result.updatedAt || nowIso,
              },
              ...prev,
            ]);
          }
          setLastSyncTime(result.updatedAt || nowIso);
          showToast('success', t.stock.stockAddedSuccess);
        } else {
          setStockItems((prev) =>
            prev.map((item) =>
              item.id === itemId
                ? { ...item, quantity: item.quantity + qty, updatedAt: nowIso }
                : item
            )
          );
          setAdditions((prev) => [
            {
              id: recordId,
              date,
              machineCategory: params.machineCategory,
              materialType: params.materialType,
              color,
              bottleSize: params.bottleSize,
              quantityAdded: qty,
              createdAt: nowIso,
            },
            ...prev,
          ]);
          showToast('success', t.stock.stockAddedLocal);
        }
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to add stock.';
        setSyncError(msg);
        showToast('error', msg);
        return false;
      } finally {
        setIsMutating(false);
        inFlightRequests.current.delete(lockKey);
      }
    },
    [syncConfig, showToast, t.stock.invalidQuantity, t.stock.stockAddedSuccess, t.stock.stockAddedLocal]
  );

  const consumeStock = useCallback(
    async (params: {
      machineId: PhysicalMachineId;
      machineCategory: MachineCategory;
      materialType: MaterialType;
      bottleSize: BottleSizeValue;
      quantityConsumed: number;
      date?: string;
    }): Promise<boolean> => {
      if (!isValidStockCombination(params.machineCategory, params.materialType, params.bottleSize)) {
        showToast('error', 'Invalid machine category, material, or bottle size.');
        return false;
      }
      const pm = getPhysicalMachineById(params.machineId);
      if (!pm || pm.category !== params.machineCategory) {
        showToast('error', t.stock.machineRequired);
        return false;
      }
      const qty = sanitizePositiveInteger(params.quantityConsumed);
      if (!qty) {
        showToast('error', t.stock.invalidQuantity);
        return false;
      }

      const itemId = buildStockItemId(params.machineCategory, params.materialType, params.bottleSize);
      const current = stockItems.find((i) => i.id === itemId);
      if (!current || qty > current.quantity) {
        showToast('error', t.stock.insufficientStock);
        return false;
      }

      const lockKey = `CON_${itemId}`;
      if (inFlightRequests.current.has(lockKey)) {
        return false;
      }
      inFlightRequests.current.add(lockKey);

      const requestId = generateUniqueId('REQ-CON');
      const recordId = generateUniqueId('CON');
      const date = params.date || getTodayYmd();
      const nowIso = new Date().toISOString();
      const color = getMaterialColor(params.machineCategory, params.materialType);

      try {
        setIsMutating(true);
        setSyncError(null);

        if (GoogleSheetsService.isConfigured(syncConfig)) {
          const result = await GoogleSheetsService.consumeStock(syncConfig, {
            id: recordId,
            requestId,
            date,
            machineId: pm.id,
            machineName: pm.name,
            machineCategory: params.machineCategory,
            materialType: params.materialType,
            bottleSize: params.bottleSize,
            quantityConsumed: qty,
          });
          setStockItems(mergeStockItems(result.stock));
          if (!result.duplicate) {
            const savedRecord: ConsumptionRecord = result.record || {
              id: recordId,
              date,
              machineId: pm.id,
              machineName: pm.name,
              machineCategory: params.machineCategory,
              materialType: params.materialType,
              color,
              bottleSize: params.bottleSize,
              quantityConsumed: qty,
              createdAt: result.updatedAt || nowIso,
            };
            setConsumptions((prev) => [savedRecord, ...prev]);
          }
          setLastSyncTime(result.updatedAt || nowIso);
          showToast('success', t.stock.stockConsumedSuccess);
        } else {
          setStockItems((prev) =>
            prev.map((item) =>
              item.id === itemId
                ? { ...item, quantity: Math.max(0, item.quantity - qty), updatedAt: nowIso }
                : item
            )
          );
          setConsumptions((prev) => [
            {
              id: recordId,
              date,
              machineId: pm.id,
              machineName: pm.name,
              machineCategory: params.machineCategory,
              materialType: params.materialType,
              color,
              bottleSize: params.bottleSize,
              quantityConsumed: qty,
              createdAt: nowIso,
            },
            ...prev,
          ]);
          showToast('success', t.stock.stockConsumedLocal);
        }
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to record consumption.';
        setSyncError(msg);
        showToast('error', msg);
        return false;
      } finally {
        setIsMutating(false);
        inFlightRequests.current.delete(lockKey);
      }
    },
    [
      stockItems,
      syncConfig,
      showToast,
      t.stock.machineRequired,
      t.stock.invalidQuantity,
      t.stock.insufficientStock,
      t.stock.stockConsumedSuccess,
      t.stock.stockConsumedLocal,
    ]
  );

  const saveNote = useCallback(
    async (params: {
      id?: string;
      date: string;
      partnerName: string;
      note: string;
    }): Promise<boolean> => {
      const date = params.date.trim();
      const partnerName = params.partnerName.trim();
      const noteText = params.note.trim();

      if (!date || !partnerName || !noteText) {
        showToast('error', t.notes.requiredFields);
        return false;
      }

      const lockKey = `NOTE_SAVE_${params.id || 'NEW'}`;
      if (inFlightRequests.current.has(lockKey)) {
        return false;
      }
      inFlightRequests.current.add(lockKey);

      const nowIso = new Date().toISOString();
      const existing = params.id ? notes.find((n) => n.id === params.id) : undefined;
      const noteRecord: PartnerNote = {
        id: existing?.id || generateUniqueId('NOTE'),
        date,
        partnerName,
        note: noteText,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      try {
        setIsMutating(true);
        setSyncError(null);

        if (GoogleSheetsService.isConfigured(syncConfig)) {
          const saved = await GoogleSheetsService.saveNote(syncConfig, noteRecord);
          setNotes((prev) => {
            const exists = prev.some((n) => n.id === saved.id);
            return exists
              ? prev.map((n) => (n.id === saved.id ? saved : n))
              : [saved, ...prev];
          });
          setLastSyncTime(nowIso);
          showToast('success', t.notes.noteSavedSuccess);
        } else {
          setNotes((prev) => {
            const exists = prev.some((n) => n.id === noteRecord.id);
            return exists
              ? prev.map((n) => (n.id === noteRecord.id ? noteRecord : n))
              : [noteRecord, ...prev];
          });
          showToast('success', t.notes.noteSavedLocal);
        }
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to save note.';
        setSyncError(msg);
        showToast('error', msg);
        return false;
      } finally {
        setIsMutating(false);
        inFlightRequests.current.delete(lockKey);
      }
    },
    [notes, syncConfig, showToast, t.notes.requiredFields, t.notes.noteSavedSuccess, t.notes.noteSavedLocal]
  );

  const deleteNote = useCallback(
    async (id: string): Promise<boolean> => {
      const lockKey = `NOTE_DEL_${id}`;
      if (inFlightRequests.current.has(lockKey)) {
        return false;
      }
      inFlightRequests.current.add(lockKey);

      try {
        setIsMutating(true);
        setSyncError(null);

        if (GoogleSheetsService.isConfigured(syncConfig)) {
          await GoogleSheetsService.deleteNote(syncConfig, id);
          setNotes((prev) => prev.filter((n) => n.id !== id));
          setLastSyncTime(new Date().toISOString());
          showToast('success', t.notes.noteDeletedSuccess);
        } else {
          setNotes((prev) => prev.filter((n) => n.id !== id));
          showToast('success', t.notes.noteDeletedLocal);
        }
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to delete note.';
        setSyncError(msg);
        showToast('error', msg);
        return false;
      } finally {
        setIsMutating(false);
        inFlightRequests.current.delete(lockKey);
      }
    },
    [syncConfig, showToast, t.notes.noteDeletedSuccess, t.notes.noteDeletedLocal]
  );

  // Derived metrics
  const getMinThreshold = useCallback(
    (itemId: string) => settings.minThresholds[itemId] ?? 2,
    [settings.minThresholds]
  );

  const isLowStock = useCallback(
    (item: StockItem) => item.quantity <= getMinThreshold(item.id),
    [getMinThreshold]
  );

  const totalBottlesAvailable = useMemo(
    () => stockItems.reduce((sum, item) => sum + item.quantity, 0),
    [stockItems]
  );

  const lowStockItems = useMemo(
    () => stockItems.filter((item) => isLowStock(item)),
    [stockItems, isLowStock]
  );

  const currentMonthKey = getTodayYmd().slice(0, 7);

  const monthlyConsumptionStats = useMemo<MonthlyConsumptionStat[]>(() => {
    const keys = new Set<string>();
    const now = new Date();
    // Always include current month and 5 previous months
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      keys.add(key);
    }

    // Aggregate consumption strictly from recorded deductions
    const buckets = new Map<
      string,
      { total: number; byCategory: Record<MachineCategory, number>; byItem: Record<string, number> }
    >();

    for (const k of keys) {
      buckets.set(k, {
        total: 0,
        byCategory: { 'FLASHFORGE 510': 0, 'FLASHFORGE 410': 0, PROJECT: 0 },
        byItem: {},
      });
    }

    for (const rec of consumptions) {
      const monthKey = (rec.date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;
      if (!buckets.has(monthKey)) {
        buckets.set(monthKey, {
          total: 0,
          byCategory: { 'FLASHFORGE 510': 0, 'FLASHFORGE 410': 0, PROJECT: 0 },
          byItem: {},
        });
      }
      const b = buckets.get(monthKey)!;
      const qty = Math.max(0, Math.round(Number(rec.quantityConsumed) || 0));
      b.total += qty;
      b.byCategory[rec.machineCategory] = (b.byCategory[rec.machineCategory] || 0) + qty;
      const itemKey = buildStockItemId(rec.machineCategory, rec.materialType, rec.bottleSize);
      b.byItem[itemKey] = (b.byItem[itemKey] || 0) + qty;
    }

    return Array.from(buckets.keys())
      .sort()
      .slice(-6) // Clean 6-month view
      .map((monthKey) => {
        const b = buckets.get(monthKey)!;
        return {
          monthKey,
          label: getMonthLabel(monthKey, language, false),
          shortLabel: getMonthLabel(monthKey, language, true),
          totalBottles: b.total,
          byCategory: b.byCategory,
          byItem: b.byItem,
        };
      });
  }, [consumptions, language]);

  const currentMonthConsumed = useMemo(() => {
    const found = monthlyConsumptionStats.find((m) => m.monthKey === currentMonthKey);
    if (found) return found.totalBottles;
    return consumptions
      .filter((c) => c.date.startsWith(currentMonthKey))
      .reduce((sum, c) => sum + c.quantityConsumed, 0);
  }, [monthlyConsumptionStats, currentMonthKey, consumptions]);

  return (
    <StockContext.Provider
      value={{
        stockItems,
        consumptions,
        additions,
        notes,
        settings,
        sheetsConnected,
        isSyncing,
        isMutating,
        syncError,
        lastSyncTime,
        toasts,
        totalBottlesAvailable,
        currentMonthKey,
        currentMonthConsumed,
        lowStockItems,
        monthlyConsumptionStats,
        getMinThreshold,
        isLowStock,
        dismissToast,
        showToast,
        clearSyncError,
        refreshFromSheets,
        initializeSheets,
        saveConnectionSettings,
        saveMinThresholds,
        addStock,
        consumeStock,
        saveNote,
        deleteNote,
      }}
    >
      {children}
    </StockContext.Provider>
  );
};

export const useStock = (): StockContextType => {
  const ctx = useContext(StockContext);
  if (!ctx) {
    throw new Error('useStock must be used within a StockProvider');
  }
  return ctx;
};
