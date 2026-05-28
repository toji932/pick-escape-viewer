import { sortRows } from '../../utils/sortRows.js';
import { isCharacterWithinAvailablePeriod } from '../../utils/characterAvailability.js';

const R_ORDER = ['1', '2', '3', '延45'];
const PICK_SLOT_ORDER = ['pick_S1,2', 'pick_S3', 'pick_S4', '未判定'];
const PERSONA_LABELS = ['右上', '左右', '左上', '右下', '左下', '上下'];

function isCharacterInitiallyBannedInMatch(record, characterName) {
  if (!characterName) return false;

  const initialBanCharacters = record?.banConditionByScope?.gban12_ban12 ?? [];
  return initialBanCharacters.includes(characterName);
}

function isCharacterPickableInMatch(record, characterName) {
  return (
    isCharacterWithinAvailablePeriod(record, characterName) &&
    !isCharacterInitiallyBannedInMatch(record, characterName)
  );
}

function countPickableMatches(matchRepresentativeRecords, characterName) {
  return matchRepresentativeRecords.filter((record) =>
    isCharacterPickableInMatch(record, characterName)
  ).length;
}

function createBucket(record, filters) {
  if (filters.colorMode === 'sheet') {
    return {
      key: record.sheetKey,
      label: record.sheetKey,
    };
  }

  if (filters.colorMode === 'pickSlot') {
    const pickSlotGroup = record.pickSlotGroup ?? '未判定';
    return {
      key: pickSlotGroup,
      label: pickSlotGroup,
    };
  }

  return {
    key: record.rGroup,
    label: record.rGroup,
  };
}

function addPersonaCounts(personaCounts, personaText) {
  const text = String(personaText ?? '');
  PERSONA_LABELS.forEach((label) => {
    if (text.includes(label)) {
      personaCounts.set(label, (personaCounts.get(label) ?? 0) + 1);
    }
  });
}

function buildPersonaSummary(personaCounts, totalPickCount) {
  return PERSONA_LABELS.map((label, orderIndex) => {
    const count = personaCounts.get(label) ?? 0;
    return {
      label,
      count,
      orderIndex,
      percent: totalPickCount > 0 ? (count / totalPickCount) * 100 : 0,
      percentText: totalPickCount > 0 ? `${((count / totalPickCount) * 100).toFixed(0)}%` : '0%',
    };
  })
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.orderIndex - b.orderIndex)
    .slice(0, 2)
    .map(({ label, count, percent, percentText }) => ({
      label,
      count,
      percent,
      percentText,
    }));
}

export function aggregatePlayerView(records, filters) {
  const playerOrder = filters.selectedPlayers.length
    ? filters.selectedPlayers
    : Array.from(new Set(records.map((record) => record.playerName))).sort((a, b) =>
        a.localeCompare(b, 'ja')
      );

  return playerOrder
    .map((playerName) => {
      const sectionRecords = records.filter((record) => record.playerName === playerName);
      const characterMap = new Map();
      const matchKeys = Array.from(
        new Set(sectionRecords.map((record) => record.matchKey).filter(Boolean))
      );
      const matchCount = matchKeys.length;
      const matchRepresentativeMap = new Map();
      sectionRecords.forEach((record) => {
        if (record.matchKey && !matchRepresentativeMap.has(record.matchKey)) {
          matchRepresentativeMap.set(record.matchKey, record);
        }
      });
      const matchRepresentativeRecords = Array.from(matchRepresentativeMap.values());

      sectionRecords.forEach((record) => {
        if (!isCharacterWithinAvailablePeriod(record, record.characterName)) return;

        const current = characterMap.get(record.characterName) ?? {
          characterName: record.characterName,
          totalPickCount: 0,
          seriesCounts: new Map(),
          escapeValues: [],
          personaCounts: new Map(),
        };
        current.totalPickCount += 1;

        const bucket = createBucket(record, filters);
        current.seriesCounts.set(bucket.key, (current.seriesCounts.get(bucket.key) ?? 0) + 1);

        if (Number.isFinite(record.escapeCount)) current.escapeValues.push(record.escapeCount);
        addPersonaCounts(current.personaCounts, record.persona);
        characterMap.set(record.characterName, current);
      });

      const rows = Array.from(characterMap.values()).map((item) => ({
        characterName: item.characterName,
        totalPickCount: item.totalPickCount,
        pickableMatchCount: countPickableMatches(matchRepresentativeRecords, item.characterName),
        barSegments:
          filters.colorMode === 'sheet'
            ? Array.from(item.seriesCounts.entries()).map(([label, value]) => ({ label, value }))
            : filters.colorMode === 'pickSlot'
              ? PICK_SLOT_ORDER.filter((key) => item.seriesCounts.has(key)).map((key) => ({
                  label: key,
                  value: item.seriesCounts.get(key),
                }))
              : R_ORDER.filter((key) => item.seriesCounts.has(key)).map((key) => ({
                  label: key,
                  value: item.seriesCounts.get(key),
                })),
        averageEscape: item.escapeValues.length
          ? item.escapeValues.reduce((sum, value) => sum + value, 0) / item.escapeValues.length
          : null,
        escapeSampleCount: item.escapeValues.length,
        personaSummary: buildPersonaSummary(item.personaCounts, item.totalPickCount),
      }));

      return {
        sectionKey: `player-${playerName}`,
        sectionTitle: playerName,
        matchCount,
        matchKeys,
        rows: sortRows(rows, filters),
      };
    })
    .filter((section) => section.rows.length > 0);
}
