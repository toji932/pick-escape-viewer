import FileUploadPanel from '../components/FileUploadPanel.jsx';
import { loadWorkbookFromFile } from '../features/data-loader/workbookLoader.js';
import { parseWorkbookSheets } from '../features/data-loader/sheetParser.js';
import { normalizeSheetRows } from '../features/normalization/normalizeRows.js';
import { expandSurvivorRecords } from '../features/normalization/expandSurvivorRecords.js';

const SOURCE_LABELS = {
  tournament: '大会試合データ',
  custom: 'SZ交流戦・ハンター交換・外部カスタムデータ',
};

export default function DataPage({ appData, setAppData }) {
  async function handleFileLoad(sourceId, file) {
    try {
      const workbook = await loadWorkbookFromFile(file);
      const parsedSheets = parseWorkbookSheets(workbook, sourceId, file.name);
      const normalizedRows = normalizeSheetRows(parsedSheets);
      const records = expandSurvivorRecords(normalizedRows);

      setAppData((prev) => {
        const datasets = {
          ...prev.datasets,
          [sourceId]: {
            sourceId,
            fileName: file.name,
            workbook,
            parsedSheets,
            normalizedRows,
            records,
          },
        };

        const allRecords = Object.values(datasets).flatMap((dataset) => dataset?.records ?? []);

        return {
          ...prev,
          datasets,
          normalizedRecords: allRecords,
          lastError: '',
        };
      });
    } catch (error) {
      setAppData((prev) => ({
        ...prev,
        lastError: `${SOURCE_LABELS[sourceId]} の読込に失敗しました: ${error.message}`,
      }));
    }
  }

  const sourceCards = ['tournament', 'custom'].map((sourceId) => {
    const dataset = appData.datasets[sourceId];
    return (
      <section className="card" key={sourceId}>
        <h2>{SOURCE_LABELS[sourceId]}</h2>
        <FileUploadPanel
          sourceId={sourceId}
          onFileSelected={handleFileLoad}
        />
        <div className="meta-list">
          <div><strong>読み込みファイル:</strong> {dataset?.fileName ?? '未読込'}</div>
          <div><strong>シート数:</strong> {dataset?.parsedSheets?.length ?? 0}</div>
          <div><strong>正規化行数:</strong> {dataset?.normalizedRows?.length ?? 0}</div>
          <div><strong>展開後レコード数:</strong> {dataset?.records?.length ?? 0}</div>
        </div>
        <div className="sheet-list">
          {(dataset?.parsedSheets ?? []).map((sheet) => (
            <span className="chip" key={`${sourceId}-${sheet.sheetName}`}>{sheet.sheetName}</span>
          ))}
        </div>
      </section>
    );
  });

  return (
    <div className="stack-lg">
      <section className="card">
        <h2>データ管理</h2>
        <p>
          ここで Excel を読み込みます。読み込み後、ビュー画面で対象シート・表示モード・チーム/選手を選択できます。
        </p>
        <p className="subtle">
          初期版はサバイバー側の 使用者A〜D / 使用キャラA〜D / 逃げ数 を基準に集計します。
        </p>
        {appData.lastError ? <div className="error-box">{appData.lastError}</div> : null}
      </section>

      <div className="two-column-grid">{sourceCards}</div>

      <section className="card">
        <h2>現在の内部状態</h2>
        <div className="meta-list">
          <div><strong>全レコード数:</strong> {appData.normalizedRecords.length}</div>
          <div><strong>利用可能なチーム数:</strong> {new Set(appData.normalizedRecords.map((r) => r.sTeam).filter(Boolean)).size}</div>
          <div><strong>利用可能な選手数:</strong> {new Set(appData.normalizedRecords.map((r) => r.playerName).filter(Boolean)).size}</div>
        </div>
      </section>
    </div>
  );
}
