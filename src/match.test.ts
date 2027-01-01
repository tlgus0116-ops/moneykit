import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bandFromIncome } from './band';
import { deadlineLabel, expiryDate } from './date';
import { groupBySchool, withoutSchool } from './school';
import { EMPTY_PROFILE, evaluate, isComplete, type Profile } from './match';

const base: Profile = {
  ...EMPTY_PROFILE,
  enrollment: 'enrolled',
  credits: '15',
  gpa: '3.5',
  band: 'na',
};

test('재학생 기준 충족', () => {
  assert.equal(evaluate('national', base).state, 'pass');
  assert.equal(evaluate('work', base).state, 'pass');
  assert.equal(evaluate('housing', base).state, 'fail');
});

test('성적과 학점 경계', () => {
  assert.equal(evaluate('national', { ...base, gpa: '3.0', credits: '12' }).state, 'pass');
  assert.equal(evaluate('national', { ...base, gpa: '2.9' }).state, 'unknown');
  assert.equal(evaluate('national', { ...base, gpa: '2.4' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, credits: '11' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, credits: '9', lastTerm: true }).state, 'pass');
});

test('만점 기준별 입력 범위', () => {
  assert.equal(isComplete({ ...base, scale: '4.5', gpa: '4.4' }), true);
  assert.equal(isComplete({ ...base, scale: '4.3', gpa: '4.4' }), false);
  assert.equal(isComplete({ ...base, scale: '4.0', gpa: '4.1' }), false);
  assert.equal(isComplete({ ...base, scale: '4.0', gpa: '4.0' }), true);
});

test('구간별 예외', () => {
  assert.equal(evaluate('national', { ...base, band: 'basic', gpa: '2.0' }).state, 'pass');
  assert.equal(evaluate('national', { ...base, band: 'ga', gpa: '2.2' }).state, 'unknown');
  assert.equal(evaluate('national', { ...base, band: 'ga', gpa: '1.9' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, band: 'ma' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, band: 'unknown' }).state, 'unknown');
});

test('신입생은 성적 없이 진단', () => {
  const first: Profile = { ...base, enrollment: 'first', credits: '', gpa: '' };
  assert.equal(isComplete(first), true);
  assert.equal(evaluate('national', first).state, 'pass');
  assert.equal(evaluate('work', first).state, 'unknown');
});

test('마감 표시', () => {
  const end = '2027-01-07T18:00:00+09:00';
  assert.equal(deadlineLabel(end, Date.parse('2026-12-29T09:00:00+09:00')), 'D-9');
  assert.equal(deadlineLabel(end, Date.parse('2027-01-07T10:00:00+09:00')), 'D-DAY');
  assert.equal(deadlineLabel(end, Date.parse('2027-01-07T18:00:01+09:00')), '마감');
  assert.equal(expiryDate('2026-12-29', 90), '2027-03-29');
});

test('지원구간 경계', () => {
  assert.equal(bandFromIncome(4_850_920).band, 'ga');
  assert.equal(bandFromIncome(4_850_921).band, 'na');
  assert.equal(bandFromIncome(13_859_770).band, 'da');
  assert.equal(bandFromIncome(20_789_655).band, 'ra');
  assert.equal(bandFromIncome(20_789_656).band, 'ma');
});

test('내 구간 금액', () => {
  assert.equal(evaluate('national', { ...base, band: 'ga' }).amount, '내 구간 최대 300만 원 (한 학기)');
  assert.equal(evaluate('national', { ...base, band: 'ra' }).amount, '내 구간 최대 50만 원 (한 학기)');
  assert.equal(evaluate('national', { ...base, band: 'basic' }).amount, '내 구간 등록금 전액');
  assert.equal(evaluate('national', { ...base, band: 'unknown' }).amount, '학기당 최대 300만 원');
  assert.equal(evaluate('national', { ...base, band: 'ma' }).amount, null);
});

test('대학교별로 묶기', () => {
  const items = ['[연세대] 가', '나', '[건국대] 다', '[연세대] 라', '[모집] 마'].map((name) => ({ name }));
  assert.deepEqual(
    groupBySchool(items, '공통').map((g) => [g.title, g.items.map((i) => withoutSchool(i.name))]),
    [
      ['공통', ['나', '[모집] 마']],
      ['건국대 학생만', ['다']],
      ['연세대 학생만', ['가', '라']],
    ],
  );
});
