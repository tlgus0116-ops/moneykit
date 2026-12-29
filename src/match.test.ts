import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bandFromIncome } from './band';
import { deadlineLabel, expiryDate } from './date';
import { EMPTY_PROFILE, evaluate, isComplete, type Profile } from './match';

const base: Profile = {
  ...EMPTY_PROFILE,
  enrollment: 'enrolled',
  credits: '15',
  score: '85',
  band: 'na',
  distance: 'near',
  unmarried: 'yes',
};

test('재학생 기준 충족', () => {
  assert.equal(evaluate('national', base).state, 'pass');
  assert.equal(evaluate('work', base).state, 'pass');
  assert.equal(evaluate('housing', base).state, 'fail');
});

test('성적과 학점 경계', () => {
  assert.equal(evaluate('national', { ...base, score: '80', credits: '12' }).state, 'pass');
  assert.equal(evaluate('national', { ...base, score: '79.9' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, credits: '11' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, credits: '9', lastTerm: true }).state, 'pass');
});

test('구간별 예외', () => {
  assert.equal(evaluate('national', { ...base, band: 'basic', score: '70' }).state, 'pass');
  assert.equal(evaluate('national', { ...base, band: 'ga', score: '75' }).state, 'unknown');
  assert.equal(evaluate('national', { ...base, band: 'ga', score: '69' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, band: 'ma' }).state, 'fail');
  assert.equal(evaluate('national', { ...base, band: 'unknown' }).state, 'unknown');
});

test('신입생은 성적 없이 진단', () => {
  const first: Profile = { ...base, enrollment: 'first', credits: '', score: '' };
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
