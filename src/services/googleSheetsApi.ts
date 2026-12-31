import {
  BottleSizeValue,
  MachineCategory,
  MaterialType,
  PartnerNote,
  PhysicalMachineId,
} from '../types';
import { GoogleSheetsService, SyncConfig, SheetsDataPayload, ApiResponse } from './googleSheetsService';

export type { SyncConfig, SheetsDataPayload, ApiResponse };

/**
 * Typed API wrapper matching the simplified Stock, Consumption, Notes, and Settings sheets.
 */
export class GoogleSheetsApiClient {
  private config: SyncConfig;

  constructor(config: SyncConfig = {}) {
    this.config = {
      appsScriptUrl: config.appsScriptUrl?.trim() || '',
      spreadsheetId: config.spreadsheetId?.trim() || '',
    };
  }

  public updateConfig(config: Partial<SyncConfig>): void {
    if (config.appsScriptUrl !== undefined) {
      this.config.appsScriptUrl = config.appsScriptUrl.trim();
    }
    if (config.spreadsheetId !== undefined) {
      this.config.spreadsheetId = config.spreadsheetId.trim();
    }
  }

  public isConfigured(): boolean {
    return GoogleSheetsService.isConfigured(this.config);
  }

  public initializeSheets(): Promise<ApiResponse> {
    return GoogleSheetsService.initializeSheets(this.config);
  }

  public getAllData(): Promise<SheetsDataPayload> {
    return GoogleSheetsService.fetchAllData(this.config);
  }

  public addStock(params: {
    id: string;
    requestId: string;
    date: string;
    machineCategory: MachineCategory;
    materialType: MaterialType;
    bottleSize: BottleSizeValue;
    quantity: number;
  }) {
    return GoogleSheetsService.addStock(this.config, params);
  }

  public consumeStock(params: {
    id: string;
    requestId: string;
    date: string;
    machineId: PhysicalMachineId;
    machineName: string;
    machineCategory: MachineCategory;
    materialType: MaterialType;
    bottleSize: BottleSizeValue;
    quantityConsumed: number;
  }) {
    return GoogleSheetsService.consumeStock(this.config, params);
  }

  public saveNote(note: PartnerNote): Promise<PartnerNote> {
    return GoogleSheetsService.saveNote(this.config, note);
  }

  public deleteNote(id: string): Promise<void> {
    return GoogleSheetsService.deleteNote(this.config, id);
  }

  public saveSettings(settings: Record<string, string>): Promise<void> {
    return GoogleSheetsService.saveSettings(this.config, settings);
  }
}

export const googleSheetsApi = new GoogleSheetsApiClient();
