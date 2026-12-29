const FIELDS = {
  organization: '운영기관명',
  name: '상품명',
  grade: '성적기준',
  income: '소득기준',
  support: '지원내역',
  qualification: '특정자격',
  region: '지역거주',
  url: '홈페이지',
  start: '모집시작일',
  end: '모집종료일',
  university: '대학구분',
};

const EXCLUDED = ['박신양FUN장학회'];

export function decode(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer).replace(/^\uFEFF/, '');
  } catch {
    return new TextDecoder('euc-kr').decode(buffer);
  }
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  const [header, ...body] = rows;
  if (!header) return [];
  return body.map((values) => Object.fromEntries(header.map((key, i) => [key.trim(), values[i] ?? ''])));
}

function pick(record, prefix) {
  const key = Object.keys(record).find((k) => k.replace(/\s/g, '').startsWith(prefix));
  return key ? String(record[key] ?? '').trim() : '';
}

function toText(value) {
  const cleaned = value
    .replace(/※\s*자세한 사항은[^○※]*(?:홈페이지|첨부파일)\s*참고/g, '')
    .replace(/※\s*기관확인필요/g, '')
    .trim();
  return cleaned === '해당없음' ? '' : cleaned;
}

const TEXT_KEYS = ['university', 'grade', 'income', 'support', 'qualification', 'region'];

function toDate(value) {
  const match = value.match(/^(\d{4})\D?(\d{1,2})\D?(\d{1,2})/);
  return match ? `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}` : '';
}

function toUrl(value) {
  const url = (value.split(/\s/)[0] ?? '').replace(/\.do(?=[A-Za-z]\w*=)/, '.do?');
  if (/^https?:\/\//i.test(url)) return url;
  return /^www\./i.test(url) ? `https://${url}` : '';
}

export function convert(records, today) {
  if (records.length > 0 && (!pick(records[0], FIELDS.name) && !pick(records[0], FIELDS.organization))) {
    throw new Error('열 이름을 찾지 못했어요. 원본 파일 형식을 확인해 주세요.');
  }
  return records
    .filter((record) => pick(record, '상품구분') !== '학자금')
    .map((record) => {
      const item = Object.fromEntries(Object.entries(FIELDS).map(([key, column]) => [key, pick(record, column)]));
      for (const key of TEXT_KEYS) item[key] = toText(item[key]);
      return { ...item, start: toDate(item.start), end: toDate(item.end), url: toUrl(item.url) };
    })
    .filter((item) => item.name && item.end >= today && !EXCLUDED.includes(item.organization.replace(/\s/g, '')))
    .sort(byEnd);
}

const byEnd = (a, b) => a.end.localeCompare(b.end) || a.name.localeCompare(b.name, 'ko');

export function merge(items, extra, today) {
  const keyOf = (item) => `${item.organization}|${item.name}`.replace(/\s/g, '');
  const picked = extra.filter((item) => item.end >= today);
  const keys = new Set(picked.map(keyOf));
  return [...items.filter((item) => !keys.has(keyOf(item))), ...picked].sort(byEnd);
}
