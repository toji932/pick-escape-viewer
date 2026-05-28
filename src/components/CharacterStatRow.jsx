import CharacterIcon from './CharacterIcon.jsx';
import StackedPickBar from './StackedPickBar.jsx';

function formatPickRate(totalPickCount, pickableMatchCount) {
  if (!pickableMatchCount || pickableMatchCount <= 0) return '—';
  return `${((totalPickCount / pickableMatchCount) * 100).toFixed(1)}%`;
}

export default function CharacterStatRow({
  row,
  rank,
  colorByLabel,
  viewMode,
  sectionMatchCount,
  displayLabelByKey,
  onCharacterClick,
  memoText = '',
  onMemoChange,
}) {
  const totalPickCount = row?.totalPickCount ?? 0;
  const pickableMatchCount = row?.pickableMatchCount ?? sectionMatchCount;
  const pickRateText = formatPickRate(totalPickCount, pickableMatchCount);
  const personaSummary = Array.isArray(row?.personaSummary) ? row.personaSummary : [];
  const safeMemoText = String(memoText ?? '').trim();

  const handleMemoClick = () => {
    if (!onMemoChange) return;
    const nextMemo = window.prompt(
      `${row.characterName} のメモを入力してください。空欄で削除します。`,
      safeMemoText
    );
    if (nextMemo === null) return;
    onMemoChange(nextMemo.trim());
  };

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
                Ppick {pickRateText}（{totalPickCount}/{pickableMatchCount}）
              </span>
            </div>

            {personaSummary.length > 0 && (
              <div className="character-persona-chip-list" aria-label="人格傾向上位2種">
                {personaSummary.map((item) => (
                  <span key={item.label} className="character-persona-chip">
                    {item.label}{item.percentText}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bar-cell expanded-bar-cell">
        <StackedPickBar
          totalPickCount={totalPickCount}
          sectionMatchCount={sectionMatchCount}
          pickableMatchCount={pickableMatchCount}
          barSegments={row.barSegments}
          colorByLabel={colorByLabel}
          viewMode={viewMode}
          averageEscape={row?.averageEscape}
          escapeSampleCount={row?.escapeSampleCount}
          displayLabelByKey={displayLabelByKey}
        />

        <button
          type="button"
          className={`character-memo-line${safeMemoText ? ' has-memo' : ' is-empty'}`}
          onClick={handleMemoClick}
          title={safeMemoText ? `メモを編集: ${safeMemoText}` : 'メモを追加'}
        >
          {safeMemoText ? `メモ：${safeMemoText}` : '＋メモ'}
        </button>
      </div>
    </div>
  );
}
