import CharacterStatRow from './CharacterStatRow.jsx';

export default function SectionCard({
  section,
  viewMode,
  sharedLabelOrder = [],
  sharedColorByLabel = {},
  displayLabelByKey = {},
  onCharacterClick,
  memoByKey = {},
  onMemoChange,
}) {
  const rows = section?.rows ?? [];
  const sectionMatchCount = section?.matchCount ?? 0;

  return (
    <section
      className="card section-card"
      data-pdf-section="true"
      data-section-title={section?.sectionTitle ?? ""}
    >
      <div className="section-header">
        <div>
          <h3>{section?.sectionTitle ?? ''}</h3>
          <p className="subtle">対象試合数: {sectionMatchCount}</p>
        </div>

        <div className="section-legend">
          {sharedLabelOrder.map((label) => (
            <span key={label} className="legend-item">
              <span
                className="legend-color"
                style={{ backgroundColor: sharedColorByLabel[label] ?? '#9ca3af' }}
              />
              {displayLabelByKey[label] ?? label}
            </span>
          ))}
        </div>
      </div>

      <div className="row-list">
        {rows.map((row, index) => {
          const memoKey = `${section?.sectionKey ?? 'section'}::${row.characterName}`;
          return (
          <CharacterStatRow
            key={`${section?.sectionKey ?? 'section'}-${row.characterName}`}
            row={row}
            rank={index + 1}
            colorByLabel={sharedColorByLabel}
            viewMode={viewMode}
            sectionMatchCount={sectionMatchCount}
            displayLabelByKey={displayLabelByKey}
            onCharacterClick={(characterName) => onCharacterClick?.({ characterName, section })}
            memoText={memoByKey[memoKey] ?? ''}
            onMemoChange={(nextMemo) => onMemoChange?.(memoKey, nextMemo)}
          />
          );
        })}
      </div>
    </section>
  );
}