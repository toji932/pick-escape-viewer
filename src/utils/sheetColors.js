export const SHEET_COLOR_PALETTE = [
  '#5b8def',
  '#61b37a',
  '#d6a85f',
  '#d46a6a',
  '#8b78d8',
  '#63a9b8',
  '#d18a5a',
  '#6d7edb',
  '#b9815f',
  '#4fa79a',
  '#c06c9c',
  '#8f9b3f',
];

export function makeSheetKey(sourceId, sheetName) {
  return `${sourceId}::${sheetName}`;
}

export function buildSheetMetaMap(availableSheets = []) {
  return new Map(
    availableSheets.map((sheet, index) => [
      sheet.key,
      {
        ...sheet,
        index,
        label: `${sheet.sheetName}${sheet.sourceId === 'custom' ? '（交流戦等）' : ''}`,
      },
    ])
  );
}
