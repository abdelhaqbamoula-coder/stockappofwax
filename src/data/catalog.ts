import {
  BottleSizeValue,
  MachineCategory,
  MachineCategoryMeta,
  MaterialColor,
  MaterialType,
  PhysicalMachineId,
  PhysicalMachineMeta,
  StockItem,
} from '../types';

export const UNASSIGNED_MACHINE_LABEL = 'Unassigned / Historical';

/**
 * Exact 6 physical machines grouped into the 3 shared stock categories.
 */
export const PHYSICAL_MACHINES: PhysicalMachineMeta[] = [
  {
    id: 'M1',
    name: 'Machine 1 — Flashforge 510',
    shortName: 'Machine 1',
    modelLabel: 'Flashforge 510',
    category: 'FLASHFORGE 510',
    supports3kg: true,
  },
  {
    id: 'M2',
    name: 'Machine 2 — Flashforge 510',
    shortName: 'Machine 2',
    modelLabel: 'Flashforge 510',
    category: 'FLASHFORGE 510',
    supports3kg: true,
  },
  {
    id: 'M3',
    name: 'Machine 3 — Flashforge 510',
    shortName: 'Machine 3',
    modelLabel: 'Flashforge 510',
    category: 'FLASHFORGE 510',
    supports3kg: true,
  },
  {
    id: 'M4',
    name: 'Machine 4 — Flashforge 410',
    shortName: 'Machine 4',
    modelLabel: 'Flashforge 410',
    category: 'FLASHFORGE 410',
    supports3kg: true,
  },
  {
    id: 'M5',
    name: 'Machine 5 — Project 2500',
    shortName: 'Machine 5',
    modelLabel: 'Project 2500',
    category: 'PROJECT',
    supports3kg: false,
  },
  {
    id: 'M6',
    name: 'Machine 6 — Project YGZ',
    shortName: 'Machine 6',
    modelLabel: 'Project YGZ',
    category: 'PROJECT',
    supports3kg: false,
  },
];

export const MACHINE_CHART_COLORS: Record<PhysicalMachineId, string> = {
  M1: '#C9A227', // Premium gold
  M2: '#D8B45A', // Metallic gold
  M3: '#E8D69C', // Soft gold
  M4: '#E91E63', // Signature magenta
  M5: '#9D6BFF', // Refined violet
  M6: '#8E8E98', // Brushed platinum
};

export const MACHINE_CATEGORIES: MachineCategoryMeta[] = [
  {
    id: 'FLASHFORGE 510',
    label: 'Flashforge 510',
    shortLabel: 'FF 510',
    machineCount: 3,
    materials: [
      {
        materialType: 'Support',
        color: 'White',
        hexColor: '#F3F3F0',
        allowedSizes: ['1.5 kg', '3 kg'],
      },
      {
        materialType: 'Part',
        color: 'Pink',
        hexColor: '#E879A6',
        allowedSizes: ['1.5 kg', '3 kg'],
      },
    ],
  },
  {
    id: 'FLASHFORGE 410',
    label: 'Flashforge 410',
    shortLabel: 'FF 410',
    machineCount: 1,
    materials: [
      {
        materialType: 'Support',
        color: 'White',
        hexColor: '#F3F3F0',
        allowedSizes: ['1.5 kg', '3 kg'],
      },
      {
        materialType: 'Part',
        color: 'Purple',
        hexColor: '#8B5CF6',
        allowedSizes: ['1.5 kg', '3 kg'],
      },
    ],
  },
  {
    id: 'PROJECT',
    label: 'Project',
    shortLabel: 'Project',
    machineCount: 2,
    materials: [
      {
        materialType: 'Support',
        color: 'White',
        hexColor: '#F3F3F0',
        allowedSizes: ['1.5 kg'],
      },
      {
        materialType: 'Part',
        color: 'Purple',
        hexColor: '#8B5CF6',
        allowedSizes: ['1.5 kg'],
      },
    ],
  },
];

export const DEFAULT_MIN_THRESHOLD = 2;

export function getMachinesForCategory(category: MachineCategory): PhysicalMachineMeta[] {
  return PHYSICAL_MACHINES.filter((m) => m.category === category);
}

export function getPhysicalMachineById(id?: string): PhysicalMachineMeta | undefined {
  if (!id) return undefined;
  return PHYSICAL_MACHINES.find((m) => m.id === id);
}

/**
 * Safely maps raw Machine_ID or Machine_Name from Google Sheets to one of the 6 physical machines.
 * Returns undefined for blank or historical records — never fabricates a machine assignment.
 */
export function normalizePhysicalMachine(
  rawId?: string,
  rawName?: string,
  expectedCategory?: MachineCategory
): PhysicalMachineMeta | undefined {
  const idClean = String(rawId || '').trim().toUpperCase();
  const nameClean = String(rawName || '').trim().toLowerCase();

  let found: PhysicalMachineMeta | undefined;

  if (idClean) {
    found = PHYSICAL_MACHINES.find(
      (m) => m.id === idClean || `MACHINE ${m.id.slice(1)}` === idClean || `MACHINE_${m.id.slice(1)}` === idClean
    );
  }

  if (!found && nameClean) {
    if (nameClean.includes('unassigned') || nameClean.includes('historical')) {
      return undefined;
    }
    found = PHYSICAL_MACHINES.find(
      (m) =>
        m.name.toLowerCase() === nameClean ||
        m.shortName.toLowerCase() === nameClean ||
        (nameClean.includes('2500') && m.id === 'M5') ||
        (nameClean.includes('ygz') && m.id === 'M6') ||
        (nameClean.includes('410') && m.id === 'M4') ||
        (nameClean.includes('machine 1') && m.id === 'M1') ||
        (nameClean.includes('machine 2') && m.id === 'M2') ||
        (nameClean.includes('machine 3') && m.id === 'M3')
    );
  }

  if (!found) return undefined;
  if (expectedCategory && found.category !== expectedCategory) {
    return undefined;
  }
  return found;
}

export function buildStockItemId(
  category: MachineCategory,
  materialType: MaterialType,
  bottleSize: BottleSizeValue
): string {
  const catCode =
    category === 'FLASHFORGE 510'
      ? 'FF510'
      : category === 'FLASHFORGE 410'
      ? 'FF410'
      : 'PROJ';
  const matCode = materialType.toUpperCase();
  const sizeCode = bottleSize === '1.5 kg' ? '1.5' : '3';
  return `${catCode}_${matCode}_${sizeCode}`;
}

export function getCategoryMeta(category: MachineCategory): MachineCategoryMeta {
  const found = MACHINE_CATEGORIES.find((c) => c.id === category);
  if (!found) {
    throw new Error(`Invalid machine category: ${category}`);
  }
  return found;
}

export function getAllowedBottleSizes(
  category: MachineCategory,
  materialType: MaterialType
): BottleSizeValue[] {
  const meta = getCategoryMeta(category);
  const mat = meta.materials.find((m) => m.materialType === materialType);
  return mat ? [...mat.allowedSizes] : ['1.5 kg'];
}

export function getMaterialColor(
  category: MachineCategory,
  materialType: MaterialType
): MaterialColor {
  const meta = getCategoryMeta(category);
  const mat = meta.materials.find((m) => m.materialType === materialType);
  return mat ? mat.color : 'White';
}

export function getMaterialHexColor(
  category: MachineCategory,
  materialType: MaterialType
): string {
  const meta = getCategoryMeta(category);
  const mat = meta.materials.find((m) => m.materialType === materialType);
  return mat ? mat.hexColor : '#F3F3F0';
}

export function isValidStockCombination(
  category: string,
  materialType: string,
  bottleSize: string
): boolean {
  const catMeta = MACHINE_CATEGORIES.find((c) => c.id === category);
  if (!catMeta) return false;
  const matMeta = catMeta.materials.find((m) => m.materialType === materialType);
  if (!matMeta) return false;
  return matMeta.allowedSizes.includes(bottleSize as BottleSizeValue);
}

/**
 * Generates the 10 canonical empty stock items (all quantities strictly 0 — never fake data).
 */
export function createEmptyStockItems(): StockItem[] {
  const items: StockItem[] = [];
  for (const cat of MACHINE_CATEGORIES) {
    for (const mat of cat.materials) {
      for (const size of mat.allowedSizes) {
        items.push({
          id: buildStockItemId(cat.id, mat.materialType, size),
          machineCategory: cat.id,
          materialType: mat.materialType,
          color: mat.color,
          bottleSize: size,
          quantity: 0,
          updatedAt: '',
        });
      }
    }
  }
  return items;
}

export function createDefaultMinThresholds(): Record<string, number> {
  const thresholds: Record<string, number> = {};
  for (const item of createEmptyStockItems()) {
    thresholds[item.id] = item.bottleSize === '3 kg' ? 1 : DEFAULT_MIN_THRESHOLD;
  }
  return thresholds;
}

/**
 * Normalize legacy values when reading older spreadsheets or localStorage backups.
 */
export function normalizeMachineCategory(raw: string): MachineCategory | null {
  const val = String(raw || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (val === 'FLASHFORGE 510' || val === 'FF510' || val === 'FF 510' || val === 'FLASHFORGE') {
    return 'FLASHFORGE 510';
  }
  if (val === 'FLASHFORGE 410' || val === 'FF410' || val === 'FF 410') {
    return 'FLASHFORGE 410';
  }
  if (val === 'PROJECT' || val === 'PROJET' || val === 'PROJ' || val === 'PROJECT 2500' || val === 'PROJECT YGZ') {
    return 'PROJECT';
  }
  return null;
}

export function normalizeMaterialType(raw: string): MaterialType | null {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'support' || val === 'sup') return 'Support';
  if (val === 'part' || val === 'pièce' || val === 'piece' || val === 'prt') return 'Part';
  return null;
}

export function normalizeBottleSize(
  raw: string,
  category: MachineCategory
): BottleSizeValue | null {
  const cleaned = String(raw || '').trim().toLowerCase().replace(',', '.').replace(/\s+/g, '');
  if (cleaned === '1.5' || cleaned === '1.5kg') return '1.5 kg';
  if (cleaned === '3' || cleaned === '3.0' || cleaned === '3kg' || cleaned === '3.0kg') {
    return category === 'PROJECT' ? null : '3 kg';
  }
  if (cleaned === '3.5' || cleaned === '3.5kg') {
    return category === 'PROJECT' ? null : '3 kg';
  }
  return null;
}

export function generateUniqueId(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export function getTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

export function sanitizePositiveInteger(raw: string | number): number | null {
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
    return null;
  }
  return n;
}
