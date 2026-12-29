import { readdir, readFile, writeFile } from 'node:fs/promises';
import { convert, decode, merge, parseCsv } from './lib.mjs';

const DATASET = '15028252';
const OUTPUT = 'public-data/scholarships.json';
const EXTRA = 'data/scholarships.json';
const SOURCE_DIR = 'data/source';

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function fromApi(key) {
  const docs = await getJson(`https://infuser.odcloud.kr/oas/docs?namespace=${DATASET}/v1`);
  const latest = Object.entries(docs.paths ?? {})
    .map(([path, spec]) => ({ path, version: String(spec.get?.summary ?? '').match(/\d{8}/)?.[0] ?? '' }))
    .sort((a, b) => b.version.localeCompare(a.version))[0];
  if (!latest?.version) throw new Error('API 목록에서 최신 버전을 찾지 못했어요.');

  const records = [];
  for (let page = 1; page <= 20; page += 1) {
    const query = new URLSearchParams({ page: String(page), perPage: '1000', serviceKey: key });
    const body = await getJson(`https://api.odcloud.kr/api${latest.path}?${query}`);
    records.push(...body.data);
    if (body.data.length === 0 || records.length >= body.totalCount) break;
  }
  return { records, version: latest.version };
}

async function fromFile() {
  const files = (await readdir(SOURCE_DIR)).filter((f) => f.toLowerCase().endsWith('.csv'));
  if (files.length === 0) return null;
  const version = (f) => f.match(/\d{8}/)?.[0] ?? '';
  const file = files.sort((a, b) => version(b).localeCompare(version(a)) || b.localeCompare(a))[0];
  const records = parseCsv(decode(await readFile(`${SOURCE_DIR}/${file}`)));
  return { records, version: version(file) };
}

async function load() {
  const file = await fromFile();
  const key = process.env.DATA_GO_KR_KEY;
  if (!key) return file;
  try {
    const api = await fromApi(key);
    return file && file.version > api.version ? file : api;
  } catch (error) {
    console.warn(`::warning::API에서 받지 못했어요: ${error.message}`);
    return file;
  }
}

const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const source = await load();

if (!source) {
  console.warn('::warning::원본이 없어요. data/source에 CSV를 올리거나 DATA_GO_KR_KEY를 등록해 주세요.');
} else {
  const extra = JSON.parse(await readFile(EXTRA, 'utf8'));
  const items = merge(convert(source.records, today), extra, today);
  const next = `${JSON.stringify({ sourceVersion: source.version, items }, null, 1)}\n`;
  const previous = await readFile(OUTPUT, 'utf8').catch(() => '');
  if (next !== previous) await writeFile(OUTPUT, next);
  console.log(`원본 ${source.version || '날짜 없음'}: 모집 중·예정 ${items.length}건`);
}
