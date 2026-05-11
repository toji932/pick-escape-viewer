const SHARE_QUERY_PARAM = 'filters';
const SESSION_STORAGE_KEY = 'pickEscapeViewer.pendingSharedFilters';

const FILTER_SHARE_KEYS = [
  'sourceIds',
  'selectedSheetKeys',
  'viewMode',
  'targetMode',
  'selectedTeam',
  'selectedPlayers',
  'sortBy',
  'limit',
  'colorMode',
  'selectedBanCharacters',
  'selectedBanScopes',
  'selectedHunterBanCharacters',
  'selectedHunterBanScopes',
  'selectedPickM1Values',
];

function toBase64Url(base64) {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(base64Url) {
  const base64 = String(base64Url ?? '').replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (base64.length % 4)) % 4;
  return base64 + '='.repeat(paddingLength);
}

function encodeUnicodeBase64Url(value) {
  const json = JSON.stringify(value);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return toBase64Url(window.btoa(binary));
}

function decodeUnicodeBase64Url(value) {
  const binary = window.atob(fromBase64Url(value));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

export function extractShareableFilters(filters) {
  const result = {};
  for (const key of FILTER_SHARE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(filters, key)) {
      result[key] = filters[key];
    }
  }
  return result;
}

export function encodeFiltersForUrl(filters) {
  return encodeUnicodeBase64Url(extractShareableFilters(filters));
}

export function decodeFiltersFromUrl(encoded) {
  const decoded = decodeUnicodeBase64Url(encoded);
  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
    throw new Error('共有条件の形式が不正です。');
  }
  return decoded;
}

export function buildSharedFilterUrl(filters) {
  const url = new URL(window.location.href);
  url.pathname = '/view/pick-escape';
  url.searchParams.set(SHARE_QUERY_PARAM, encodeFiltersForUrl(filters));
  return url.toString();
}

export function readFiltersFromCurrentUrl() {
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get(SHARE_QUERY_PARAM);
  if (!encoded) return null;
  return decodeFiltersFromUrl(encoded);
}

export function persistPendingSharedFilters(filters) {
  window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(extractShareableFilters(filters)));
}

export function readPendingSharedFilters() {
  const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;

  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  return parsed;
}

export function clearPendingSharedFilters() {
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

export function mergeSharedFilters(defaultFilters, sharedFilters) {
  const safeShared = sharedFilters && typeof sharedFilters === 'object' ? sharedFilters : {};
  const merged = { ...defaultFilters };

  for (const key of FILTER_SHARE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(safeShared, key)) {
      merged[key] = safeShared[key];
    }
  }

  return {
    ...merged,
    sourceIds: Array.isArray(merged.sourceIds) ? merged.sourceIds : defaultFilters.sourceIds,
    selectedSheetKeys: Array.isArray(merged.selectedSheetKeys) ? merged.selectedSheetKeys : [],
    selectedPlayers: Array.isArray(merged.selectedPlayers) ? merged.selectedPlayers : [],
    selectedBanCharacters: Array.isArray(merged.selectedBanCharacters) ? merged.selectedBanCharacters : [],
    selectedBanScopes: Array.isArray(merged.selectedBanScopes) ? merged.selectedBanScopes : defaultFilters.selectedBanScopes,
    selectedHunterBanCharacters: Array.isArray(merged.selectedHunterBanCharacters) ? merged.selectedHunterBanCharacters : [],
    selectedHunterBanScopes: Array.isArray(merged.selectedHunterBanScopes) ? merged.selectedHunterBanScopes : defaultFilters.selectedHunterBanScopes,
    selectedPickM1Values: Array.isArray(merged.selectedPickM1Values) ? merged.selectedPickM1Values : [],
    selectedTeam: typeof merged.selectedTeam === 'string' ? merged.selectedTeam : '',
    viewMode: ['r', 'player'].includes(merged.viewMode) ? merged.viewMode : defaultFilters.viewMode,
    targetMode: ['team', 'player'].includes(merged.targetMode) ? merged.targetMode : defaultFilters.targetMode,
    colorMode: ['normal', 'sheet', 'pickSlot'].includes(merged.colorMode) ? merged.colorMode : defaultFilters.colorMode,
  };
}

export function describeMissingSharedFilterValues(filters, availableContext) {
  const messages = [];
  const sheetKeySet = new Set((availableContext.availableSheets ?? []).map((sheet) => sheet.key));
  const playerSet = new Set(availableContext.availablePlayers ?? []);
  const teamSet = new Set(availableContext.availableTeams ?? []);
  const banSet = new Set(availableContext.availableBanCharacters ?? []);
  const hunterBanSet = new Set(availableContext.availableHunterBanCharacters ?? []);
  const pickM1Set = new Set(availableContext.availablePickM1Values ?? []);

  const missingSheets = (filters.selectedSheetKeys ?? []).filter((key) => !sheetKeySet.has(key));
  if (missingSheets.length) messages.push(`対象シート: ${missingSheets.join(', ')}`);

  if (filters.targetMode === 'team' && filters.selectedTeam && !teamSet.has(filters.selectedTeam)) {
    messages.push(`チーム: ${filters.selectedTeam}`);
  }

  const missingPlayers = (filters.selectedPlayers ?? []).filter((name) => !playerSet.has(name));
  if (missingPlayers.length) messages.push(`選手: ${missingPlayers.join(', ')}`);

  const missingBanCharacters = (filters.selectedBanCharacters ?? []).filter((name) => !banSet.has(name));
  if (missingBanCharacters.length) messages.push(`banキャラ: ${missingBanCharacters.join(', ')}`);

  const missingHunterBanCharacters = (filters.selectedHunterBanCharacters ?? []).filter((name) => !hunterBanSet.has(name));
  if (missingHunterBanCharacters.length) messages.push(`H banキャラ: ${missingHunterBanCharacters.join(', ')}`);

  const missingPickM1Values = (filters.selectedPickM1Values ?? []).filter((value) => !pickM1Set.has(value));
  if (missingPickM1Values.length) messages.push(`pick_M1: ${missingPickM1Values.join(', ')}`);

  return messages;
}
