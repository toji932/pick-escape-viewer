import * as XLSX from 'xlsx';

export async function loadWorkbookFromFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  return XLSX.read(arrayBuffer, { type: 'array' });
}
