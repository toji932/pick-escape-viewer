import { useMemo, useState } from 'react';
import SheetMultiSelect from './SheetMultiSelect.jsx';

export default function FilterPanel({
  filters,
  setFilters,
  availableSheets,
  availablePlayers,
  availableTeams,
  availableBanCharacters,
  availableHunterBanCharacters,
  availablePickM1Values,
}) {
  const BAN_SCOPE_OPTIONS = [
    { key: 'gban12_ban12', label: 'Gban_S1〜12＋ban_S1,ban_S2' },
    { key: 'ban3', label: 'ban_S3' },
    { key: 'ban4', label: 'ban_S4' },
  ];
  const HUNTER_BAN_SCOPE_OPTIONS = [
    { key: 'gbanh', label: 'Gban_H1〜3' },
    { key: 'banh', label: 'ban_H1〜3' },
  ];

  const [isOpen, setIsOpen] = useState(true);
  const [playerQuery, setPlayerQuery] = useState('');
  const [banCharacterQuery, setBanCharacterQuery] = useState('');
  const [hunterBanCharacterQuery, setHunterBanCharacterQuery] = useState('');
  const [pickM1Query, setPickM1Query] = useState('');

  function toggleSource(sourceId) {
    setFilters((prev) => ({
      ...prev,
      sourceIds: prev.sourceIds.includes(sourceId)
        ? prev.sourceIds.filter((id) => id !== sourceId)
        : [...prev.sourceIds, sourceId],
    }));
  }

  function addPlayer(playerName) {
    setFilters((prev) => ({
      ...prev,
      selectedPlayers: prev.selectedPlayers.includes(playerName)
        ? prev.selectedPlayers
        : [...prev.selectedPlayers, playerName],
    }));
    setPlayerQuery('');
  }

  function removePlayer(playerName) {
    setFilters((prev) => ({
      ...prev,
      selectedPlayers: prev.selectedPlayers.filter((name) => name !== playerName),
    }));
  }

  function addBanCharacter(characterName) {
    setFilters((prev) => ({
      ...prev,
      selectedBanCharacters: prev.selectedBanCharacters.includes(characterName)
        ? prev.selectedBanCharacters
        : [...prev.selectedBanCharacters, characterName],
    }));
    setBanCharacterQuery('');
  }

  function removeBanCharacter(characterName) {
    setFilters((prev) => ({
      ...prev,
      selectedBanCharacters: prev.selectedBanCharacters.filter((name) => name !== characterName),
    }));
  }

  function toggleBanScope(scopeKey) {
    setFilters((prev) => ({
      ...prev,
      selectedBanScopes: (prev.selectedBanScopes ?? []).includes(scopeKey)
        ? (prev.selectedBanScopes ?? []).filter((key) => key !== scopeKey)
        : [...(prev.selectedBanScopes ?? []), scopeKey],
    }));
  }

  function addHunterBanCharacter(characterName) {
    setFilters((prev) => ({
      ...prev,
      selectedHunterBanCharacters: prev.selectedHunterBanCharacters.includes(characterName)
        ? prev.selectedHunterBanCharacters
        : [...prev.selectedHunterBanCharacters, characterName],
    }));
    setHunterBanCharacterQuery('');
  }

  function removeHunterBanCharacter(characterName) {
    setFilters((prev) => ({
      ...prev,
      selectedHunterBanCharacters: prev.selectedHunterBanCharacters.filter((name) => name !== characterName),
    }));
  }

  function toggleHunterBanScope(scopeKey) {
    setFilters((prev) => ({
      ...prev,
      selectedHunterBanScopes: (prev.selectedHunterBanScopes ?? []).includes(scopeKey)
        ? (prev.selectedHunterBanScopes ?? []).filter((key) => key !== scopeKey)
        : [...(prev.selectedHunterBanScopes ?? []), scopeKey],
    }));
  }


  function addPickM1Value(pickM1Value) {
    setFilters((prev) => ({
      ...prev,
      selectedPickM1Values: (prev.selectedPickM1Values ?? []).includes(pickM1Value)
        ? (prev.selectedPickM1Values ?? [])
        : [...(prev.selectedPickM1Values ?? []), pickM1Value],
    }));
    setPickM1Query('');
  }

  function removePickM1Value(pickM1Value) {
    setFilters((prev) => ({
      ...prev,
      selectedPickM1Values: (prev.selectedPickM1Values ?? []).filter((value) => value !== pickM1Value),
    }));
  }

  const normalizedQuery = playerQuery.trim().toLowerCase();
  const normalizedBanCharacterQuery = banCharacterQuery.trim().toLowerCase();
  const normalizedHunterBanCharacterQuery = hunterBanCharacterQuery.trim().toLowerCase();
  const normalizedPickM1Query = pickM1Query.trim().toLowerCase();

  const filteredPlayers = useMemo(() => {
    if (filters.targetMode !== 'player') return [];
    if (!normalizedQuery) return [];

    return availablePlayers
      .filter((name) => name.toLowerCase().includes(normalizedQuery))
      .filter((name) => !filters.selectedPlayers.includes(name))
      .slice(0, 30);
  }, [availablePlayers, filters.selectedPlayers, filters.targetMode, normalizedQuery]);

  const filteredBanCharacters = useMemo(() => {
    if (!normalizedBanCharacterQuery) return [];

    return availableBanCharacters
      .filter((name) => name.toLowerCase().includes(normalizedBanCharacterQuery))
      .filter((name) => !(filters.selectedBanCharacters ?? []).includes(name))
      .slice(0, 30);
  }, [availableBanCharacters, filters.selectedBanCharacters, normalizedBanCharacterQuery]);

  const filteredHunterBanCharacters = useMemo(() => {
    if (!normalizedHunterBanCharacterQuery) return [];

    return availableHunterBanCharacters
      .filter((name) => name.toLowerCase().includes(normalizedHunterBanCharacterQuery))
      .filter((name) => !(filters.selectedHunterBanCharacters ?? []).includes(name))
      .slice(0, 30);
  }, [availableHunterBanCharacters, filters.selectedHunterBanCharacters, normalizedHunterBanCharacterQuery]);

  const filteredPickM1Values = useMemo(() => {
    if (!normalizedPickM1Query) return [];

    return availablePickM1Values
      .filter((value) => value.toLowerCase().includes(normalizedPickM1Query))
      .filter((value) => !(filters.selectedPickM1Values ?? []).includes(value))
      .slice(0, 30);
  }, [availablePickM1Values, filters.selectedPickM1Values, normalizedPickM1Query]);

  return (
    <section className="card sticky-filter-panel">
      <div className="filter-header">
        <h2 className="panel-title">表示条件</h2>
        <button
          type="button"
          className="collapse-button"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? '閉じる' : '開く'}
        </button>
      </div>

      {!isOpen && (
        <div className="filter-summary">
          <span className="summary-chip">
            表示: {filters.viewMode === 'r' ? 'Rごと' : '選手ごと'}
          </span>
          <span className="summary-chip">
            集計: {filters.targetMode === 'team' ? '指定チーム' : '指定選手'}
          </span>
          <span className="summary-chip">
            色分け: {filters.colorMode === 'sheet' ? 'シート' : filters.colorMode === 'pickSlot' ? 'pick欄' : '通常'}
          </span>
          {filters.targetMode === 'team' && filters.selectedTeam && (
            <span className="summary-chip">チーム: {filters.selectedTeam}</span>
          )}
          {filters.targetMode === 'player' && filters.selectedPlayers.length > 0 && (
            <span className="summary-chip">
              選手: {filters.selectedPlayers.length}人選択中
            </span>
          )}
          {filters.selectedSheetKeys.length > 0 && (
            <span className="summary-chip">
              シート: {filters.selectedSheetKeys.length}件
            </span>
          )}
          {(filters.selectedBanCharacters?.length > 0 || (filters.selectedBanScopes?.length ?? 0) !== BAN_SCOPE_OPTIONS.length) && (
            <span className="summary-chip">
              ban条件: {filters.selectedBanCharacters.length}件AND / {(filters.selectedBanScopes ?? []).length}枠
            </span>
          )}
          {(filters.selectedHunterBanCharacters?.length > 0 || (filters.selectedHunterBanScopes?.length ?? 0) !== HUNTER_BAN_SCOPE_OPTIONS.length) && (
            <span className="summary-chip">
              Hban条件: {filters.selectedHunterBanCharacters.length}件AND / {(filters.selectedHunterBanScopes ?? []).length}枠
            </span>
          )}
          {filters.selectedPickM1Values?.length > 0 && (
            <span className="summary-chip">
              pick_M1: {filters.selectedPickM1Values.length}件
            </span>
          )}
        </div>
      )}

      {isOpen && (
        <div className="filter-grid">
          <div>
            <label className="field-label">データソース</label>
            <div className="inline-options">
              <button
                type="button"
                className={filters.sourceIds.includes('tournament') ? 'toggle active' : 'toggle'}
                onClick={() => toggleSource('tournament')}
              >
                大会
              </button>
              <button
                type="button"
                className={filters.sourceIds.includes('custom') ? 'toggle active' : 'toggle'}
                onClick={() => toggleSource('custom')}
              >
                交流戦等
              </button>
            </div>
          </div>

          <div>
            <label className="field-label">表示モード</label>
            <div className="inline-options">
              <button
                type="button"
                className={filters.viewMode === 'r' ? 'toggle active' : 'toggle'}
                onClick={() => setFilters((prev) => ({ ...prev, viewMode: 'r' }))}
              >
                Rごと
              </button>
              <button
                type="button"
                className={filters.viewMode === 'player' ? 'toggle active' : 'toggle'}
                onClick={() => setFilters((prev) => ({ ...prev, viewMode: 'player' }))}
              >
                選手ごと
              </button>
            </div>
          </div>

          <div>
            <label className="field-label">色分け</label>
            <div className="inline-options">
              <button
                type="button"
                className={filters.colorMode === 'normal' ? 'toggle active' : 'toggle'}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    colorMode: 'normal',
                  }))
                }
              >
                通常
              </button>
              <button
                type="button"
                className={filters.colorMode === 'sheet' ? 'toggle active' : 'toggle'}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    colorMode: 'sheet',
                  }))
                }
              >
                シート
              </button>
              <button
                type="button"
                className={filters.colorMode === 'pickSlot' ? 'toggle active' : 'toggle'}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    colorMode: 'pickSlot',
                  }))
                }
              >
                pick欄
              </button>
            </div>
          </div>

          <div>
            <label className="field-label">集計対象</label>
            <div className="inline-options">
              <button
                type="button"
                className={filters.targetMode === 'team' ? 'toggle active' : 'toggle'}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    targetMode: 'team',
                  }))
                }
              >
                指定チーム
              </button>
              <button
                type="button"
                className={filters.targetMode === 'player' ? 'toggle active' : 'toggle'}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    targetMode: 'player',
                  }))
                }
              >
                指定選手
              </button>
            </div>
          </div>

          {filters.targetMode === 'team' && (
            <div>
              <label className="field-label">チーム</label>
              <select
                value={filters.selectedTeam}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    selectedTeam: e.target.value,
                  }))
                }
              >
                <option value="">選択してください</option>
                {availableTeams.map((team) => (
                  <option key={team} value={team}>
                    {team}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="span-2">
            <label className="field-label">対象シート</label>
            <SheetMultiSelect
              availableSheets={availableSheets}
              selectedSheetKeys={filters.selectedSheetKeys}
              setSelectedSheetKeys={(next) =>
                setFilters((prev) => ({
                  ...prev,
                  selectedSheetKeys: next,
                }))
              }
            />
          </div>

          <div className="span-2">
            <label className="field-label">pick_M1条件</label>

            <div className="player-search-box">
              <input
                type="text"
                value={pickM1Query}
                onChange={(e) => setPickM1Query(e.target.value)}
                placeholder="pick_M1を入力して追加"
                className="text-input"
              />

              {pickM1Query.trim() !== '' && (
                <div className="search-result-box">
                  {filteredPickM1Values.length > 0 ? (
                    filteredPickM1Values.map((pickM1Value) => (
                      <button
                        type="button"
                        key={pickM1Value}
                        className="search-result-item"
                        onClick={() => addPickM1Value(pickM1Value)}
                      >
                        {pickM1Value}
                      </button>
                    ))
                  ) : (
                    <div className="search-empty">一致するpick_M1がありません</div>
                  )}
                </div>
              )}
            </div>

            <div className="selected-player-block">
              <div className="selected-player-label">選択中のpick_M1条件（いずれかに一致）</div>
              {filters.selectedPickM1Values?.length > 0 ? (
                <div className="chip-list compact-chip-list">
                  {filters.selectedPickM1Values.map((pickM1Value) => (
                    <button
                      type="button"
                      key={pickM1Value}
                      className="chip-button active removable-chip"
                      onClick={() => removePickM1Value(pickM1Value)}
                      title="クリックで解除"
                    >
                      {pickM1Value}
                      <span className="chip-remove">×</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="selected-empty">未指定（条件なし）</div>
              )}
            </div>
          </div>

          <div className="span-2">
            <label className="field-label">ban条件</label>

            <div className="selected-player-block" style={{ marginBottom: '10px' }}>
              <div className="selected-player-label">対象ban枠（複数選択可）</div>
              <div className="chip-list compact-chip-list">
                {BAN_SCOPE_OPTIONS.map((option) => {
                  const isActive = (filters.selectedBanScopes ?? []).includes(option.key);
                  return (
                    <button
                      type="button"
                      key={option.key}
                      className={isActive ? 'chip-button active' : 'chip-button'}
                      onClick={() => toggleBanScope(option.key)}
                      title="クリックで切替"
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="player-search-box">
              <input
                type="text"
                value={banCharacterQuery}
                onChange={(e) => setBanCharacterQuery(e.target.value)}
                placeholder="キャラ名を入力して追加"
                className="text-input"
              />

              {banCharacterQuery.trim() !== '' && (
                <div className="search-result-box">
                  {filteredBanCharacters.length > 0 ? (
                    filteredBanCharacters.map((characterName) => (
                      <button
                        type="button"
                        key={characterName}
                        className="search-result-item"
                        onClick={() => addBanCharacter(characterName)}
                      >
                        {characterName}
                      </button>
                    ))
                  ) : (
                    <div className="search-empty">一致するキャラがいません</div>
                  )}
                </div>
              )}
            </div>

            <div className="selected-player-block">
              <div className="selected-player-label">選択中のbanキャラ条件（選択したban枠内で AND）</div>
              {filters.selectedBanCharacters?.length > 0 ? (
                <div className="chip-list compact-chip-list">
                  {filters.selectedBanCharacters.map((characterName) => (
                    <button
                      type="button"
                      key={characterName}
                      className="chip-button active removable-chip"
                      onClick={() => removeBanCharacter(characterName)}
                      title="クリックで解除"
                    >
                      {characterName}
                      <span className="chip-remove">×</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="selected-empty">未指定（条件なし）</div>
              )}
            </div>
          </div>

          <div className="span-2">
            <label className="field-label">H ban条件</label>

            <div className="selected-player-block" style={{ marginBottom: '10px' }}>
              <div className="selected-player-label">対象H ban枠（複数選択可）</div>
              <div className="chip-list compact-chip-list">
                {HUNTER_BAN_SCOPE_OPTIONS.map((option) => {
                  const isActive = (filters.selectedHunterBanScopes ?? []).includes(option.key);
                  return (
                    <button
                      type="button"
                      key={option.key}
                      className={isActive ? 'chip-button active' : 'chip-button'}
                      onClick={() => toggleHunterBanScope(option.key)}
                      title="クリックで切替"
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="player-search-box">
              <input
                type="text"
                value={hunterBanCharacterQuery}
                onChange={(e) => setHunterBanCharacterQuery(e.target.value)}
                placeholder="ハンター名を入力して追加"
                className="text-input"
              />

              {hunterBanCharacterQuery.trim() !== '' && (
                <div className="search-result-box">
                  {filteredHunterBanCharacters.length > 0 ? (
                    filteredHunterBanCharacters.map((characterName) => (
                      <button
                        type="button"
                        key={characterName}
                        className="search-result-item"
                        onClick={() => addHunterBanCharacter(characterName)}
                      >
                        {characterName}
                      </button>
                    ))
                  ) : (
                    <div className="search-empty">一致するキャラがいません</div>
                  )}
                </div>
              )}
            </div>

            <div className="selected-player-block">
              <div className="selected-player-label">選択中のH banキャラ条件（選択したH ban枠内で AND）</div>
              {filters.selectedHunterBanCharacters?.length > 0 ? (
                <div className="chip-list compact-chip-list">
                  {filters.selectedHunterBanCharacters.map((characterName) => (
                    <button
                      type="button"
                      key={characterName}
                      className="chip-button active removable-chip"
                      onClick={() => removeHunterBanCharacter(characterName)}
                      title="クリックで解除"
                    >
                      {characterName}
                      <span className="chip-remove">×</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="selected-empty">未指定（条件なし）</div>
              )}
            </div>
          </div>

          {filters.targetMode === 'player' && (
            <div className="span-2">
              <label className="field-label">選手検索</label>

              <div className="player-search-box">
                <input
                  type="text"
                  value={playerQuery}
                  onChange={(e) => setPlayerQuery(e.target.value)}
                  placeholder="選手名を入力して検索"
                  className="text-input"
                />

                {playerQuery.trim() !== '' && (
                  <div className="search-result-box">
                    {filteredPlayers.length > 0 ? (
                      filteredPlayers.map((playerName) => (
                        <button
                          type="button"
                          key={playerName}
                          className="search-result-item"
                          onClick={() => addPlayer(playerName)}
                        >
                          {playerName}
                        </button>
                      ))
                    ) : (
                      <div className="search-empty">一致する選手がいません</div>
                    )}
                  </div>
                )}
              </div>

              <div className="selected-player-block">
                <div className="selected-player-label">選択中の選手</div>
                {filters.selectedPlayers.length > 0 ? (
                  <div className="chip-list compact-chip-list">
                    {filters.selectedPlayers.map((playerName) => (
                      <button
                        type="button"
                        key={playerName}
                        className="chip-button active removable-chip"
                        onClick={() => removePlayer(playerName)}
                        title="クリックで解除"
                      >
                        {playerName}
                        <span className="chip-remove">×</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="selected-empty">まだ選択されていません</div>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="field-label">並び替え</label>
            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sortBy: e.target.value,
                }))
              }
            >
              <option value="pickDesc">pick回数順</option>
              <option value="escapeDesc">平均逃げ数順</option>
            </select>
          </div>

          <div>
            <label className="field-label">表示件数</label>
            <select
              value={filters.limit}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  limit: Number(e.target.value),
                }))
              }
            >
              <option value={0}>全件</option>
              <option value={10}>上位10</option>
              <option value={20}>上位20</option>
            </select>
          </div>
        </div>
      )}
    </section>
  );
}