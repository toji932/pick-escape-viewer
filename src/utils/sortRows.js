export function sortRows(rows, filters) {
  const copied = [...rows];

  if (filters.sortBy === 'escapeDesc') {
    copied.sort((a, b) => {
      const aValue = Number.isFinite(a.averageEscape) ? a.averageEscape : -Infinity;
      const bValue = Number.isFinite(b.averageEscape) ? b.averageEscape : -Infinity;
      return bValue - aValue || b.totalPickCount - a.totalPickCount;
    });
    return copied;
  }

  copied.sort((a, b) => b.totalPickCount - a.totalPickCount || (b.averageEscape ?? -Infinity) - (a.averageEscape ?? -Infinity));
  return copied;
}
