import { toRGroup } from '../../utils/rGroup.js';
import { toDateText, toNullableNumber, toText } from '../../utils/textNormalize.js';

function resolvePickSlotGroup(characterName, row) {
  const target = toText(characterName);
  if (!target) return null;

  const pickS1 = toText(row['pick_S1']);
  const pickS2 = toText(row['pick_S2']);
  const pickS3 = toText(row['pick_S3']);
  const pickS4 = toText(row['pick_S4']);

  if (target === pickS1 || target === pickS2) return 'pick_S1,2';
  if (target === pickS3) return 'pick_S3';
  if (target === pickS4) return 'pick_S4';
  return null;
}

function collectSurvivorBanConditionByScope(row) {
  const byScope = {
    gban12_ban12: [],
    ban3: [],
    ban4: [],
  };

  for (let i = 1; i <= 12; i += 1) {
    const value = toText(row[`Gban_S${i}`]);
    if (value) byScope.gban12_ban12.push(value);
  }

  for (let i = 1; i <= 2; i += 1) {
    const value = toText(row[`ban_S${i}`]);
    if (value) byScope.gban12_ban12.push(value);
  }

  const banS3 = toText(row['ban_S3']);
  if (banS3) byScope.ban3.push(banS3);

  const banS4 = toText(row['ban_S4']);
  if (banS4) byScope.ban4.push(banS4);

  return Object.fromEntries(
    Object.entries(byScope).map(([scopeKey, values]) => [scopeKey, Array.from(new Set(values))])
  );
}


function collectHunterBanConditionByScope(row) {
  const byScope = {
    gbanh: [],
    banh: [],
  };

  for (let i = 1; i <= 3; i += 1) {
    const value = toText(row[`Gban_H${i}`]);
    if (value) byScope.gbanh.push(value);
  }

  for (let i = 1; i <= 3; i += 1) {
    const value = toText(row[`ban_H${i}`]);
    if (value) byScope.banh.push(value);
  }

  return Object.fromEntries(
    Object.entries(byScope).map(([scopeKey, values]) => [scopeKey, Array.from(new Set(values))])
  );
}

function collectBanConditionCharacters(banConditionByScope) {
  return Array.from(
    new Set(Object.values(banConditionByScope ?? {}).flatMap((values) => values ?? []))
  );
}

export function normalizeSheetRows(parsedSheets) {
  const normalized = [];

  parsedSheets.forEach((sheet) => {
    sheet.rows.forEach((row, index) => {
      const banConditionByScope = collectSurvivorBanConditionByScope(row);
      const hunterBanConditionByScope = collectHunterBanConditionByScope(row);

      normalized.push({
        sourceId: sheet.sourceId,
        workbookName: sheet.workbookName,
        sheetName: sheet.sheetName,
        rowIndex: index + 2,
        date: toDateText(row['日付']),
        tournament: toText(row['大会']),
        home: toText(row['Home']),
        away: toText(row['Away']),
        sTeam: toText(row['S']),
        hTeam: toText(row['H']),
        rRaw: row['R'],
        rGroup: toRGroup(row['R']),
        pickM1: toText(row['pick_M1'] ?? row['pick_M']),
        escapeCount: toNullableNumber(row['逃げ数']),
        playerA: toText(row['使用者A']),
        playerB: toText(row['使用者B']),
        playerC: toText(row['使用者C']),
        playerD: toText(row['使用者D']),
        playerE: toText(row['使用者E']),
        personaA: toText(row['人格A']),
        personaB: toText(row['人格B']),
        personaC: toText(row['人格C']),
        personaD: toText(row['人格D']),
        characterA: toText(row['使用キャラA']),
        characterB: toText(row['使用キャラB']),
        characterC: toText(row['使用キャラC']),
        characterD: toText(row['使用キャラD']),
        characterE: toText(row['使用キャラE']),
        spawnA: toText(row['A']),
        spawnB: toText(row['B']),
        spawnC: toText(row['C']),
        spawnD: toText(row['D']),
        spawnE: toText(row['E']),
        personaTraitE: toText(row['人格特質E'] ?? row['人格E']),
        pickSlotGroupA: resolvePickSlotGroup(row['使用キャラA'], row),
        pickSlotGroupB: resolvePickSlotGroup(row['使用キャラB'], row),
        pickSlotGroupC: resolvePickSlotGroup(row['使用キャラC'], row),
        pickSlotGroupD: resolvePickSlotGroup(row['使用キャラD'], row),
        banConditionByScope,
        banConditionCharacters: collectBanConditionCharacters(banConditionByScope),
        hunterBanConditionByScope,
        hunterBanConditionCharacters: collectBanConditionCharacters(hunterBanConditionByScope),
      });
    });
  });

  return normalized;
}
