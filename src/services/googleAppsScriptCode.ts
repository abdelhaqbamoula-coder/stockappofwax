/**
 * Synchronized copy of /google-apps-script.js for one-click copy in Settings.
 * Do not edit manually; regenerate directly from google-apps-script.js.
 */
export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * =========================================================================
 * GOOGLE APPS SCRIPT BACKEND — ASAWER STOCK OF WAX
 * =========================================================================
 *
 * SHEETS USED (existing legacy sheets and historical rows are NEVER deleted):
 * 1. Stock:       Machine_Category | Material_Type | Color | Bottle_Size | Quantity | Updated_At
 * 2. Consumption: Consumption_ID | Date | Machine_ID | Machine_Name | Machine_Category | Material_Type | Bottle_Size | Quantity_Consumed | Created_At
 * 3. Notes:       Note_ID | Date | Partner_Name | Note | Created_At | Updated_At
 * 4. Settings:    Setting_Name | Setting_Value
 * 5. Stock_Log:   Log_ID | Request_ID | Type | Date | Machine_Category | Material_Type | Color | Bottle_Size | Quantity | Created_At
 *
 * PHYSICAL MACHINES (shared stock preserved per category):
 * - M1: Machine 1 — Flashforge 510  (FLASHFORGE 510)
 * - M2: Machine 2 — Flashforge 510  (FLASHFORGE 510)
 * - M3: Machine 3 — Flashforge 510  (FLASHFORGE 510)
 * - M4: Machine 4 — Flashforge 410  (FLASHFORGE 410)
 * - M5: Machine 5 — Project 2500    (PROJECT — 1.5 kg only)
 * - M6: Machine 6 — Project YGZ     (PROJECT — 1.5 kg only)
 *
 * DEPLOYMENT:
 * 1. Open your Google Sheet > Extensions > Apps Script.
 * 2. Replace the code with this entire file and save.
 * 3. Click Deploy > New deployment (or Manage deployments > Edit > New version).
 * 4. Select Type: Web app | Execute as: Me | Who has access: Anyone.
 * 5. Copy the Web App URL (https://script.google.com/macros/s/.../exec).
 * 6. Paste it in the app Settings modal and click "Initialize sheets".
 * =========================================================================
 */

var UNASSIGNED_MACHINE_LABEL = 'Unassigned / Historical';

var SHEETS = {
  Stock: ['Machine_Category', 'Material_Type', 'Color', 'Bottle_Size', 'Quantity', 'Updated_At'],
  Consumption: [
    'Consumption_ID',
    'Date',
    'Machine_ID',
    'Machine_Name',
    'Machine_Category',
    'Material_Type',
    'Bottle_Size',
    'Quantity_Consumed',
    'Created_At',
  ],
  Notes: ['Note_ID', 'Date', 'Partner_Name', 'Note', 'Created_At', 'Updated_At'],
  Settings: ['Setting_Name', 'Setting_Value'],
  Stock_Log: [
    'Log_ID',
    'Request_ID',
    'Type',
    'Date',
    'Machine_Category',
    'Material_Type',
    'Color',
    'Bottle_Size',
    'Quantity',
    'Created_At',
  ],
};

var PHYSICAL_MACHINES = [
  { id: 'M1', name: 'Machine 1 — Flashforge 510', category: 'FLASHFORGE 510' },
  { id: 'M2', name: 'Machine 2 — Flashforge 510', category: 'FLASHFORGE 510' },
  { id: 'M3', name: 'Machine 3 — Flashforge 510', category: 'FLASHFORGE 510' },
  { id: 'M4', name: 'Machine 4 — Flashforge 410', category: 'FLASHFORGE 410' },
  { id: 'M5', name: 'Machine 5 — Project 2500', category: 'PROJECT' },
  { id: 'M6', name: 'Machine 6 — Project YGZ', category: 'PROJECT' },
];

var CATALOG = [
  { category: 'FLASHFORGE 510', material: 'Support', color: 'White', size: '1.5 kg' },
  { category: 'FLASHFORGE 510', material: 'Support', color: 'White', size: '3 kg' },
  { category: 'FLASHFORGE 510', material: 'Part', color: 'Pink', size: '1.5 kg' },
  { category: 'FLASHFORGE 510', material: 'Part', color: 'Pink', size: '3 kg' },
  { category: 'FLASHFORGE 410', material: 'Support', color: 'White', size: '1.5 kg' },
  { category: 'FLASHFORGE 410', material: 'Support', color: 'White', size: '3 kg' },
  { category: 'FLASHFORGE 410', material: 'Part', color: 'Purple', size: '1.5 kg' },
  { category: 'FLASHFORGE 410', material: 'Part', color: 'Purple', size: '3 kg' },
  { category: 'PROJECT', material: 'Support', color: 'White', size: '1.5 kg' },
  { category: 'PROJECT', material: 'Part', color: 'Purple', size: '1.5 kg' },
];

function findCatalogItem(category, material, size) {
  for (var i = 0; i < CATALOG.length; i++) {
    var item = CATALOG[i];
    if (
      item.category === category &&
      item.material === material &&
      item.size === size
    ) {
      return item;
    }
  }
  return null;
}

function findPhysicalMachine(rawId, rawName, expectedCategory) {
  var idClean = String(rawId || '').trim().toUpperCase();
  var nameClean = String(rawName || '').trim().toLowerCase();
  var match = null;

  for (var i = 0; i < PHYSICAL_MACHINES.length; i++) {
    var m = PHYSICAL_MACHINES[i];
    if (idClean && (m.id === idClean || 'MACHINE ' + m.id.slice(1) === idClean || 'MACHINE_' + m.id.slice(1) === idClean)) {
      match = m;
      break;
    }
  }

  if (!match && nameClean && nameClean.indexOf('unassigned') === -1 && nameClean.indexOf('historical') === -1) {
    for (var j = 0; j < PHYSICAL_MACHINES.length; j++) {
      var pm = PHYSICAL_MACHINES[j];
      if (
        pm.name.toLowerCase() === nameClean ||
        (nameClean.indexOf('2500') !== -1 && pm.id === 'M5') ||
        (nameClean.indexOf('ygz') !== -1 && pm.id === 'M6') ||
        (nameClean.indexOf('410') !== -1 && pm.id === 'M4') ||
        (nameClean.indexOf('machine 1') !== -1 && pm.id === 'M1') ||
        (nameClean.indexOf('machine 2') !== -1 && pm.id === 'M2') ||
        (nameClean.indexOf('machine 3') !== -1 && pm.id === 'M3')
      ) {
        match = pm;
        break;
      }
    }
  }

  if (!match) return null;
  if (expectedCategory && match.category !== expectedCategory) return null;
  return match;
}

function normalizeCategory(raw) {
  var v = String(raw || '').trim().toUpperCase().replace(/\\s+/g, ' ');
  if (v === 'FLASHFORGE 510' || v === 'FF510' || v === 'FF 510' || v === 'FLASHFORGE') {
    return 'FLASHFORGE 510';
  }
  if (v === 'FLASHFORGE 410' || v === 'FF410' || v === 'FF 410') {
    return 'FLASHFORGE 410';
  }
  if (v === 'PROJECT' || v === 'PROJET' || v === 'PROJ' || v === 'PROJECT 2500' || v === 'PROJECT YGZ') {
    return 'PROJECT';
  }
  return '';
}

function normalizeMaterial(raw) {
  var v = String(raw || '').trim().toLowerCase();
  if (v === 'support' || v === 'sup') return 'Support';
  if (v === 'part' || v === 'piece' || v === 'pièce' || v === 'prt') return 'Part';
  return '';
}

function normalizeSize(raw, category) {
  var v = String(raw || '').trim().toLowerCase().replace(',', '.').replace(/\\s+/g, '');
  if (v === '1.5' || v === '1.5kg') return '1.5 kg';
  if (v === '3' || v === '3.0' || v === '3kg' || v === '3.0kg' || v === '3.5' || v === '3.5kg') {
    return category === 'PROJECT' ? '' : '3 kg';
  }
  return '';
}

function getSpreadsheet(spreadsheetId) {
  if (spreadsheetId) {
    return SpreadsheetApp.openById(spreadsheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function errorResponse(message) {
  return jsonResponse({ success: false, error: String(message) });
}

function ensureSheet(ss, name) {
  var sheet = ss.getSheetByName(name);
  var headers = SHEETS[name];
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F7F7F5');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F7F7F5');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getSheetHeaders(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1 || sheet.getLastRow() < 1) return [];
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
}

/**
 * Safely appends Machine_ID and Machine_Name columns to an older Consumption sheet
 * without moving, overwriting, or deleting any historical rows.
 */
function ensureConsumptionMachineColumns(sheet) {
  var headers = getSheetHeaders(sheet);
  if (headers.indexOf('Machine_ID') === -1) {
    var nextColId = sheet.getLastColumn() + 1;
    sheet.getRange(1, nextColId).setValue('Machine_ID').setFontWeight('bold').setBackground('#F7F7F5');
    headers.push('Machine_ID');
  }
  if (headers.indexOf('Machine_Name') === -1) {
    var nextColName = sheet.getLastColumn() + 1;
    sheet.getRange(1, nextColName).setValue('Machine_Name').setFontWeight('bold').setBackground('#F7F7F5');
    headers.push('Machine_Name');
  }
  return headers;
}

function parsePositiveInt(val) {
  var n = Number(val);
  if (!isFinite(n) || Math.floor(n) !== n || n <= 0) return null;
  return n;
}

function formatYmd(val) {
  if (!val) return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd');
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd');
  }
  var s = String(val).trim();
  if (/^\\d{4}-\\d{2}-\\d{2}\$/.test(s)) return s;
  if (s.indexOf('T') > 0) return s.split('T')[0];
  return s;
}

function formatIso(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

function isDuplicateRequest(requestId) {
  if (!requestId) return false;
  var cache = CacheService.getScriptCache();
  var key = 'REQ_' + String(requestId);
  return Boolean(cache.get(key));
}

function markRequestProcessed(requestId) {
  if (!requestId) return;
  var cache = CacheService.getScriptCache();
  cache.put('REQ_' + String(requestId), '1', 21600);
}

function logHasRequestId(logSheet, requestId) {
  if (!requestId || !logSheet || logSheet.getLastRow() < 2 || logSheet.getLastColumn() < 2) return false;
  var ids = logSheet.getRange(2, 2, logSheet.getLastRow() - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(requestId)) return true;
  }
  return false;
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = params.action || 'GET_DATA';
    var spreadsheetId = params.spreadsheetId || '';

    if (action === 'PING') {
      return jsonResponse({
        success: true,
        message: 'ASAWER STOCK OF WAX Google Apps Script API is reachable.',
        timestamp: new Date().toISOString(),
      });
    }

    var ss = getSpreadsheet(spreadsheetId);
    if (!ss) return errorResponse('Spreadsheet not found.');

    if (action === 'INITIALIZE_SHEETS') {
      return handleInitializeSheets(ss);
    }

    if (action === 'GET_DATA') {
      return handleGetData(ss);
    }

    return errorResponse('Unsupported GET action: ' + action);
  } catch (err) {
    return errorResponse(err.message);
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    }

    var action = payload.action || '';
    var spreadsheetId = payload.spreadsheetId || '';
    var data = payload.data || {};
    var requestId = data.requestId || payload.requestId || '';

    var ss = getSpreadsheet(spreadsheetId);
    if (!ss) return errorResponse('Spreadsheet not found.');

    if (action === 'PING') {
      return jsonResponse({
        success: true,
        message: 'ASAWER STOCK OF WAX Google Apps Script API is reachable.',
        spreadsheetId: ss.getId(),
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'GET_DATA') {
      return handleGetData(ss);
    }

    acquired = lock.tryLock(10000);
    if (!acquired) {
      return errorResponse('Spreadsheet is busy. Please try again in a moment.');
    }

    switch (action) {
      case 'INITIALIZE_SHEETS':
        return handleInitializeSheets(ss);

      case 'ADD_STOCK':
        return handleAddStock(ss, data, requestId);

      case 'CONSUME_STOCK':
        return handleConsumeStock(ss, data, requestId);

      case 'SAVE_NOTE':
        return handleSaveNote(ss, data);

      case 'DELETE_NOTE':
        return handleDeleteNote(ss, data);

      case 'UPDATE_SETTINGS':
        return handleUpdateSettings(ss, data);

      default:
        return errorResponse('Unsupported action: ' + action);
    }
  } catch (err) {
    return errorResponse(err.message);
  } finally {
    if (acquired) {
      lock.releaseLock();
    }
  }
}

function handleInitializeSheets(ss) {
  var created = [];
  var names = Object.keys(SHEETS);
  for (var i = 0; i < names.length; i++) {
    var name = names[i];
    if (!ss.getSheetByName(name)) {
      ensureSheet(ss, name);
      created.push(name);
    } else {
      var s = ss.getSheetByName(name);
      if (s.getLastRow() === 0) {
        ensureSheet(ss, name);
      }
    }
  }

  // Safely add Machine_ID & Machine_Name columns to existing Consumption tab if missing
  var conSheet = ss.getSheetByName('Consumption');
  if (conSheet && conSheet.getLastRow() >= 1) {
    ensureConsumptionMachineColumns(conSheet);
  }

  var stockSheet = ss.getSheetByName('Stock');
  var headers = getSheetHeaders(stockSheet);
  var isNewStockSchema = headers.indexOf('Machine_Category') !== -1 && headers.indexOf('Quantity') !== -1;

  if (isNewStockSchema) {
    ensureAllCatalogRows(stockSheet);
  }

  return jsonResponse({
    success: true,
    spreadsheetId: ss.getId(),
    spreadsheetName: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    createdSheets: created,
    message: 'Google Sheets initialized safely.',
    timestamp: new Date().toISOString(),
  });
}

function ensureAllCatalogRows(stockSheet) {
  var lastRow = stockSheet.getLastRow();
  var existingKeys = {};
  if (lastRow >= 2) {
    var vals = stockSheet.getRange(2, 1, lastRow - 1, 6).getValues();
    for (var i = 0; i < vals.length; i++) {
      var cat = normalizeCategory(vals[i][0]);
      var mat = normalizeMaterial(vals[i][1]);
      var size = normalizeSize(vals[i][3], cat);
      if (cat && mat && size) {
        existingKeys[cat + '__' + mat + '__' + size] = true;
      }
    }
  }

  var nowIso = new Date().toISOString();
  var rowsToAppend = [];
  for (var c = 0; c < CATALOG.length; c++) {
    var item = CATALOG[c];
    var key = item.category + '__' + item.material + '__' + item.size;
    if (!existingKeys[key]) {
      rowsToAppend.push([item.category, item.material, item.color, item.size, 0, nowIso]);
    }
  }

  if (rowsToAppend.length > 0) {
    stockSheet.getRange(stockSheet.getLastRow() + 1, 1, rowsToAppend.length, 6).setValues(rowsToAppend);
  }
}

function readStockFromSheet(ss) {
  var stockMap = {};
  for (var c = 0; c < CATALOG.length; c++) {
    var ci = CATALOG[c];
    var k = ci.category + '__' + ci.material + '__' + ci.size;
    stockMap[k] = {
      machineCategory: ci.category,
      materialType: ci.material,
      color: ci.color,
      bottleSize: ci.size,
      quantity: 0,
      updatedAt: '',
    };
  }

  var sheet = ss.getSheetByName('Stock');
  if (!sheet || sheet.getLastRow() < 2) {
    return CATALOG.map(function (ci) {
      return stockMap[ci.category + '__' + ci.material + '__' + ci.size];
    });
  }

  var headers = getSheetHeaders(sheet);
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();

  var catIdx = headers.indexOf('Machine_Category');
  var matIdx = headers.indexOf('Material_Type');
  var sizeIdx = headers.indexOf('Bottle_Size');
  var qtyIdx = headers.indexOf('Quantity');
  var updIdx = headers.indexOf('Updated_At');

  var isLegacy = catIdx === -1 && headers.indexOf('Machine_Group') !== -1;
  if (isLegacy) {
    catIdx = headers.indexOf('Machine_Group');
    matIdx = headers.indexOf('Function');
    qtyIdx = headers.indexOf('Available_Bottles');
    updIdx = headers.indexOf('Last_Updated');
  }

  for (var r = 0; r < values.length; r++) {
    var row = values[r];
    var cat = normalizeCategory(catIdx >= 0 ? row[catIdx] : '');
    var mat = normalizeMaterial(matIdx >= 0 ? row[matIdx] : '');
    var size = normalizeSize(sizeIdx >= 0 ? row[sizeIdx] : '', cat);
    if (!cat || !mat || !size) continue;
    var key = cat + '__' + mat + '__' + size;
    if (!stockMap[key]) continue;

    var qty = Math.max(0, Math.round(Number(qtyIdx >= 0 ? row[qtyIdx] : 0) || 0));
    if (isLegacy) {
      stockMap[key].quantity += qty;
    } else {
      stockMap[key].quantity = qty;
    }
    stockMap[key].updatedAt = updIdx >= 0 ? formatIso(row[updIdx]) : '';
  }

  return CATALOG.map(function (ci) {
    return stockMap[ci.category + '__' + ci.material + '__' + ci.size];
  });
}

function readConsumptionsFromSheet(ss) {
  var results = [];
  var sheet = ss.getSheetByName('Consumption');
  if (sheet && sheet.getLastRow() >= 2) {
    var headers = getSheetHeaders(sheet);
    var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();

    var idIdx = headers.indexOf('Consumption_ID');
    var dateIdx = headers.indexOf('Date');
    var mIdIdx = headers.indexOf('Machine_ID');
    var mNameIdx = headers.indexOf('Machine_Name');
    var catIdx = headers.indexOf('Machine_Category');
    var matIdx = headers.indexOf('Material_Type');
    var sizeIdx = headers.indexOf('Bottle_Size');
    var qtyIdx = headers.indexOf('Quantity_Consumed');
    var crtIdx = headers.indexOf('Created_At');

    // Positional fallback if headers were not named cleanly
    if (idIdx === -1) idIdx = 0;
    if (dateIdx === -1) dateIdx = 1;
    if (catIdx === -1) catIdx = mIdIdx !== -1 ? 4 : 2;
    if (matIdx === -1) matIdx = mIdIdx !== -1 ? 5 : 3;
    if (sizeIdx === -1) sizeIdx = mIdIdx !== -1 ? 6 : 4;
    if (qtyIdx === -1) qtyIdx = mIdIdx !== -1 ? 7 : 5;
    if (crtIdx === -1) crtIdx = mIdIdx !== -1 ? 8 : 6;

    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var id = String(row[idIdx] || '').trim();
      var cat = normalizeCategory(row[catIdx]);
      var mat = normalizeMaterial(row[matIdx]);
      var size = normalizeSize(row[sizeIdx], cat);
      var qty = parsePositiveInt(row[qtyIdx]);
      if (!cat || !mat || !size || !qty) continue;
      var item = findCatalogItem(cat, mat, size);

      var rawMId = mIdIdx >= 0 ? row[mIdIdx] : '';
      var rawMName = mNameIdx >= 0 ? row[mNameIdx] : '';
      var pm = findPhysicalMachine(rawMId, rawMName, cat);

      results.push({
        id: id || 'CON-ROW-' + (i + 2),
        date: formatYmd(row[dateIdx]),
        machineId: pm ? pm.id : '',
        machineName: pm ? pm.name : UNASSIGNED_MACHINE_LABEL,
        machineCategory: cat,
        materialType: mat,
        color: item ? item.color : 'White',
        bottleSize: size,
        quantityConsumed: qty,
        createdAt: formatIso(row[crtIdx]) || formatYmd(row[dateIdx]),
      });
    }
    return results;
  }

  // Non-destructive read-only fallback from legacy Machine_Consumption
  var legacy = ss.getSheetByName('Machine_Consumption');
  if (legacy && legacy.getLastRow() >= 2) {
    var lHeaders = getSheetHeaders(legacy);
    var lValues = legacy.getRange(2, 1, legacy.getLastRow() - 1, lHeaders.length).getValues();
    var lidIdx = lHeaders.indexOf('Consumption_ID');
    var ldateIdx = lHeaders.indexOf('Date');
    var lcatIdx = lHeaders.indexOf('Machine_Group');
    var lmatIdx = lHeaders.indexOf('Function');
    var lsizeIdx = lHeaders.indexOf('Bottle_Size');
    var lqtyIdx = lHeaders.indexOf('Quantity_Consumed');
    var lcrtIdx = lHeaders.indexOf('Created_At');
    var lMachineIdx = lHeaders.indexOf('Machine_Name');

    for (var j = 0; j < lValues.length; j++) {
      var lr = lValues[j];
      var lCat = normalizeCategory(lcatIdx >= 0 ? lr[lcatIdx] : '');
      var lMat = normalizeMaterial(lmatIdx >= 0 ? lr[lmatIdx] : '');
      var lSize = normalizeSize(lsizeIdx >= 0 ? lr[lsizeIdx] : '', lCat);
      var rawQty = Number(lqtyIdx >= 0 ? lr[lqtyIdx] : 0) || 0;
      if (!lCat || !lMat || !lSize || rawQty <= 0) continue;
      var lItem = findCatalogItem(lCat, lMat, lSize);
      var lPm = findPhysicalMachine('', lMachineIdx >= 0 ? lr[lMachineIdx] : '', lCat);

      results.push({
        id: String(lidIdx >= 0 ? lr[lidIdx] : 'CON-LEG-' + (j + 2)),
        date: formatYmd(ldateIdx >= 0 ? lr[ldateIdx] : ''),
        machineId: lPm ? lPm.id : '',
        machineName: lPm ? lPm.name : UNASSIGNED_MACHINE_LABEL,
        machineCategory: lCat,
        materialType: lMat,
        color: lItem ? lItem.color : 'White',
        bottleSize: lSize,
        quantityConsumed: Math.max(1, Math.round(rawQty)),
        createdAt: formatIso(lcrtIdx >= 0 ? lr[lcrtIdx] : ''),
      });
    }
  }
  return results;
}

function buildConsumptionAnalytics(consumptions) {
  var byMachine = {};
  var byMonth = {};
  var bySize = { '1.5 kg': 0, '3 kg': 0 };
  var byMaterial = { Support: 0, Part: 0 };

  for (var i = 0; i < consumptions.length; i++) {
    var rec = consumptions[i];
    var qty = rec.quantityConsumed || 0;
    var mKey = rec.machineId || 'UNASSIGNED';
    var monthKey = String(rec.date || '').slice(0, 7);

    byMachine[mKey] = (byMachine[mKey] || 0) + qty;
    if (monthKey) {
      byMonth[monthKey] = (byMonth[monthKey] || 0) + qty;
    }
    if (rec.bottleSize === '1.5 kg' || rec.bottleSize === '3 kg') {
      bySize[rec.bottleSize] = (bySize[rec.bottleSize] || 0) + qty;
    }
    if (rec.materialType === 'Support' || rec.materialType === 'Part') {
      byMaterial[rec.materialType] = (byMaterial[rec.materialType] || 0) + qty;
    }
  }

  return {
    byMachine: byMachine,
    byMonth: byMonth,
    bySize: bySize,
    byMaterial: byMaterial,
  };
}

function readNotesFromSheet(ss) {
  var results = [];
  var sheet = ss.getSheetByName('Notes');
  if (sheet && sheet.getLastRow() >= 2 && sheet.getLastColumn() >= 4) {
    var colCount = Math.max(6, sheet.getLastColumn());
    var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, colCount).getValues();
    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var id = String(row[0] || '').trim();
      var partner = String(row[2] || '').trim();
      var note = String(row[3] || '').trim();
      if (!id && !partner && !note) continue;
      results.push({
        id: id || 'NOTE-ROW-' + (i + 2),
        date: formatYmd(row[1]),
        partnerName: partner,
        note: note,
        createdAt: formatIso(row[4]),
        updatedAt: formatIso(row[5]),
      });
    }
  }
  return results;
}

function readSettingsFromSheet(ss) {
  var settings = {};
  var sheet = ss.getSheetByName('Settings');
  if (!sheet || sheet.getLastRow() < 2) return settings;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < values.length; i++) {
    var key = String(values[i][0] || '').trim();
    if (key) {
      settings[key] = String(values[i][1] !== undefined && values[i][1] !== null ? values[i][1] : '');
    }
  }
  return settings;
}

function handleGetData(ss) {
  var consumptions = readConsumptionsFromSheet(ss);
  return jsonResponse({
    success: true,
    spreadsheetId: ss.getId(),
    spreadsheetName: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    data: {
      stock: readStockFromSheet(ss),
      consumptions: consumptions,
      analytics: buildConsumptionAnalytics(consumptions),
      notes: readNotesFromSheet(ss),
      settings: readSettingsFromSheet(ss),
    },
    timestamp: new Date().toISOString(),
  });
}

function upsertStockQuantity(ss, category, material, size, deltaQty) {
  var item = findCatalogItem(category, material, size);
  if (!item) {
    throw new Error('Invalid combination: ' + category + ' / ' + material + ' / ' + size);
  }

  var stockSheet = ensureSheet(ss, 'Stock');
  var headers = getSheetHeaders(stockSheet);
  var isNewSchema = headers.indexOf('Machine_Category') !== -1 && headers.indexOf('Quantity') !== -1;

  if (!isNewSchema) {
    throw new Error(
      'Your Stock sheet uses the old column format. Please rename the old tab to "Stock_Legacy" and click "Initialize sheets" to preserve old data.'
    );
  }

  ensureAllCatalogRows(stockSheet);

  var lastRow = stockSheet.getLastRow();
  var values = stockSheet.getRange(2, 1, lastRow - 1, 6).getValues();
  var nowIso = new Date().toISOString();

  for (var r = 0; r < values.length; r++) {
    var rowCat = normalizeCategory(values[r][0]);
    var rowMat = normalizeMaterial(values[r][1]);
    var rowSize = normalizeSize(values[r][3], rowCat);

    if (rowCat === category && rowMat === material && rowSize === size) {
      var currentQty = Math.max(0, Math.round(Number(values[r][4]) || 0));
      var newQty = currentQty + deltaQty;
      if (newQty < 0) {
        throw new Error(
          'Insufficient stock for ' + category + ' ' + item.color + ' ' + material + ' ' + size +
          ' (available: ' + currentQty + ', requested: ' + Math.abs(deltaQty) + ').'
        );
      }
      var rowNum = r + 2;
      stockSheet.getRange(rowNum, 3).setValue(item.color);
      stockSheet.getRange(rowNum, 5).setValue(newQty);
      stockSheet.getRange(rowNum, 6).setValue(nowIso);
      return { newQuantity: newQty, updatedAt: nowIso, color: item.color };
    }
  }

  if (deltaQty < 0) {
    throw new Error('Stock item not found or quantity is 0.');
  }
  stockSheet.appendRow([category, material, item.color, size, deltaQty, nowIso]);
  return { newQuantity: deltaQty, updatedAt: nowIso, color: item.color };
}

function handleAddStock(ss, data, requestId) {
  var category = normalizeCategory(data.machineCategory);
  var material = normalizeMaterial(data.materialType);
  var size = normalizeSize(data.bottleSize, category);
  var qty = parsePositiveInt(data.quantity);

  if (!category || !material || !size) {
    return errorResponse('Invalid machine category, material, or bottle size (Project supports 1.5 kg only).');
  }
  if (!qty) {
    return errorResponse('Quantity must be a positive whole number.');
  }

  var logSheet = ensureSheet(ss, 'Stock_Log');
  if (isDuplicateRequest(requestId) || logHasRequestId(logSheet, requestId)) {
    return jsonResponse({
      success: true,
      duplicate: true,
      data: {
        stock: readStockFromSheet(ss),
        consumptions: readConsumptionsFromSheet(ss),
      },
      message: 'Duplicate request ignored.',
    });
  }

  var result = upsertStockQuantity(ss, category, material, size, qty);
  var nowIso = result.updatedAt;
  var date = formatYmd(data.date);
  var logId = data.id || ('ADD-' + new Date().getTime());

  logSheet.appendRow([
    logId,
    requestId || logId,
    'ADD',
    date,
    category,
    material,
    result.color,
    size,
    qty,
    nowIso,
  ]);
  markRequestProcessed(requestId);

  return jsonResponse({
    success: true,
    data: {
      newQuantity: result.newQuantity,
      updatedAt: nowIso,
      stock: readStockFromSheet(ss),
    },
    message: 'Stock added.',
  });
}

function handleConsumeStock(ss, data, requestId) {
  var category = normalizeCategory(data.machineCategory);
  var material = normalizeMaterial(data.materialType);
  var size = normalizeSize(data.bottleSize, category);
  var qty = parsePositiveInt(data.quantityConsumed || data.quantity);

  if (!category || !material || !size) {
    return errorResponse('Invalid machine category, material, or bottle size (Project supports 1.5 kg only).');
  }
  if (!qty) {
    return errorResponse('Quantity consumed must be a positive whole number.');
  }

  var pm = findPhysicalMachine(data.machineId, data.machineName, category);
  if ((data.machineId || data.machineName) && !pm) {
    return errorResponse('Selected physical machine does not match category ' + category + '.');
  }

  var logSheet = ensureSheet(ss, 'Stock_Log');
  if (isDuplicateRequest(requestId) || logHasRequestId(logSheet, requestId)) {
    return jsonResponse({
      success: true,
      duplicate: true,
      data: {
        stock: readStockFromSheet(ss),
        consumptions: readConsumptionsFromSheet(ss),
      },
      message: 'Duplicate request ignored.',
    });
  }

  var result = upsertStockQuantity(ss, category, material, size, -qty);
  var nowIso = result.updatedAt;
  var date = formatYmd(data.date);
  var consumptionId = data.id || ('CON-' + new Date().getTime());

  // Header-mapped append so older 7-col sheets never break or lose alignment
  var conSheet = ensureSheet(ss, 'Consumption');
  var conHeaders = ensureConsumptionMachineColumns(conSheet);
  var rowValues = [];
  var fieldMap = {
    Consumption_ID: consumptionId,
    Date: date,
    Machine_ID: pm ? pm.id : '',
    Machine_Name: pm ? pm.name : UNASSIGNED_MACHINE_LABEL,
    Machine_Category: category,
    Material_Type: material,
    Bottle_Size: size,
    Quantity_Consumed: qty,
    Created_At: nowIso,
  };
  for (var h = 0; h < conHeaders.length; h++) {
    var colName = conHeaders[h];
    rowValues.push(fieldMap[colName] !== undefined ? fieldMap[colName] : '');
  }
  conSheet.appendRow(rowValues);

  logSheet.appendRow([
    consumptionId,
    requestId || consumptionId,
    'CONSUME',
    date,
    category,
    material,
    result.color,
    size,
    qty,
    nowIso,
  ]);
  markRequestProcessed(requestId);

  return jsonResponse({
    success: true,
    data: {
      record: {
        id: consumptionId,
        date: date,
        machineId: pm ? pm.id : '',
        machineName: pm ? pm.name : UNASSIGNED_MACHINE_LABEL,
        machineCategory: category,
        materialType: material,
        color: result.color,
        bottleSize: size,
        quantityConsumed: qty,
        createdAt: nowIso,
      },
      newQuantity: result.newQuantity,
      updatedAt: nowIso,
      stock: readStockFromSheet(ss),
    },
    message: 'Consumption recorded.',
  });
}

function handleSaveNote(ss, data) {
  var id = String(data.id || ('NOTE-' + new Date().getTime())).trim();
  var date = formatYmd(data.date);
  var partnerName = String(data.partnerName || '').trim();
  var note = String(data.note || '').trim();

  if (!partnerName || !note) {
    return errorResponse('Partner name and note are required.');
  }

  var sheet = ensureSheet(ss, 'Notes');
  var nowIso = new Date().toISOString();
  var lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === id) {
        var rowNum = i + 2;
        sheet.getRange(rowNum, 2).setValue(date);
        sheet.getRange(rowNum, 3).setValue(partnerName);
        sheet.getRange(rowNum, 4).setValue(note);
        sheet.getRange(rowNum, 6).setValue(nowIso);
        return jsonResponse({
          success: true,
          data: {
            note: {
              id: id,
              date: date,
              partnerName: partnerName,
              note: note,
              createdAt: formatIso(sheet.getRange(rowNum, 5).getValue()) || nowIso,
              updatedAt: nowIso,
            },
          },
          message: 'Note updated.',
        });
      }
    }
  }

  sheet.appendRow([id, date, partnerName, note, data.createdAt || nowIso, nowIso]);
  return jsonResponse({
    success: true,
    data: {
      note: {
        id: id,
        date: date,
        partnerName: partnerName,
        note: note,
        createdAt: data.createdAt || nowIso,
        updatedAt: nowIso,
      },
    },
    message: 'Note created.',
  });
}

function handleDeleteNote(ss, data) {
  var id = String(data.id || '').trim();
  if (!id) return errorResponse('Note ID is required.');

  var sheet = ensureSheet(ss, 'Notes');
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === id) {
        sheet.deleteRow(i + 2);
        return jsonResponse({ success: true, id: id, message: 'Note deleted.' });
      }
    }
  }

  return errorResponse('Note not found.');
}

function handleUpdateSettings(ss, data) {
  var sheet = ensureSheet(ss, 'Settings');
  var entries = data && typeof data.settings === 'object' && data.settings !== null ? data.settings : {};
  var existing = {};

  if (sheet.getLastRow() >= 2) {
    var keys = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) {
      existing[String(keys[i][0])] = i + 2;
    }
  }

  var names = Object.keys(entries);
  for (var n = 0; n < names.length; n++) {
    var key = names[n];
    var value = String(entries[key] !== undefined && entries[key] !== null ? entries[key] : '');
    if (existing[key]) {
      sheet.getRange(existing[key], 2).setValue(value);
    } else {
      sheet.appendRow([key, value]);
    }
  }

  return jsonResponse({
    success: true,
    message: 'Settings saved.',
    timestamp: new Date().toISOString(),
  });
}
`;
