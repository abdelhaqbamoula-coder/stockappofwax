import {
  BottleSizeValue,
  ConsumptionRecord,
  MachineCategory,
  MaterialType,
  PartnerNote,
  PhysicalMachineId,
  StockItem,
} from '../types';
import {
  UNASSIGNED_MACHINE_LABEL,
  buildStockItemId,
  createEmptyStockItems,
  getMaterialColor,
  normalizeBottleSize,
  normalizeMachineCategory,
  normalizeMaterialType,
  normalizePhysicalMachine,
} from '../data/catalog';

export const SHEET_NAMES = ['Stock', 'Consumption', 'Notes', 'Settings', 'Stock_Log'] as const;

export interface SyncConfig {
  appsScriptUrl?: string;
  spreadsheetId?: string;
}

export interface SheetsAnalyticsSummary {
  byMachine: Record<string, number>;
  byMonth: Record<string, number>;
  bySize: Record<string, number>;
  byMaterial: Record<string, number>;
}

export interface SheetsDataPayload {
  stock: StockItem[];
  consumptions: ConsumptionRecord[];
  analytics?: SheetsAnalyticsSummary;
  notes: PartnerNote[];
  settings: Record<string, string>;
  spreadsheetId?: string;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
  timestamp?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  duplicate?: boolean;
  spreadsheetId?: string;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
  createdSheets?: string[];
  timestamp?: string;
}

const DEFAULT_TIMEOUT_MS = 25000;

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'));
  } catch {
    return false;
  }
}

export function sanitizeExternalHref(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

function normalizeStockList(rawStock: unknown): StockItem[] {
  const base = createEmptyStockItems();
  const byId = new Map<string, StockItem>();
  base.forEach((item) => byId.set(item.id, item));

  if (!Array.isArray(rawStock)) return base;

  for (const row of rawStock) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const cat = normalizeMachineCategory(String(r.machineCategory || r.Machine_Category || ''));
    const mat = normalizeMaterialType(String(r.materialType || r.Material_Type || ''));
    if (!cat || !mat) continue;
    const size = normalizeBottleSize(String(r.bottleSize || r.Bottle_Size || ''), cat);
    if (!size) continue;

    const id = buildStockItemId(cat, mat, size);
    const existing = byId.get(id);
    if (!existing) continue;

    const qty = Math.max(0, Math.round(Number(r.quantity ?? r.Quantity ?? 0) || 0));
    existing.quantity = qty;
    existing.color = getMaterialColor(cat, mat);
    existing.updatedAt = String(r.updatedAt || r.Updated_At || '');
  }

  return Array.from(byId.values());
}

function normalizeConsumptions(rawConsumptions: unknown): ConsumptionRecord[] {
  if (!Array.isArray(rawConsumptions)) return [];
  const list: ConsumptionRecord[] = [];
  for (const row of rawConsumptions) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const cat = normalizeMachineCategory(String(r.machineCategory || r.Machine_Category || ''));
    const mat = normalizeMaterialType(String(r.materialType || r.Material_Type || ''));
    if (!cat || !mat) continue;
    const size = normalizeBottleSize(String(r.bottleSize || r.Bottle_Size || ''), cat);
    if (!size) continue;
    const qty = Math.round(Number(r.quantityConsumed ?? r.Quantity_Consumed ?? 0) || 0);
    if (qty <= 0) continue;

    const pm = normalizePhysicalMachine(
      String(r.machineId ?? r.Machine_ID ?? ''),
      String(r.machineName ?? r.Machine_Name ?? ''),
      cat
    );

    list.push({
      id: String(r.id || r.Consumption_ID || `CON-${list.length + 1}`),
      date: String(r.date || r.Date || '').slice(0, 10),
      machineId: pm?.id,
      machineName: pm ? pm.name : UNASSIGNED_MACHINE_LABEL,
      machineCategory: cat,
      materialType: mat,
      color: getMaterialColor(cat, mat),
      bottleSize: size,
      quantityConsumed: qty,
      createdAt: String(r.createdAt || r.Created_At || ''),
    });
  }
  return list;
}

function normalizeNotes(rawNotes: unknown): PartnerNote[] {
  if (!Array.isArray(rawNotes)) return [];
  const list: PartnerNote[] = [];
  for (const row of rawNotes) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const partnerName = String(r.partnerName ?? r.Partner_Name ?? '').trim();
    const note = String(r.note ?? r.Note ?? '').trim();
    const id = String(r.id ?? r.Note_ID ?? '').trim();
    if (!id && !partnerName && !note) continue;

    list.push({
      id: id || `NOTE-${list.length + 1}`,
      date: String(r.date ?? r.Date ?? '').slice(0, 10),
      partnerName,
      note,
      createdAt: String(r.createdAt ?? r.Created_At ?? ''),
      updatedAt: String(r.updatedAt ?? r.Updated_At ?? ''),
    });
  }
  return list;
}

export class GoogleSheetsService {
  static isConfigured(config: SyncConfig): boolean {
    const url = (config.appsScriptUrl || '').trim();
    return Boolean(url && isSafeHttpUrl(url));
  }

  static async request<T = unknown>(
    config: SyncConfig,
    action: string,
    data: Record<string, unknown> = {},
    timeoutMs: number = DEFAULT_TIMEOUT_MS
  ): Promise<ApiResponse<T>> {
    const cleanUrl = (config.appsScriptUrl || '').trim();
    if (!isSafeHttpUrl(cleanUrl)) {
      throw new Error('Google Apps Script Web App URL must be a valid https:// URL.');
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('You are offline. Changes cannot be confirmed with Google Sheets until you reconnect.');
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(cleanUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action,
          spreadsheetId: (config.spreadsheetId || '').trim(),
          data,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status} (${response.statusText}).`);
      }

      const rawText = await response.text();
      let json: ApiResponse<T>;
      try {
        json = JSON.parse(rawText) as ApiResponse<T>;
      } catch {
        throw new Error(
          'Invalid response from Google Apps Script. Make sure the Web App is deployed with access set to "Anyone".'
        );
      }

      if (!json || json.success === false) {
        throw new Error(json?.error || json?.message || `Action "${action}" failed.`);
      }

      return json;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Request timed out while contacting Google Sheets. Please try again.');
      }
      if (err instanceof Error) {
        throw err;
      }
      throw new Error('Network error while contacting Google Sheets.');
    } finally {
      window.clearTimeout(timer);
    }
  }

  static async initializeSheets(config: SyncConfig): Promise<ApiResponse> {
    return this.request(config, 'INITIALIZE_SHEETS', {});
  }

  static async fetchAllData(config: SyncConfig): Promise<SheetsDataPayload> {
    const res = await this.request<{
      stock?: unknown;
      consumptions?: unknown;
      analytics?: SheetsAnalyticsSummary;
      notes?: unknown;
      settings?: Record<string, string>;
    }>(config, 'GET_DATA', {});

    const payload = res.data || {};
    return {
      stock: normalizeStockList(payload.stock),
      consumptions: normalizeConsumptions(payload.consumptions),
      analytics: payload.analytics,
      notes: normalizeNotes(payload.notes),
      settings: payload.settings && typeof payload.settings === 'object' ? payload.settings : {},
      spreadsheetId: res.spreadsheetId,
      spreadsheetName: res.spreadsheetName,
      spreadsheetUrl: sanitizeExternalHref(res.spreadsheetUrl),
      timestamp: res.timestamp,
    };
  }

  static async addStock(
    config: SyncConfig,
    params: {
      id: string;
      requestId: string;
      date: string;
      machineCategory: MachineCategory;
      materialType: MaterialType;
      bottleSize: BottleSizeValue;
      quantity: number;
    }
  ): Promise<{ stock: StockItem[]; newQuantity: number; updatedAt: string; duplicate?: boolean }> {
    const res = await this.request<{
      stock?: unknown;
      newQuantity?: number;
      updatedAt?: string;
    }>(config, 'ADD_STOCK', params);

    return {
      stock: normalizeStockList(res.data?.stock),
      newQuantity: Number(res.data?.newQuantity ?? 0),
      updatedAt: String(res.data?.updatedAt || new Date().toISOString()),
      duplicate: Boolean(res.duplicate),
    };
  }

  static async consumeStock(
    config: SyncConfig,
    params: {
      id: string;
      requestId: string;
      date: string;
      machineId: PhysicalMachineId;
      machineName: string;
      machineCategory: MachineCategory;
      materialType: MaterialType;
      bottleSize: BottleSizeValue;
      quantityConsumed: number;
    }
  ): Promise<{
    stock: StockItem[];
    record?: ConsumptionRecord;
    newQuantity: number;
    updatedAt: string;
    duplicate?: boolean;
  }> {
    const res = await this.request<{
      stock?: unknown;
      record?: Record<string, unknown>;
      newQuantity?: number;
      updatedAt?: string;
    }>(config, 'CONSUME_STOCK', params);

    const rec = res.data?.record ? normalizeConsumptions([res.data.record])[0] : undefined;
    return {
      stock: normalizeStockList(res.data?.stock),
      record: rec,
      newQuantity: Number(res.data?.newQuantity ?? 0),
      updatedAt: String(res.data?.updatedAt || new Date().toISOString()),
      duplicate: Boolean(res.duplicate),
    };
  }

  static async saveNote(config: SyncConfig, note: PartnerNote): Promise<PartnerNote> {
    const res = await this.request<{ note?: Record<string, unknown> }>(config, 'SAVE_NOTE', {
      id: note.id,
      date: note.date,
      partnerName: note.partnerName,
      note: note.note,
      createdAt: note.createdAt,
    });
    const saved = res.data?.note ? normalizeNotes([res.data.note])[0] : undefined;
    return saved || note;
  }

  static async deleteNote(config: SyncConfig, id: string): Promise<void> {
    await this.request(config, 'DELETE_NOTE', { id });
  }

  static async saveSettings(config: SyncConfig, settings: Record<string, string>): Promise<void> {
    await this.request(config, 'UPDATE_SETTINGS', { settings });
  }
}
