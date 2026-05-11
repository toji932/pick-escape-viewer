function getSelectedBanScopes(filters) {
  const selectedBanScopes = Array.isArray(filters.selectedBanScopes)
    ? filters.selectedBanScopes.filter(Boolean)
    : [];

  return selectedBanScopes.length ? selectedBanScopes : ['gban12_ban12', 'ban3', 'ban4'];
}

function getSelectedHunterBanScopes(filters) {
  const selectedHunterBanScopes = Array.isArray(filters.selectedHunterBanScopes)
    ? filters.selectedHunterBanScopes.filter(Boolean)
    : [];

  return selectedHunterBanScopes.length ? selectedHunterBanScopes : ['gbanh', 'banh'];
}

function matchesBanCharacterFilter(record, filters) {
  const selectedBanCharacters = Array.isArray(filters.selectedBanCharacters)
    ? filters.selectedBanCharacters.filter(Boolean)
    : [];

  if (!selectedBanCharacters.length) return true;

  const selectedBanScopes = getSelectedBanScopes(filters);
  const scopedCharacters = selectedBanScopes.flatMap(
    (scopeKey) => record.banConditionByScope?.[scopeKey] ?? []
  );
  const recordBanSet = new Set(scopedCharacters);

  return selectedBanCharacters.every((characterName) => recordBanSet.has(characterName));
}

function matchesHunterBanCharacterFilter(record, filters) {
  const selectedHunterBanCharacters = Array.isArray(filters.selectedHunterBanCharacters)
    ? filters.selectedHunterBanCharacters.filter(Boolean)
    : [];

  if (!selectedHunterBanCharacters.length) return true;

  const selectedHunterBanScopes = getSelectedHunterBanScopes(filters);
  const scopedCharacters = selectedHunterBanScopes.flatMap(
    (scopeKey) => record.hunterBanConditionByScope?.[scopeKey] ?? []
  );
  const recordBanSet = new Set(scopedCharacters);

  return selectedHunterBanCharacters.every((characterName) => recordBanSet.has(characterName));
}

export function filterRecords(records, filters) {
  return records.filter((record) => {
    if (filters.sourceIds.length && !filters.sourceIds.includes(record.sourceId)) return false;

    if (filters.selectedSheetKeys.length) {
      const sheetKey = `${record.sourceId}::${record.sheetName}`;
      if (!filters.selectedSheetKeys.includes(sheetKey)) return false;
    }

    if (filters.targetMode === 'team' && filters.selectedTeam) {
      if (record.sTeam !== filters.selectedTeam) return false;
    }

    if (filters.targetMode === 'player' && filters.selectedPlayers.length) {
      if (!filters.selectedPlayers.includes(record.playerName)) return false;
    }

    const selectedPickM1Values = Array.isArray(filters.selectedPickM1Values)
      ? filters.selectedPickM1Values.filter(Boolean)
      : [];

    if (selectedPickM1Values.length && !selectedPickM1Values.includes(record.pickM1)) return false;

    if (!matchesBanCharacterFilter(record, filters)) return false;
    if (!matchesHunterBanCharacterFilter(record, filters)) return false;

    return true;
  });
}
