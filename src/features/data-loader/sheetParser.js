import * as XLSX from 'xlsx';

export function parseWorkbookSheets(workbook, sourceId, workbookName) {
  return workbook.SheetNames.map((sheetName) => {
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
    return {
      sourceId,
      workbookName,
      sheetName,
      rows,
    };
  });
}
