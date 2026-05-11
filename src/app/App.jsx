import { NavLink, Route, Routes } from 'react-router-dom';
import { useMemo, useState } from 'react';
import DataPage from '../pages/DataPage.jsx';
import PickEscapeViewPage from '../pages/PickEscapeViewPage.jsx';
import { createEmptyAppData } from '../utils/appState.js';

function getNavClassName({ isActive }) {
  return isActive ? 'nav-link active' : 'nav-link';
}

export default function App() {
  const [appData, setAppData] = useState(createEmptyAppData());

  const availablePlayers = useMemo(() => {
    const names = new Set();
    appData.normalizedRecords.forEach((record) => {
      if (record.playerName) names.add(record.playerName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [appData.normalizedRecords]);

  const availableTeams = useMemo(() => {
    const names = new Set();
    appData.normalizedRecords.forEach((record) => {
      if (record.sTeam) names.add(record.sTeam);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [appData.normalizedRecords]);

  const availableBanCharacters = useMemo(() => {
    const names = new Set();
    appData.normalizedRecords.forEach((record) => {
      (record.banConditionCharacters ?? []).forEach((name) => {
        if (name) names.add(name);
      });
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [appData.normalizedRecords]);

  const availableHunterBanCharacters = useMemo(() => {
    const names = new Set();
    appData.normalizedRecords.forEach((record) => {
      (record.hunterBanConditionCharacters ?? []).forEach((name) => {
        if (name) names.add(name);
      });
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [appData.normalizedRecords]);


  const availablePickM1Values = useMemo(() => {
    const values = new Set();
    appData.normalizedRecords.forEach((record) => {
      if (record.pickM1) values.add(record.pickM1);
    });
    return Array.from(values).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [appData.normalizedRecords]);

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div>
          <h1>pick回数・平均逃げ数ビューア</h1>
          <p className="subtle">Excel読込 → 正規化 → 集計 → セクション表示</p>
        </div>

        <nav className="nav-links" aria-label="メインメニュー">
          <NavLink to="/" end className={getNavClassName}>
            <span className="nav-link-badge">STEP 1</span>
            <span className="nav-link-title">データ管理</span>
            <span className="nav-link-subtitle">Excelを読み込む画面</span>
          </NavLink>

          <NavLink to="/view/pick-escape" className={getNavClassName}>
            <span className="nav-link-badge">STEP 2</span>
            <span className="nav-link-title">ビュー</span>
            <span className="nav-link-subtitle">条件を選んで表示・PDF保存</span>
          </NavLink>
        </nav>
      </header>

      <main className="page-shell">
        <Routes>
          <Route
            path="/"
            element={<DataPage appData={appData} setAppData={setAppData} />}
          />
          <Route
            path="/view/pick-escape"
            element={
              <PickEscapeViewPage
                appData={appData}
                availablePlayers={availablePlayers}
                availableTeams={availableTeams}
                availableBanCharacters={availableBanCharacters}
                availableHunterBanCharacters={availableHunterBanCharacters}
                availablePickM1Values={availablePickM1Values}
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}