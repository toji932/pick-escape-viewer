export default function FileUploadPanel({ sourceId, onFileSelected }) {
  async function handleChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    await onFileSelected(sourceId, file);
  }

  return (
    <label className="file-input-label">
      <span>Excelファイルを選択</span>
      <input type="file" accept=".xlsx,.xlsm,.xls" onChange={handleChange} />
    </label>
  );
}
