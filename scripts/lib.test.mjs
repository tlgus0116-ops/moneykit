import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { convert, merge, parseCsv } from './lib.mjs';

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

test('대출 상품은 빼고 물음표가 빠진 링크는 고친다', () => {
  const base = { 모집종료일: '2027-01-31' };
  const items = convert(
    [
      { ...base, 상품명: '대출', 상품구분: '학자금', '홈페이지 주소': '' },
      { ...base, 상품명: '장학', 상품구분: '장학금', '홈페이지 주소': 'https://a.kr/x.dopg=1&n=2' },
      { ...base, 상품명: '정상', 상품구분: '장학금', '홈페이지 주소': 'https://a.kr/index.do' },
    ],
    '2027-01-01',
  );
  assert.deepEqual(
    items.map((i) => [i.name, i.url]),
    [
      ['장학', 'https://a.kr/x.do?pg=1&n=2'],
      ['정상', 'https://a.kr/index.do'],
    ],
  );
});

test('모집 예정 파일 형식', () => {
  const list = JSON.parse(readFileSync('data/upcoming.json', 'utf8'));
  for (const item of list) {
    for (const key of ['id', 'name', 'host', 'reward', 'expected', 'last', 'about', 'source']) {
      assert.ok(item[key], `${item.id}: ${key}`);
    }
    assert.ok(Array.isArray(item.prepare) && item.prepare.length > 0, `${item.id}: prepare`);
  }
  assert.equal(new Set(list.map((i) => i.id)).size, list.length);
});

test('빼기로 한 기관은 목록에 넣지 않는다', () => {
  const base = { 상품명: '장학생', 모집종료일: '2027-01-31' };
  const items = convert([{ ...base, 운영기관명: '박신양FUN장학회' }, { ...base, 운영기관명: '가재단' }], '2027-01-01');
  assert.deepEqual(items.map((i) => i.organization), ['가재단']);
});

test('해당없음과 기관확인필요는 비운다', () => {
  const [item] = convert(
    [{ 상품명: '장학', 모집종료일: '2027-01-31', 성적기준: '해당없음', '특정자격 상세내용': '※ 기관확인필요', '지역거주여부 상세내용': '○ 영주시 거주※ 자세한 사항은 첨부파일 또는 홈페이지 참고' }],
    '2027-01-01',
  );
  assert.deepEqual([item.grade, item.qualification, item.region], ['', '', '○ 영주시 거주']);
});

test('직접 고른 장학금은 갱신해도 남고 마감되면 빠진다', () => {
  const item = (organization, name, end) => ({ organization, name, end });
  const items = merge(
    [item('가재단', '장학', '2027-02-28')],
    [item('나재단', '장학', '2027-01-31'), item('다재단', '장학', '2026-12-31'), item('가 재단', '장학', '2027-01-15')],
    '2027-01-01',
  );
  assert.deepEqual(items.map((i) => [i.organization, i.end]), [['가 재단', '2027-01-15'], ['나재단', '2027-01-31']]);
});

test('직접 고른 장학금 파일 형식', () => {
  const list = JSON.parse(readFileSync('data/scholarships.json', 'utf8'));
  for (const item of list) {
    for (const key of ['organization', 'name', 'grade', 'income', 'support', 'qualification', 'region', 'url', 'start', 'end', 'university']) {
      assert.equal(typeof item[key], 'string', `${item.name}: ${key}`);
    }
    assert.ok(item.name && item.organization && item.support, item.name);
    assert.match(item.end, /^\d{4}-\d{2}-\d{2}$/, item.name);
    assert.match(item.url, /^https?:\/\//, item.name);
  }
});
