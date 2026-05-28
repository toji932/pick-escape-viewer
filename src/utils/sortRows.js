function getPpickRate(row) {
  const totalPickCount = row?.totalPickCount ?? 0;
  const pickableMatchCount = row?.pickableMatchCount ?? 0;
  if (!pickableMatchCount || pickableMatchCount <= 0) return -Infinity;
  return totalPickCount / pickableMatchCount;
}

function compareByPpickDesc(a, b) {
  const rateDiff = getPpickRate(b) - getPpickRate(a);
  if (rateDiff !== 0) return rateDiff;

  const pickDiff = (b.totalPickCount ?? 0) - (a.totalPickCount ?? 0);
  if (pickDiff !== 0) return pickDiff;

  const escapeDiff = (b.averageEscape ?? -Infinity) - (a.averageEscape ?? -Infinity);
  if (escapeDiff !== 0) return escapeDiff;

  return String(a.characterName ?? '').localeCompare(String(b.characterName ?? ''), 'ja');
}

export function sortRows(rows, filters) {
  const copied = [...rows];

  if (filters.sortBy === 'escapeDesc') {
    copied.sort((a, b) => {
      const aValue = Number.isFinite(a.averageEscape) ? a.averageEscape : -Infinity;
      const bValue = Number.isFinite(b.averageEscape) ? b.averageEscape : -Infinity;
      return bValue - aValue || compareByPpickDesc(a, b);
    });
    return copied;
  }

  copied.sort(compareByPpickDesc);
  return copied;
}
