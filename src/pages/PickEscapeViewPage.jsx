import { useEffect, useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import * as htmlToImage from 'html-to-image';
import JSZip from 'jszip';
import FilterPanel from '../components/FilterPanel.jsx';
import SectionCard from '../components/SectionCard.jsx';
import SurvivorPersonaModal from '../components/SurvivorPersonaModal.jsx';
import { filterRecords } from '../features/aggregation/filterRecords.js';
import { aggregateRView } from '../features/aggregation/aggregateRView.js';
import { aggregatePlayerView } from '../features/aggregation/aggregatePlayerView.js';
import { buildPickEscapeViewModel } from '../features/viewmodels/buildPickEscapeViewModel.js';
import { createDefaultFilters } from '../utils/appState.js';
import {
  buildSharedFilterUrl,
  clearPendingSharedFilters,
  describeMissingSharedFilterValues,
  mergeSharedFilters,
  persistPendingSharedFilters,
  readFiltersFromCurrentUrl,
  readPendingSharedFilters,
} from '../utils/filterShare.js';
import { buildSheetMetaMap, SHEET_COLOR_PALETTE } from '../utils/sheetColors.js';

const COLOR_PALETTE = [
  '#5b8def',
  '#61b37a',
  '#d6a85f',
  '#d46a6a',
  '#8b78d8',
  '#63a9b8',
  '#d18a5a',
  '#6d7edb',
];

const PICK_SLOT_LABEL_ORDER = ['pick_S1,2', 'pick_S3', 'pick_S4', '未判定'];

const BAN_SCOPE_LABELS = {
  gban12_ban12: 'Gban_S1〜12＋ban_S1,ban_S2',
  ban3: 'ban_S3',
  ban4: 'ban_S4',
};

const HUNTER_BAN_SCOPE_LABELS = {
  gbanh: 'Gban_H1〜3',
  banh: 'ban_H1〜3',
};

const PICK_SLOT_COLOR_BY_LABEL = {
  'pick_S1,2': '#5b8def',
  pick_S3: '#61b37a',
  pick_S4: '#d6a85f',
  未判定: '#9ca3af',
};

const CHARACTER_MEMO_STORAGE_KEY = 'pickEscapeViewer.characterMemos.v1';

function appendTotalSectionSafe(sections) {
  const safeSections = Array.isArray(sections) ? sections : [];
  if (!safeSections.length) return safeSections;

  const PERSONA_LABELS = ['右上', '左右', '左上', '右下', '左下', '上下'];

  const buildPersonaSummary = (personaCountMap, totalPickCount) =>
    PERSONA_LABELS.map((label, orderIndex) => {
      const count = personaCountMap.get(label) ?? 0;
      return {
        label,
        count,
        orderIndex,
        percent: totalPickCount > 0 ? (count / totalPickCount) * 100 : 0,
        percentText: totalPickCount > 0 ? `${((count / totalPickCount) * 100).toFixed(0)}%` : '0%',
      };
    })
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count || a.orderIndex - b.orderIndex)
      .slice(0, 2)
      .map(({ label, count, percent, percentText }) => ({
        label,
        count,
        percent,
        percentText,
      }));

  const rowMap = new Map();
  const totalMatchKeySet = new Set();

  for (const section of safeSections) {
    const sectionMatchKeys = Array.isArray(section?.matchKeys)
      ? section.matchKeys.filter(Boolean)
      : [];

    for (const matchKey of sectionMatchKeys) {
      totalMatchKeySet.add(matchKey);
    }

    for (const row of section?.rows ?? []) {
      const key = String(row?.characterName ?? '');
      if (!key) continue;

      const current = rowMap.get(key) ?? {
        characterName: row.characterName,
        totalPickCount: 0,
        pickableMatchCount: 0,
        barSegmentMap: new Map(),
        escapeWeightedSum: 0,
        escapeSampleCount: 0,
        personaCountMap: new Map(),
      };

      current.totalPickCount += Number(row?.totalPickCount ?? 0);
      current.pickableMatchCount += Number(row?.pickableMatchCount ?? section.matchCount ?? 0);

      for (const segment of row?.barSegments ?? []) {
        const label = String(segment?.label ?? '');
        if (!label) continue;

        const prev = current.barSegmentMap.get(label) ?? 0;
        current.barSegmentMap.set(label, prev + Number(segment?.value ?? 0));
      }

      for (const persona of row?.personaSummary ?? []) {
        const label = String(persona?.label ?? '');
        if (!label) continue;
        const prev = current.personaCountMap.get(label) ?? 0;
        current.personaCountMap.set(label, prev + Number(persona?.count ?? 0));
      }

      const sampleCount = Number(row?.escapeSampleCount ?? 0);
      const averageEscape = Number(row?.averageEscape);

      if (Number.isFinite(averageEscape) && sampleCount > 0) {
        current.escapeWeightedSum += averageEscape * sampleCount;
        current.escapeSampleCount += sampleCount;
      }

      rowMap.set(key, current);
    }
  }

  const totalRows = Array.from(rowMap.values())
    .map((item) => ({
      characterName: item.characterName,
      totalPickCount: item.totalPickCount,
      pickableMatchCount: item.pickableMatchCount,
      barSegments: Array.from(item.barSegmentMap.entries()).map(([label, value]) => ({
        label,
        value,
      })),
      averageEscape:
        item.escapeSampleCount > 0
          ? item.escapeWeightedSum / item.escapeSampleCount
          : null,
      escapeSampleCount: item.escapeSampleCount,
      personaSummary: buildPersonaSummary(item.personaCountMap, item.totalPickCount),
    }))
    .sort((a, b) => {
      const aDenominator = a.pickableMatchCount ?? 0;
      const bDenominator = b.pickableMatchCount ?? 0;
      const aRate = aDenominator > 0 ? (a.totalPickCount ?? 0) / aDenominator : -Infinity;
      const bRate = bDenominator > 0 ? (b.totalPickCount ?? 0) / bDenominator : -Infinity;
      const rateDiff = bRate - aRate;
      if (rateDiff !== 0) return rateDiff;

      const pickDiff = (b.totalPickCount ?? 0) - (a.totalPickCount ?? 0);
      if (pickDiff !== 0) return pickDiff;

      const escapeDiff = (b.averageEscape ?? -Infinity) - (a.averageEscape ?? -Infinity);
      if (escapeDiff !== 0) return escapeDiff;

      return String(a.characterName ?? '').localeCompare(String(b.characterName ?? ''), 'ja');
    });

  return [
    ...safeSections,
    {
      sectionKey: 'total',
      sectionTitle: '合計',
      matchCount: totalMatchKeySet.size,
      matchKeys: Array.from(totalMatchKeySet),
      rows: totalRows,
    },
  ];
}

function buildNormalLabelOrder(sections, filters) {
  if (filters.viewMode === 'player') {
    return ['1', '2', '3', '延45'];
  }

  const selectedPlayers = Array.isArray(filters.selectedPlayers)
    ? filters.selectedPlayers.filter(Boolean)
    : [];

  if (selectedPlayers.length > 0) {
    return selectedPlayers;
  }

  const labelTotals = new Map();

  for (const section of sections ?? []) {
    for (const row of section?.rows ?? []) {
      for (const segment of row?.barSegments ?? []) {
        const label = String(segment?.label ?? '');
        if (!label) continue;
        const prev = labelTotals.get(label) ?? 0;
        labelTotals.set(label, prev + Number(segment?.value ?? 0));
      }
    }
  }

  return Array.from(labelTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label]) => label);
}

function buildSheetLabelOrder(sections, filters, availableSheets) {
  const segmentLabels = new Set();

  for (const section of sections ?? []) {
    for (const row of section?.rows ?? []) {
      for (const segment of row?.barSegments ?? []) {
        const label = String(segment?.label ?? '');
        if (label) segmentLabels.add(label);
      }
    }
  }

  const selectedSet = new Set(filters.selectedSheetKeys ?? []);
  const baseOrder = (availableSheets ?? [])
    .map((sheet) => sheet.key)
    .filter((key) => (selectedSet.size ? selectedSet.has(key) : true));

  return baseOrder.filter((key) => segmentLabels.has(key));
}

function buildPickSlotLabelOrder(sections) {
  const segmentLabels = new Set();

  for (const section of sections ?? []) {
    for (const row of section?.rows ?? []) {
      for (const segment of row?.barSegments ?? []) {
        const label = String(segment?.label ?? '');
        if (label) segmentLabels.add(label);
      }
    }
  }

  return PICK_SLOT_LABEL_ORDER.filter((label) => segmentLabels.has(label));
}

function buildSharedLabelOrder(sections, filters, availableSheets) {
  if (filters.colorMode === 'sheet') {
    return buildSheetLabelOrder(sections, filters, availableSheets);
  }

  if (filters.colorMode === 'pickSlot') {
    return buildPickSlotLabelOrder(sections);
  }

  return buildNormalLabelOrder(sections, filters);
}

function buildSharedColorByLabel(labelOrder, filters, availableSheets) {
  if (filters.colorMode === 'sheet') {
    const sheetIndexMap = new Map(
      (availableSheets ?? []).map((sheet, index) => [sheet.key, index])
    );

    return Object.fromEntries(
      labelOrder.map((label, index) => {
        const paletteIndex = sheetIndexMap.has(label)
          ? sheetIndexMap.get(label)
          : index;

        return [label, SHEET_COLOR_PALETTE[paletteIndex % SHEET_COLOR_PALETTE.length]];
      })
    );
  }

  if (filters.colorMode === 'pickSlot') {
    return Object.fromEntries(
      labelOrder.map((label) => [label, PICK_SLOT_COLOR_BY_LABEL[label] ?? '#9ca3af'])
    );
  }

  return Object.fromEntries(
    labelOrder.map((label, index) => [
      label,
      COLOR_PALETTE[index % COLOR_PALETTE.length],
    ])
  );
}

function remapSectionLabels(sections, labelOrder) {
  const orderMap = new Map(labelOrder.map((label, index) => [label, index]));

  return (sections ?? []).map((section) => ({
    ...section,
    rows: (section?.rows ?? []).map((row) => ({
      ...row,
      barSegments: [...(row?.barSegments ?? [])].sort(
        (a, b) => (orderMap.get(a?.label) ?? Number.MAX_SAFE_INTEGER) - (orderMap.get(b?.label) ?? Number.MAX_SAFE_INTEGER)
      ),
    })),
  }));
}

function buildDisplayLabelMap(labelOrder, filters, availableSheets) {
  if (filters.colorMode === 'pickSlot') {
    return Object.fromEntries(
      labelOrder.map((label) => [
        label,
        label === 'pick_S1,2' ? 'pick_S1・2' : label,
      ])
    );
  }

  if (filters.colorMode !== 'sheet') {
    return Object.fromEntries(labelOrder.map((label) => [label, label]));
  }

  const sheetMetaMap = buildSheetMetaMap(availableSheets);
  return Object.fromEntries(
    labelOrder.map((label) => [label, sheetMetaMap.get(label)?.label ?? label])
  );
}

function sanitizeFileNamePart(value) {
  return String(value ?? '')
    .trim()
    .replace(/[\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_');
}

function buildPdfFileName(filters) {
  const parts = ['pick_escape_view'];

  if (filters.viewMode === 'player') {
    parts.push('player');
  } else {
    parts.push('r');
  }

  parts.push(
    filters.colorMode === 'sheet'
      ? 'sheetcolor'
      : filters.colorMode === 'pickSlot'
        ? 'pickslotcolor'
        : 'normalcolor'
  );

  if (filters.targetMode) {
    parts.push(filters.targetMode);
  }

  if (filters.selectedTeam) {
    parts.push(filters.selectedTeam);
  }

  if (filters.selectedPlayers?.length) {
    parts.push(`players${filters.selectedPlayers.length}`);
  }

  if (filters.selectedSheetKeys?.length) {
    parts.push(`sheets${filters.selectedSheetKeys.length}`);
  }

  return `${parts.join('_')}.pdf`.replace(/[\\/:*?"<>|]/g, '_');
}

function buildPngZipFileName(filters) {
  const pdfName = buildPdfFileName(filters).replace(/\.pdf$/i, '');
  return `${pdfName}_a4_png.zip`;
}

function formatPdfTimestamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function getSectionCharacterRecords(records, section, characterName) {
  const matchKeySet = new Set(section?.matchKeys ?? []);

  return (records ?? []).filter((record) => {
    if (record.characterName !== characterName) return false;
    if (matchKeySet.size && !matchKeySet.has(record.matchKey)) return false;
    return true;
  });
}

function buildPdfHeaderLines(filters, availableSheets) {
  const sheetMetaMap = buildSheetMetaMap(availableSheets);

  const sourceText =
    filters.sourceIds?.length === 2
      ? '大会 / 交流戦等'
      : filters.sourceIds?.includes('tournament')
        ? '大会'
        : filters.sourceIds?.includes('custom')
          ? '交流戦等'
          : '未選択';

  const viewModeText = filters.viewMode === 'player' ? '選手ごと' : 'Rごと';
  const colorModeText = filters.colorMode === 'sheet' ? 'シート' : filters.colorMode === 'pickSlot' ? 'pick欄' : '通常';
  const targetModeText = filters.targetMode === 'player' ? '指定選手' : '指定チーム';
  const targetValueText =
    filters.targetMode === 'player'
      ? filters.selectedPlayers?.length
        ? filters.selectedPlayers.join(', ')
        : '未選択'
      : filters.selectedTeam || '未選択';

  const sheetLabels = (filters.selectedSheetKeys ?? [])
    .map((key) => sheetMetaMap.get(key)?.label ?? key)
    .filter(Boolean);

  const sheetText = sheetLabels.length ? sheetLabels.join(', ') : '全シート';
  const banScopeLabels = (filters.selectedBanScopes ?? [])
    .map((key) => BAN_SCOPE_LABELS[key] ?? key)
    .filter(Boolean);

  const banConditionText = filters.selectedBanCharacters?.length
    ? filters.selectedBanCharacters.join(' AND ')
    : 'なし';
  const banScopeText = banScopeLabels.length ? banScopeLabels.join(' / ') : 'なし';
  const hunterBanScopeLabels = (filters.selectedHunterBanScopes ?? [])
    .map((key) => HUNTER_BAN_SCOPE_LABELS[key] ?? key)
    .filter(Boolean);
  const hunterBanConditionText = filters.selectedHunterBanCharacters?.length
    ? filters.selectedHunterBanCharacters.join(' AND ')
    : 'なし';
  const hunterBanScopeText = hunterBanScopeLabels.length ? hunterBanScopeLabels.join(' / ') : 'なし';
  const pickM1ConditionText = filters.selectedPickM1Values?.length
    ? filters.selectedPickM1Values.join(' / ')
    : 'なし';

  return [
    `出力日時: ${formatPdfTimestamp()}`,
    `表示: ${viewModeText} / 色分け: ${colorModeText} / データソース: ${sourceText}`,
    `集計対象: ${targetModeText} / 条件: ${targetValueText}`,
    `対象シート: ${sheetText}`,
    `ban枠: ${banScopeText}`,
    `banキャラ条件: ${banConditionText}`,
    `H ban枠: ${hunterBanScopeText}`,
    `H banキャラ条件: ${hunterBanConditionText}`,
    `pick_M1条件: ${pickM1ConditionText}`, 
  ];
}



const PNG_EXPORT_A4_WIDTH = 1414;
const PNG_EXPORT_A4_HEIGHT = 2000;
const PNG_EXPORT_A4_PADDING = 28;

function waitForImagesToRender(root, timeoutMs = 6000) {
  const images = Array.from(root.querySelectorAll('img'));
  if (!images.length) return Promise.resolve();

  return Promise.race([
    Promise.all(
      images.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      })
    ),
    new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

function createPngExportHost() {
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-20000px';
  host.style.top = '0';
  host.style.width = `${PNG_EXPORT_A4_WIDTH}px`;
  host.style.pointerEvents = 'none';
  host.style.opacity = '0';
  host.style.zIndex = '-1';
  document.body.appendChild(host);
  return host;
}

function createA4PortraitPage(sectionTitle, globalPageIndex, continued = false) {
  const page = document.createElement('div');
  page.style.width = `${PNG_EXPORT_A4_WIDTH}px`;
  page.style.height = `${PNG_EXPORT_A4_HEIGHT}px`;
  page.style.boxSizing = 'border-box';
  page.style.background = '#ffffff';
  page.style.padding = `${PNG_EXPORT_A4_PADDING}px`;
  page.style.display = 'flex';
  page.style.flexDirection = 'column';
  page.style.gap = '14px';
  page.style.overflow = 'hidden';

  const topMeta = document.createElement('div');
  topMeta.style.display = 'flex';
  topMeta.style.justifyContent = 'space-between';
  topMeta.style.alignItems = 'flex-end';
  topMeta.style.borderBottom = '1px solid #e5e7eb';
  topMeta.style.paddingBottom = '10px';

  const leftMeta = document.createElement('div');
  const title = document.createElement('div');
  title.textContent = continued ? `${sectionTitle}（続き）` : sectionTitle;
  title.style.fontSize = '28px';
  title.style.fontWeight = '700';
  title.style.color = '#111827';
  const sub = document.createElement('div');
  sub.textContent = 'PNG出力 / A4縦比率';
  sub.style.fontSize = '14px';
  sub.style.color = '#6b7280';
  leftMeta.appendChild(title);
  leftMeta.appendChild(sub);

  const rightMeta = document.createElement('div');
  rightMeta.textContent = `${globalPageIndex}枚目`;
  rightMeta.style.fontSize = '14px';
  rightMeta.style.color = '#6b7280';

  topMeta.appendChild(leftMeta);
  topMeta.appendChild(rightMeta);
  page.appendChild(topMeta);

  return page;
}

function cloneSectionHeaderForPage(sectionEl, continued = false) {
  const originalHeader = sectionEl.querySelector('.section-header');
  if (!originalHeader) return null;
  const headerClone = originalHeader.cloneNode(true);
  const title = headerClone.querySelector('h3');
  if (title && continued) {
    title.textContent = `${title.textContent}（続き）`;
  }
  return headerClone;
}

async function renderNodeToPngBlob(element) {
  await waitForImagesToRender(element);
  const blob = await htmlToImage.toBlob(element, {
    pixelRatio: 1.5,
    backgroundColor: '#ffffff',
    cacheBust: true,
  });
  if (!blob) {
    throw new Error('PNG Blob の生成に失敗しました。');
  }
  return blob;
}

async function buildUniformPngPages(sourceRoot) {
  const sectionElements = Array.from(sourceRoot.querySelectorAll('[data-pdf-section="true"]'));
  const pageFiles = [];
  const exportHost = createPngExportHost();

  try {
    let globalPageIndex = 0;

    for (const sectionEl of sectionElements) {
      const sectionTitle =
        sectionEl.getAttribute('data-section-title') ||
        sectionEl.querySelector('h3')?.textContent ||
        'section';

      const rowNodes = Array.from(sectionEl.querySelectorAll('[data-pdf-row="true"]'));
      if (!rowNodes.length) continue;

      let rowIndex = 0;
      let sectionPageIndex = 0;

      while (rowIndex < rowNodes.length) {
        globalPageIndex += 1;
        sectionPageIndex += 1;

        const page = createA4PortraitPage(sectionTitle, globalPageIndex, sectionPageIndex > 1);
        const sectionCard = document.createElement('section');
        sectionCard.className = 'card section-card';
        sectionCard.style.margin = '0';
        sectionCard.style.flex = '1 1 auto';
        sectionCard.style.minHeight = '0';
        sectionCard.style.display = 'flex';
        sectionCard.style.flexDirection = 'column';

        const headerClone = cloneSectionHeaderForPage(sectionEl, sectionPageIndex > 1);
        if (headerClone) {
          sectionCard.appendChild(headerClone);
        }

        const rowList = document.createElement('div');
        rowList.className = 'row-list';
        rowList.style.flex = '1 1 auto';
        rowList.style.minHeight = '0';
        rowList.style.overflow = 'visible';
        sectionCard.appendChild(rowList);
        page.appendChild(sectionCard);
        exportHost.appendChild(page);

        let addedRows = 0;
        while (rowIndex < rowNodes.length) {
          const rowClone = rowNodes[rowIndex].cloneNode(true);
          rowList.appendChild(rowClone);

          const overflows = page.scrollHeight > PNG_EXPORT_A4_HEIGHT + 1;
          if (overflows && addedRows > 0) {
            rowList.removeChild(rowClone);
            break;
          }

          rowIndex += 1;
          addedRows += 1;

          if (overflows && addedRows === 1) {
            break;
          }
        }

        const blob = await renderNodeToPngBlob(page);
        const fileName = `${String(globalPageIndex).padStart(2, '0')}_${sanitizeFileNamePart(sectionTitle)}_${String(sectionPageIndex).padStart(2, '0')}.png`;
        pageFiles.push({ fileName, blob });
        exportHost.removeChild(page);
      }
    }
  } finally {
    exportHost.remove();
  }

  return pageFiles;
}

export default function PickEscapeViewPage({
  appData,
  availablePlayers,
  availableTeams,
  availableBanCharacters,
  availableHunterBanCharacters,
  availablePickM1Values,
}) {
  const [filters, setFilters] = useState(createDefaultFilters());
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingPngZip, setIsExportingPngZip] = useState(false);
  const [selectedPersonaTarget, setSelectedPersonaTarget] = useState(null);
  const [shareStatus, setShareStatus] = useState('');
  const [shareWarning, setShareWarning] = useState('');
  const [pendingSharedFilters, setPendingSharedFilters] = useState(null);
  const [characterMemoByKey, setCharacterMemoByKey] = useState({});
  const pdfContainerRef = useRef(null);

  const availableSheets = useMemo(() => {
    return Object.entries(appData.datasets).flatMap(([sourceId, dataset]) =>
      (dataset?.parsedSheets ?? []).map((sheet) => ({
        key: `${sourceId}::${sheet.sheetName}`,
        sourceId,
        sheetName: sheet.sheetName,
      }))
    );
  }, [appData.datasets]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CHARACTER_MEMO_STORAGE_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        setCharacterMemoByKey(parsed);
      }
    } catch (error) {
      console.error(error);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHARACTER_MEMO_STORAGE_KEY,
        JSON.stringify(characterMemoByKey)
      );
    } catch (error) {
      console.error(error);
    }
  }, [characterMemoByKey]);

  useEffect(() => {
    try {
      const sharedFromUrl = readFiltersFromCurrentUrl();
      const sharedFromSession = sharedFromUrl ?? readPendingSharedFilters();

      if (!sharedFromSession) return;

      persistPendingSharedFilters(sharedFromSession);
      setPendingSharedFilters(sharedFromSession);
      setFilters(mergeSharedFilters(createDefaultFilters(), sharedFromSession));
      setShareStatus(
        appData.normalizedRecords.length
          ? '共有リンクの条件を適用しました。'
          : '共有リンクの条件を検出しました。Excelを読み込んだあと、ビュー画面で条件が再現されます。'
      );
    } catch (error) {
      console.error(error);
      setShareWarning('共有リンクの条件を読み込めませんでした。URLが破損している可能性があります。');
    }
  }, []);

  useEffect(() => {
    if (!pendingSharedFilters || !appData.normalizedRecords.length) return;

    setFilters(mergeSharedFilters(createDefaultFilters(), pendingSharedFilters));
    clearPendingSharedFilters();
    setPendingSharedFilters(null);
    setShareStatus('共有リンクの条件を適用しました。');
  }, [appData.normalizedRecords.length, pendingSharedFilters]);

  const filteredRecords = useMemo(() => {
    return filterRecords(appData.normalizedRecords, filters);
  }, [appData.normalizedRecords, filters]);

  const viewData = useMemo(() => {
    const aggregated =
      filters.viewMode === 'r'
        ? aggregateRView(filteredRecords, filters)
        : aggregatePlayerView(filteredRecords, filters);

    const baseViewData = buildPickEscapeViewModel(aggregated, filters);
    const safeSections = appendTotalSectionSafe(baseViewData?.sections ?? []);

    const sharedLabelOrder = buildSharedLabelOrder(safeSections, filters, availableSheets);
    const normalizedSections = remapSectionLabels(safeSections, sharedLabelOrder);
    const sharedColorByLabel = buildSharedColorByLabel(sharedLabelOrder, filters, availableSheets);
    const displayLabelByKey = buildDisplayLabelMap(sharedLabelOrder, filters, availableSheets);

    return {
      ...(baseViewData ?? {}),
      sections: normalizedSections,
      sharedLabelOrder,
      sharedColorByLabel,
      displayLabelByKey,
    };
  }, [filteredRecords, filters, availableSheets]);

  const selectedPersonaRecords = useMemo(() => {
    if (!selectedPersonaTarget) return [];
    return getSectionCharacterRecords(
      filteredRecords,
      selectedPersonaTarget.section,
      selectedPersonaTarget.characterName
    );
  }, [filteredRecords, selectedPersonaTarget]);

  const missingSharedFilterMessages = useMemo(() => {
    if (!appData.normalizedRecords.length) return [];

    return describeMissingSharedFilterValues(filters, {
      availableSheets,
      availablePlayers,
      availableTeams,
      availableBanCharacters,
      availableHunterBanCharacters,
      availablePickM1Values,
    });
  }, [
    appData.normalizedRecords.length,
    filters,
    availableSheets,
    availablePlayers,
    availableTeams,
    availableBanCharacters,
    availableHunterBanCharacters,
    availablePickM1Values,
  ]);

  const updateCharacterMemo = (memoKey, nextMemo) => {
    setCharacterMemoByKey((prev) => {
      const updated = { ...prev };
      const cleanMemo = String(nextMemo ?? '').trim();

      if (cleanMemo) {
        updated[memoKey] = cleanMemo;
      } else {
        delete updated[memoKey];
      }

      return updated;
    });
  };

  const createSharedFilterLink = async () => {
    try {
      const url = buildSharedFilterUrl(filters);

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareStatus('現在の条件を共有リンクとしてコピーしました。相手は同じExcelを読み込むと条件を再現できます。');
      } else {
        window.prompt('共有リンクをコピーしてください', url);
        setShareStatus('共有リンクを作成しました。');
      }
      setShareWarning('');
    } catch (error) {
      console.error(error);
      setShareWarning('共有リンクの作成に失敗しました。');
    }
  };

  const exportCurrentViewToPngZip = async () => {
    if (!pdfContainerRef.current) return;

    try {
      setIsExportingPngZip(true);

      const pageFiles = await buildUniformPngPages(pdfContainerRef.current);

      if (!pageFiles.length) {
        alert('出力対象のセクションがありません。');
        return;
      }

      const zip = new JSZip();
      for (const pageFile of pageFiles) {
        zip.file(pageFile.fileName, pageFile.blob);
      }

      const zipBlob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      const downloadUrl = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = buildPngZipFileName(filters);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : String(error);
      alert(`PNG ZIP保存に失敗しました。コンソールを確認してください。
${message}`);
    } finally {
      setIsExportingPngZip(false);
    }
  };

  const exportCurrentViewToPdf = async () => {
    if (!pdfContainerRef.current) return;

    try {
      setIsExportingPdf(true);

      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const marginX = 10;
      const marginTop = 10;
      const marginBottom = 10;
      const contentWidth = pageWidth - marginX * 2;
      const headerLines = buildPdfHeaderLines(filters, availableSheets);
      const headerLineHeight = 4.8;
      const headerGap = 4;
      const headerHeight = headerLines.length * headerLineHeight + headerGap;
      const pageTopY = marginTop + headerHeight;
      const pageBottomY = pageHeight - marginBottom;

      let cursorY = pageTopY;
      let isFirstPage = true;
      let pageNumber = 0;

      const renderElementToPng = async (element) => {
        return htmlToImage.toPng(element, {
          pixelRatio: 2,
          backgroundColor: '#ffffff',
        });
      };

      const calcElementHeightMm = (element) => {
        const widthPx = element.offsetWidth || 1;
        const heightPx = element.offsetHeight || 1;
        return (heightPx / widthPx) * contentWidth;
      };

      const addImageElement = async (element, x, y) => {
        const dataUrl = await renderElementToPng(element);
        const heightMm = calcElementHeightMm(element);

        pdf.addImage(dataUrl, 'PNG', x, y, contentWidth, heightMm);
        return heightMm;
      };

      const drawPageHeader = async () => {
        pageNumber += 1;

        const pxPerMm = 96 / 25.4;
        const canvasWidth = Math.max(1200, Math.round(contentWidth * pxPerMm * 2));
        const canvasHeight = 190;
        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('PDFヘッダー描画用のcanvas取得に失敗しました。');
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        const scale = canvasWidth / 1200;
        const leftX = 16 * scale;
        const rightX = canvasWidth - 16 * scale;
        const topY = 28 * scale;
        const lineGap = 28 * scale;
        const bottomRuleY = 162 * scale;

        ctx.fillStyle = '#111827';
        ctx.textBaseline = 'top';
        ctx.font = `${Math.round(18 * scale)}px "Yu Gothic", "Hiragino Kaku Gothic ProN", Meiryo, sans-serif`;

        headerLines.forEach((line, index) => {
          ctx.fillText(line, leftX, topY + lineGap * index);
        });

        ctx.textAlign = 'right';
        ctx.font = `${Math.round(17 * scale)}px "Yu Gothic", "Hiragino Kaku Gothic ProN", Meiryo, sans-serif`;
        ctx.fillText(`Page ${pageNumber}`, rightX, topY);
        ctx.textAlign = 'left';

        ctx.strokeStyle = '#6b7280';
        ctx.lineWidth = Math.max(1, 1.5 * scale);
        ctx.beginPath();
        ctx.moveTo(leftX, bottomRuleY);
        ctx.lineTo(rightX, bottomRuleY);
        ctx.stroke();

        const dataUrl = canvas.toDataURL('image/png');
        const heightMm = 18;
        pdf.addImage(dataUrl, 'PNG', marginX, marginTop, contentWidth, heightMm);
      };

      const addNewPage = async () => {
        if (!isFirstPage) {
          pdf.addPage();
        }
        isFirstPage = false;
        cursorY = pageTopY;
        await drawPageHeader();
      };

      const sectionElements = Array.from(
        pdfContainerRef.current.querySelectorAll('[data-pdf-section="true"]')
      );

      await addNewPage();

      for (const sectionEl of sectionElements) {
        const sectionHeaderEl = sectionEl.querySelector('.section-header');
        const rowElements = Array.from(
          sectionEl.querySelectorAll('[data-pdf-row="true"]')
        );

        if (sectionHeaderEl) {
          const headerHeightMm = calcElementHeightMm(sectionHeaderEl);

          if (cursorY + headerHeightMm > pageBottomY) {
            await addNewPage();
          }

          const usedHeight = await addImageElement(sectionHeaderEl, marginX, cursorY);
          cursorY += usedHeight + 3;
        }

        for (const rowEl of rowElements) {
          const rowHeightMm = calcElementHeightMm(rowEl);

          if (cursorY + rowHeightMm > pageBottomY) {
            await addNewPage();

            if (sectionHeaderEl) {
              const repeatedHeaderHeight = calcElementHeightMm(sectionHeaderEl);
              if (cursorY + repeatedHeaderHeight <= pageBottomY) {
                const usedHeight = await addImageElement(sectionHeaderEl, marginX, cursorY);
                cursorY += usedHeight + 3;
              }
            }
          }

          const usedHeight = await addImageElement(rowEl, marginX, cursorY);
          cursorY += usedHeight + 2;
        }

        cursorY += 4;
      }

      pdf.save(buildPdfFileName(filters));
    } catch (error) {
      console.error(error);
      alert('PDF保存に失敗しました。コンソールを確認してください。');
    } finally {
      setIsExportingPdf(false);
    }
  };

  if (!appData.normalizedRecords.length) {
    return (
      <section className="card">
        <h2>ビュー</h2>
        <p>先にデータ管理画面で Excel を読み込んでください。</p>
        {shareStatus ? <div className="share-status-box">{shareStatus}</div> : null}
        {shareWarning ? <div className="error-box">{shareWarning}</div> : null}
      </section>
    );
  }

  return (
    <div className="viewer-page">
      <FilterPanel
        filters={filters}
        setFilters={setFilters}
        availableSheets={availableSheets}
        availablePlayers={availablePlayers}
        availableTeams={availableTeams}
        availableBanCharacters={availableBanCharacters}
        availableHunterBanCharacters={availableHunterBanCharacters}
        availablePickM1Values={availablePickM1Values}
      />

      <div className="viewer-content">
        <div className="pdf-toolbar">
          <button
            type="button"
            className="share-link-button"
            onClick={createSharedFilterLink}
          >
            共有リンクを作成
          </button>
          <button
            type="button"
            className="pdf-export-button"
            onClick={exportCurrentViewToPngZip}
            disabled={isExportingPngZip || isExportingPdf}
          >
            {isExportingPngZip ? 'PNG ZIP保存中...' : '横長PNGをZIP出力'}
          </button>
          <button
            type="button"
            className="pdf-export-button"
            onClick={exportCurrentViewToPdf}
            disabled={isExportingPdf || isExportingPngZip}
          >
            {isExportingPdf ? 'PDF保存中...' : 'このビューをPDF保存'}
          </button>
        </div>

        {shareStatus ? <div className="share-status-box">{shareStatus}</div> : null}
        {shareWarning ? <div className="error-box">{shareWarning}</div> : null}
        {missingSharedFilterMessages.length > 0 ? (
          <div className="warning">
            <strong>共有条件の一部が現在のデータ候補に存在しません。</strong>
            <ul className="compact-warning-list">
              {missingSharedFilterMessages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div ref={pdfContainerRef}>
          {viewData.sections.length ? (
            viewData.sections.map((section) => (
              <SectionCard
                key={section.sectionKey}
                section={section}
                viewMode={filters.viewMode}
                sharedLabelOrder={viewData.sharedLabelOrder}
                sharedColorByLabel={viewData.sharedColorByLabel}
                displayLabelByKey={viewData.displayLabelByKey}
                onCharacterClick={setSelectedPersonaTarget}
                memoByKey={characterMemoByKey}
                onMemoChange={updateCharacterMemo}
              />
            ))
          ) : (
            <section className="card">
              <h2>該当データなし</h2>
              <p>シート選択または条件を見直してください。</p>
            </section>
          )}
        </div>
      </div>

      {selectedPersonaTarget && (
        <SurvivorPersonaModal
          characterName={selectedPersonaTarget.characterName}
          sectionTitle={selectedPersonaTarget.section?.sectionTitle ?? ''}
          records={selectedPersonaRecords}
          onClose={() => setSelectedPersonaTarget(null)}
        />
      )}
    </div>
  );
}
