const CHARACTER_CUTOFF_RULES = {
  '羊': 'coa8_jp_qualifier',
  'フラバルー': 'coa8_jp_qualifier',
  '弓使い': '2025_ivs',
  '脱出マスター': '2025_autumn_ivl',
  '雑貨商': '2025_autumn_ivl',
  'ビリヤード': 'coa9_jp_qualifier',
  '幻灯師': 'coa9_jp_qualifier',
};

const EVENT_RANK = {
  coa8_jp_qualifier: 10,
  coa8_main: 20,
  '2025_summer_ijl': 30,
  '2025_summer_ivl': 30,
  '2025_ivs': 40,
  '2025_autumn_ijl': 50,
  '2025_autumn_ivl': 50,
  coa9_jp_qualifier: 60,
  coa9_main: 70,
};

function normalizeSourceText(record) {
  return [record?.tournament, record?.sheetName, record?.workbookName]
    .filter(Boolean)
    .map((value) => String(value))
    .join(' ');
}

function getEventKeyFromRecord(record) {
  const text = normalizeSourceText(record);

  if (/COA\s*9|COA9/i.test(text)) {
    if (/本選/.test(text)) return 'coa9_main';
    if (/日本|地区|予選/.test(text)) return 'coa9_jp_qualifier';
    return 'coa9_jp_qualifier';
  }

  if (/COA\s*8|COA8/i.test(text)) {
    if (/本選/.test(text)) return 'coa8_main';
    if (/日本|地区|予選/.test(text)) return 'coa8_jp_qualifier';
    return 'coa8_jp_qualifier';
  }

  if (/2025/.test(text) && /IVS/i.test(text)) return '2025_ivs';

  if (/2025/.test(text) && /夏季/.test(text) && /IVL/i.test(text)) return '2025_summer_ivl';
  if (/2025/.test(text) && /夏季/.test(text) && /IJL/i.test(text)) return '2025_summer_ijl';

  if (/2025/.test(text) && /秋季/.test(text) && /IVL/i.test(text)) return '2025_autumn_ivl';
  if (/2025/.test(text) && /秋季/.test(text) && /IJL/i.test(text)) return '2025_autumn_ijl';

  return null;
}

function getEventRank(record) {
  const key = getEventKeyFromRecord(record);
  return key ? EVENT_RANK[key] : null;
}

export function getCharacterCutoffLabel(characterName) {
  const cutoffKey = CHARACTER_CUTOFF_RULES[characterName];
  if (!cutoffKey) return null;

  switch (cutoffKey) {
    case 'coa8_jp_qualifier':
      return 'COA8日本予選以降';
    case '2025_ivs':
      return '2025IVS以降';
    case '2025_autumn_ivl':
      return '2025秋季IVL以降';
    case 'coa9_jp_qualifier':
      return 'COA9日本予選以降';
    default:
      return null;
  }
}

export function isCharacterWithinAvailablePeriod(record, characterName) {
  const cutoffKey = CHARACTER_CUTOFF_RULES[characterName];
  if (!cutoffKey) return true;

  const cutoffRank = EVENT_RANK[cutoffKey];
  const eventRank = getEventRank(record);

  if (!Number.isFinite(cutoffRank)) return true;
  // 交流戦・外部カスタムなど、公式大会名を判定できないソースは
  // 古い公式大会として誤除外しないよう、対象期間内として扱う。
  if (!Number.isFinite(eventRank)) return record?.sourceId === 'custom';

  return eventRank >= cutoffRank;
}
