export type MachineCategory = 'FLASHFORGE 510' | 'FLASHFORGE 410' | 'PROJECT';

export type PhysicalMachineId = 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6';

export type MaterialType = 'Support' | 'Part';

export type MaterialColor = 'White' | 'Pink' | 'Purple';

export type BottleSizeValue = '1.5 kg' | '3 kg';

export type NavTab = 'dashboard' | 'analytics' | 'stock' | 'notes';

export type AnalyticsDateFilter =
  | 'this_month'
  | 'previous_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'custom';

export interface PhysicalMachineMeta {
  id: PhysicalMachineId;
  name: string; // e.g. "Machine 1 — Flashforge 510"
  shortName: string; // e.g. "Machine 1"
  modelLabel: string; // e.g. "Flashforge 510"
  category: MachineCategory;
  supports3kg: boolean;
}

export interface MachineCategoryMeta {
  id: MachineCategory;
  label: string;
  shortLabel: string;
  machineCount: number;
  materials: {
    materialType: MaterialType;
    color: MaterialColor;
    hexColor: string;
    allowedSizes: BottleSizeValue[];
  }[];
}

export interface StockItem {
  id: string; // e.g. FF510_SUPPORT_1.5
  machineCategory: MachineCategory;
  materialType: MaterialType;
  color: MaterialColor;
  bottleSize: BottleSizeValue;
  quantity: number;
  updatedAt: string;
}

export interface ConsumptionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  machineId?: PhysicalMachineId; // Undefined for historical unassigned records
  machineName?: string; // Exact display identity or "Unassigned / Historical"
  machineCategory: MachineCategory;
  materialType: MaterialType;
  color: MaterialColor;
  bottleSize: BottleSizeValue;
  quantityConsumed: number;
  createdAt: string; // ISO string
}

export interface StockAdditionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  machineCategory: MachineCategory;
  materialType: MaterialType;
  color: MaterialColor;
  bottleSize: BottleSizeValue;
  quantityAdded: number;
  createdAt: string; // ISO string
}

export interface PartnerNote {
  id: string;
  date: string; // YYYY-MM-DD
  partnerName: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  spreadsheetId?: string;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
  appsScriptUrl?: string;
  companyName: string;
  lastSyncTime?: string;
  minThresholds: Record<string, number>; // key = StockItem.id
  autoPollEnabled: boolean;
}

export interface MonthlyConsumptionStat {
  monthKey: string; // YYYY-MM
  label: string; // e.g. Dec 2026
  shortLabel: string; // e.g. Dec
  totalBottles: number;
  byCategory: Record<MachineCategory, number>;
  byItem: Record<string, number>;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
