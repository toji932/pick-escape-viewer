function mergeBarSegments(rows) {
  const segmentMap = new Map();

  rows.forEach((row) => {
    (row.barSegments ?? []).forEach((segment) => {
      const current = segmentMap.get(segment.label) ?? 0;
      segmentMap.set(segment.label, current + (segment.value ?? 0));
    });
  });

  return Array.from(segmentMap.entries()).map(([label, value]) => ({
    label,
    value,
  }));
}

export function appendTotalSection(sections) {
  const safeSections = sections ?? [];
  if (safeSections.length === 0) return safeSections;

  const rowMap = new Map();
  const totalMatchKeySet = new Set();

  safeSections.forEach((section) => {
    const sectionMatchKeys = Array.isArray(section?.matchKeys)
      ? section.matchKeys.filter(Boolean)
      : [];

    sectionMatchKeys.forEach((matchKey) => {
      totalMatchKeySet.add(matchKey);
    });

    (section?.rows ?? []).forEach((row) => {
      const key = row.characterName;
      const current = rowMap.get(key) ?? {
        characterName: row.characterName,
        totalPickCount: 0,
        barSegments: [],
        escapeWeightedSum: 0,
        escapeSampleCount: 0,
      };

      current.totalPickCount += row.totalPickCount ?? 0;
      current.barSegments = mergeBarSegments([
        { barSegments: current.barSegments },
        { barSegments: row.barSegments ?? [] },
      ]);

      if (Number.isFinite(row.averageEscape) && (row.escapeSampleCount ?? 0) > 0) {
        current.escapeWeightedSum += row.averageEscape * (row.escapeSampleCount ?? 0);
        current.escapeSampleCount += row.escapeSampleCount ?? 0;
      }

      rowMap.set(key, current);
    });
  });

  const totalRows = Array.from(rowMap.values())
    .map((item) => ({
      characterName: item.characterName,
      totalPickCount: item.totalPickCount,
      barSegments: item.barSegments,
      averageEscape:
        item.escapeSampleCount > 0
          ? item.escapeWeightedSum / item.escapeSampleCount
          : null,
      escapeSampleCount: item.escapeSampleCount,
    }))
    .sort((a, b) => (b.totalPickCount ?? 0) - (a.totalPickCount ?? 0));

  return [
    ...safeSections,
    {
      sectionKey: 'total',
      sectionTitle: '合計',
      matchCount: totalMatchKeySet.size,
      matchKeys: Array.from(totalMatchKeySet),
      rows: totalRows,
    },
  ];
}
