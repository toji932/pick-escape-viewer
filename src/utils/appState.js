export function createEmptyAppData() {
  return {
    datasets: {},
    normalizedRecords: [],
    lastError: '',
  };
}

export function createDefaultFilters() {
  return {
    sourceIds: ['tournament', 'custom'],
    selectedSheetKeys: [],
    viewMode: 'r',
    targetMode: 'team',
    selectedTeam: '',
    selectedPlayers: [],
    sortBy: 'pickDesc',
    limit: 0,
    colorMode: 'normal',
    selectedBanCharacters: [],
    selectedBanScopes: ['gban12_ban12', 'ban3', 'ban4'],
    selectedHunterBanCharacters: [],
    selectedHunterBanScopes: ['gbanh', 'banh'],
    selectedPickM1Values: [],
  };
}
