export function buildPickEscapeViewModel(sections, filters) {
  return {
    filters,
    sections: sections.map((section) => ({
      ...section,
      rows: filters.limit > 0 ? section.rows.slice(0, filters.limit) : section.rows,
    })),
  };
}
