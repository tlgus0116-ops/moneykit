import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { convert, parseCsv } from './lib.mjs';

test('CSV의 따옴표, 줄바꿈, 마감 지난 공고 처리', () => {
  const csv = '운영기관명,상품명,지원내역 상세내용,홈페이지 주소,모집시작일,모집종료일\r\n' +
    '가재단,"새 장학금","100만원,\n""생활비""",www.example.org,2027-01-01,2027-01-31\r\n' +
    '나재단,지난 장학금,x,,2026-01-01,2026-02-01\r\n';
  const items = convert(parseCsv(csv), '2026-12-29');
  assert.equal(items.length, 1);
  assert.equal(items[0].support, '100만원,\n"생활비"');
  assert.equal(items[0].url, 'https://www.example.org');
});

test('대외활동 파일 형식', () => {
  const list = JSON.parse(readFileSync('data/activities.json', 'utf8'));
  for (const item of list) {
    for (const key of ['id', 'name', 'host', 'reward', 'requirement', 'period', 'source', 'sourceLabel']) {
      assert.ok(item[key], `${item.id}: ${key}`);
    }
    assert.ok(item.deadline === null || !Number.isNaN(Date.parse(item.deadline)), `${item.id}: deadline`);
  }
  assert.equal(new Set(list.map((i) => i.id)).size, list.length);
});
