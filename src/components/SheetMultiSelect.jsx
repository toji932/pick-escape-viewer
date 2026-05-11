export default function SheetMultiSelect({ availableSheets, selectedSheetKeys, setSelectedSheetKeys }) {
  function toggleSheet(sheetKey) {
    setSelectedSheetKeys(
      selectedSheetKeys.includes(sheetKey)
        ? selectedSheetKeys.filter((key) => key !== sheetKey)
        : [...selectedSheetKeys, sheetKey]
    );
  }

  return (
    <div className="chip-list scroll-box">
      {availableSheets.map((sheet) => (
        <button
          key={sheet.key}
          className={selectedSheetKeys.includes(sheet.key) ? 'chip-button active' : 'chip-button'}
          onClick={() => toggleSheet(sheet.key)}
        >
          {sheet.sourceId === 'tournament' ? '大会' : '交流'} / {sheet.sheetName}
        </button>
      ))}
    </div>
  );
}
