import { sortRows } from '../../utils/sortRows.js';

const R_ORDER = ['1', '2', '3', '延45'];
const PICK_SLOT_ORDER = ['pick_S1,2', 'pick_S3', 'pick_S4', '未判定'];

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

      sectionRecords.forEach((record) => {
        const current = characterMap.get(record.characterName) ?? {
          characterName: record.characterName,
          totalPickCount: 0,
          seriesCounts: new Map(),
          escapeValues: [],
        };
        current.totalPickCount += 1;

        const bucket = createBucket(record, filters);
        current.seriesCounts.set(bucket.key, (current.seriesCounts.get(bucket.key) ?? 0) + 1);

        if (Number.isFinite(record.escapeCount)) current.escapeValues.push(record.escapeCount);
        characterMap.set(record.characterName, current);
      });

      const rows = Array.from(characterMap.values()).map((item) => ({
        characterName: item.characterName,
        totalPickCount: item.totalPickCount,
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
