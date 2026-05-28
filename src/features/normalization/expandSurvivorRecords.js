export function expandSurvivorRecords(rows) {
  const records = [];

  rows.forEach((row) => {
    [
      { slot: 'A', playerName: row.playerA, characterName: row.characterA, persona: row.personaA, pickSlotGroup: row.pickSlotGroupA },
      { slot: 'B', playerName: row.playerB, characterName: row.characterB, persona: row.personaB, pickSlotGroup: row.pickSlotGroupB },
      { slot: 'C', playerName: row.playerC, characterName: row.characterC, persona: row.personaC, pickSlotGroup: row.pickSlotGroupC },
      { slot: 'D', playerName: row.playerD, characterName: row.characterD, persona: row.personaD, pickSlotGroup: row.pickSlotGroupD },
    ].forEach((slotData) => {
      if (!slotData.playerName || !slotData.characterName) return;
      records.push({
        sourceId: row.sourceId,
        sheetName: row.sheetName,
        workbookName: row.workbookName,
        sheetKey: `${row.sourceId}::${row.sheetName}`,
        rowIndex: row.rowIndex,
        date: row.date,
        tournament: row.tournament,
        sTeam: row.sTeam,
        hTeam: row.hTeam,
        rRaw: row.rRaw,
        rGroup: row.rGroup,
        pickM1: row.pickM1,
        characterA: row.characterA,
        playerA: row.playerA,
        characterB: row.characterB,
        playerB: row.playerB,
        characterC: row.characterC,
        playerC: row.playerC,
        characterD: row.characterD,
        playerD: row.playerD,
        characterE: row.characterE,
        playerE: row.playerE,
        spawnA: row.spawnA,
        spawnB: row.spawnB,
        spawnC: row.spawnC,
        spawnD: row.spawnD,
        spawnE: row.spawnE,
        personaA: row.personaA,
        personaB: row.personaB,
        personaC: row.personaC,
        personaD: row.personaD,
        personaTraitE: row.personaTraitE,
        playerName: slotData.playerName,
        characterName: slotData.characterName,
        persona: slotData.persona,
        slot: slotData.slot,
        escapeCount: row.escapeCount,
        pickSlotGroup: slotData.pickSlotGroup,
        matchKey: [row.sourceId, row.sheetName, row.rowIndex].join('::'),
        banConditionByScope: Object.fromEntries(
          Object.entries(row.banConditionByScope ?? {}).map(([scopeKey, values]) => [
            scopeKey,
            [...(values ?? [])],
          ])
        ),
        banConditionCharacters: [...(row.banConditionCharacters ?? [])],
        hunterBanConditionByScope: Object.fromEntries(
          Object.entries(row.hunterBanConditionByScope ?? {}).map(([scopeKey, values]) => [
            scopeKey,
            [...(values ?? [])],
          ])
        ),
        hunterBanConditionCharacters: [...(row.hunterBanConditionCharacters ?? [])],
      });
    });
  });

  return records;
}
