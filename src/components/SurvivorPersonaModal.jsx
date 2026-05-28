import { useMemo, useState } from 'react';

const PERSONA_LABELS = ['右上', '左右', '左上', '右下', '左下', '上下'];

function includesPersonaLabel(personaText, label) {
  return String(personaText ?? '').includes(label);
}

function formatPercent(count, total) {
  if (!total) return '0.0%';
  return `${((count / total) * 100).toFixed(1)}%`;
}

function formatValue(value) {
  const text = String(value ?? '').trim();
  return text || '×';
}

function formatR(record) {
  return formatValue(record?.rRaw ?? record?.rGroup);
}

function buildPersonaStats(records) {
  const total = records.length;
  return PERSONA_LABELS.map((label) => {
    const matchedRecords = records.filter((record) => includesPersonaLabel(record.persona, label));
    const count = matchedRecords.length;
    return {
      label,
      count,
      percent: total ? (count / total) * 100 : 0,
      percentText: formatPercent(count, total),
      records: matchedRecords,
    };
  });
}

export default function SurvivorPersonaModal({ characterName, sectionTitle, records, onClose }) {
  const safeRecords = Array.isArray(records) ? records : [];
  const stats = useMemo(() => buildPersonaStats(safeRecords), [safeRecords]);
  const [selectedPersonaLabel, setSelectedPersonaLabel] = useState(null);

  const selectedPersona = stats.find((item) => item.label === selectedPersonaLabel) ?? null;

  const handlePersonaClick = (label, count) => {
    if (count <= 0) return;
    setSelectedPersonaLabel((current) => (current === label ? null : label));
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="persona-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${characterName}の人格傾向`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="persona-modal-header">
          <div>
            <h2>{characterName}</h2>
            <p className="subtle">
              {sectionTitle} / 対象pick数: {safeRecords.length}
            </p>
          </div>
          <button type="button" className="modal-close-button" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="persona-modal-body">
          <h3>人格A〜D 傾向</h3>
          <div className="persona-stat-list">
            {stats.map((item) => {
              const isSelected = selectedPersonaLabel === item.label;
              const isClickable = item.count > 0;

              return (
                <div
                  className={`persona-stat-row${isSelected ? ' is-selected' : ''}${isClickable ? ' is-clickable' : ''}`}
                  key={item.label}
                >
                  <button
                    type="button"
                    className="persona-stat-label-button"
                    onClick={() => handlePersonaClick(item.label, item.count)}
                    disabled={!isClickable}
                    title={isClickable ? `${item.label}の該当試合を表示` : `${item.label}の該当試合はありません`}
                  >
                    {item.label}
                  </button>
                  <div className="persona-stat-bar-wrap" aria-hidden="true">
                    <div
                      className="persona-stat-bar"
                      style={{ width: `${Math.min(100, Math.max(0, item.percent))}%` }}
                    />
                  </div>
                  <div className="persona-stat-value">
                    {item.count}件 / {item.percentText}
                  </div>
                </div>
              );
            })}
          </div>

          {selectedPersona && (
            <div className="persona-match-detail">
              <div className="persona-match-detail-header">
                <h3>{selectedPersona.label}の該当試合</h3>
                <span>{selectedPersona.records.length}件</span>
              </div>
              <div className="persona-match-table-wrap">
                <table className="persona-match-table">
                  <thead>
                    <tr>
                      <th>日付</th>
                      <th>R</th>
                      <th>pick_M1</th>
                      <th>A</th>
                      <th>使用キャラA</th>
                      <th>使用者A</th>
                      <th>人格A</th>
                      <th>B</th>
                      <th>使用キャラB</th>
                      <th>使用者B</th>
                      <th>人格B</th>
                      <th>C</th>
                      <th>使用キャラC</th>
                      <th>使用者C</th>
                      <th>人格C</th>
                      <th>D</th>
                      <th>使用キャラD</th>
                      <th>使用者D</th>
                      <th>人格D</th>
                      <th>E</th>
                      <th>使用キャラE</th>
                      <th>使用者E</th>
                      <th>人格特質E</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPersona.records.map((record) => (
                      <tr key={`${record.sourceId}::${record.sheetName}::${record.rowIndex}::${record.slot}`}>
                        <td>{formatValue(record.date)}</td>
                        <td>{formatR(record)}</td>
                        <td>{formatValue(record.pickM1)}</td>
                        <td>{formatValue(record.spawnA)}</td>
                        <td>{formatValue(record.characterA)}</td>
                        <td>{formatValue(record.playerA)}</td>
                        <td>{formatValue(record.personaA)}</td>
                        <td>{formatValue(record.spawnB)}</td>
                        <td>{formatValue(record.characterB)}</td>
                        <td>{formatValue(record.playerB)}</td>
                        <td>{formatValue(record.personaB)}</td>
                        <td>{formatValue(record.spawnC)}</td>
                        <td>{formatValue(record.characterC)}</td>
                        <td>{formatValue(record.playerC)}</td>
                        <td>{formatValue(record.personaC)}</td>
                        <td>{formatValue(record.spawnD)}</td>
                        <td>{formatValue(record.characterD)}</td>
                        <td>{formatValue(record.playerD)}</td>
                        <td>{formatValue(record.personaD)}</td>
                        <td>{formatValue(record.spawnE)}</td>
                        <td>{formatValue(record.characterE)}</td>
                        <td>{formatValue(record.playerE)}</td>
                        <td>{formatValue(record.personaTraitE)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <p className="persona-note">
            ※ 現在の表示条件と、クリックしたセクション内の該当キャラpickだけを対象にしています。人格名をクリックすると該当試合を表示します。
          </p>
        </div>
      </div>
    </div>
  );
}
