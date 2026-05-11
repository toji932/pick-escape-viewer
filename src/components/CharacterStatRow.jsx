import CharacterIcon from './CharacterIcon.jsx';
import StackedPickBar from './StackedPickBar.jsx';

function formatPickRate(totalPickCount, sectionMatchCount) {
  if (!sectionMatchCount || sectionMatchCount <= 0) return '—';
  return `${((totalPickCount / sectionMatchCount) * 100).toFixed(1)}%`;
}

export default function CharacterStatRow({
  row,
  rank,
  colorByLabel,
  viewMode,
  sectionMatchCount,
  displayLabelByKey,
  onCharacterClick,
}) {
  const totalPickCount = row?.totalPickCount ?? 0;
  const pickRateText = formatPickRate(totalPickCount, sectionMatchCount);

  return (
    <div className="character-row no-escape" data-pdf-row="true">
      <div className="character-main-cell">
        <div className="character-rank-badge">
          {rank}
        </div>

        <div className="character-cell">
          <button
            type="button"
            className="character-icon-button"
            onClick={() => onCharacterClick?.(row.characterName)}
            title="人格A〜D傾向を表示"
          >
            <CharacterIcon characterName={row.characterName} />
          </button>

          <div className="character-text-block">
            <div className="character-name-line">
              <span className="character-name">{row.characterName}</span>
            </div>

            <div className="character-pick-meta-line">
              <span className="character-pick-meta">
                {totalPickCount}回 / {pickRateText}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bar-cell expanded-bar-cell">
        <StackedPickBar
          totalPickCount={totalPickCount}
          sectionMatchCount={sectionMatchCount}
          barSegments={row.barSegments}
          colorByLabel={colorByLabel}
          viewMode={viewMode}
          averageEscape={row?.averageEscape}
          escapeSampleCount={row?.escapeSampleCount}
          displayLabelByKey={displayLabelByKey}
        />
      </div>
    </div>
  );
}