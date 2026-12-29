import type { ScholarshipId } from './data';

export type Band = '' | 'basic' | 'ga' | 'na' | 'da' | 'ra' | 'ma' | 'unknown';

export type Scale = '4.5' | '4.3' | '4.0';

export interface Profile {
  enrollment: '' | 'first' | 'enrolled';
  lastTerm: boolean;
  credits: string;
  scale: Scale;
  gpa: string;
  band: Band;
  distance: '' | 'far' | 'near' | 'unknown';
  unmarried: '' | 'yes' | 'no';
}

export const EMPTY_PROFILE: Profile = {
  enrollment: '',
  lastTerm: false,
  credits: '',
  scale: '4.5',
  gpa: '',
  band: '',
  distance: '',
  unmarried: '',
};

export type State = 'pass' | 'fail' | 'unknown';

export interface Check {
  label: string;
  state: State;
  detail: string;
}

export interface Result {
  state: State;
  checks: Check[];
  amount: string | null;
}

const ELIGIBLE_BANDS: Band[] = ['basic', 'ga', 'na', 'da', 'ra'];

export const NATIONAL_TIERS: { name: string; band: Band; label: string; amount: string }[] = [
  { name: '기초·차상위', band: 'basic', label: '', amount: '등록금 전액' },
  { name: '1구간', band: 'ga', label: '가', amount: '300만 원' },
  { name: '2구간', band: 'ga', label: '가', amount: '300만 원' },
  { name: '3구간', band: 'ga', label: '가', amount: '300만 원' },
  { name: '4구간', band: 'na', label: '나', amount: '220만 원' },
  { name: '5구간', band: 'na', label: '나', amount: '220만 원' },
  { name: '6구간', band: 'na', label: '나', amount: '220만 원' },
  { name: '7구간', band: 'da', label: '다', amount: '180만 원' },
  { name: '8구간', band: 'da', label: '다', amount: '180만 원' },
  { name: '9구간', band: 'ra', label: '라', amount: '50만 원' },
];

function nationalAmount(band: Band): string | null {
  if (band === 'ma') return null;
  if (band === 'basic') return '내 구간 등록금 전액';
  const tier = NATIONAL_TIERS.find((t) => t.band === band);
  return tier ? `내 구간 최대 ${tier.amount} (한 학기)` : '학기당 최대 300만 원';
}

export function isComplete(p: Profile): boolean {
  if (!p.enrollment || !p.band || !p.distance || !p.unmarried) return false;
  if (p.enrollment === 'first') return true;
  return hasGpa(p) && (p.lastTerm || isNumberIn(p.credits, 0, 30));
}

export function isNumberIn(value: string, min: number, max: number): boolean {
  if (value.trim() === '') return false;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max;
}

export function hasGpa(p: Profile): boolean {
  return isNumberIn(p.gpa, 0, Number(p.scale));
}

function incomeCheck(band: Band): Check {
  const label = '학자금 지원구간';
  if (band === '' || band === 'unknown') {
    return { label, state: 'unknown', detail: '신청 후 산정돼요. 라 구간 이하면 대상이에요.' };
  }
  return ELIGIBLE_BANDS.includes(band)
    ? { label, state: 'pass', detail: '라 구간 이하' }
    : { label, state: 'fail', detail: '마 구간은 지원 대상이 아니에요.' };
}

function creditCheck(p: Profile): Check {
  const label = '이수 학점';
  if (p.enrollment === 'first') return { label, state: 'pass', detail: '첫 학기는 적용하지 않아요.' };
  if (p.lastTerm) return { label, state: 'pass', detail: '졸업·초과학기는 학점 기준이 면제돼요.' };
  if (!isNumberIn(p.credits, 0, 30)) return { label, state: 'unknown', detail: '직전 학기 학점을 입력해 주세요.' };
  const gap = 12 - Number(p.credits);
  return gap <= 0
    ? { label, state: 'pass', detail: '12학점 이상' }
    : { label, state: 'fail', detail: `12학점까지 ${gap}학점 부족해요.` };
}

function scoreCheck(p: Profile, minimum: 2 | 3): Check {
  const label = '성적';
  if (!hasGpa(p)) return { label, state: 'unknown', detail: '직전 학기 평점을 입력해 주세요.' };
  const grade = minimum === 3 ? 'B0(80점)' : 'C0(70점)';
  const gpa = Number(p.gpa);
  if (gpa >= minimum) return { label, state: 'pass', detail: `${grade} 이상` };
  return gpa >= minimum - 0.5
    ? { label, state: 'unknown', detail: `학교 백분위 점수가 ${grade} 이상인지 확인해 주세요.` }
    : { label, state: 'fail', detail: `${grade} 기준에 못 미쳐요.` };
}

function nationalScoreCheck(p: Profile): Check {
  if (p.enrollment === 'first') return { label: '성적', state: 'pass', detail: '첫 학기는 적용하지 않아요.' };
  const check = scoreCheck(p, p.band === 'basic' ? 2 : 3);
  if (hasGpa(p) && check.state !== 'pass' && Number(p.gpa) >= 2) {
    if (p.band === 'ga') {
      return { label: '성적', state: 'unknown', detail: 'C학점 경고제 대상이면 가능해요. 남은 횟수를 확인해 주세요.' };
    }
    if (p.band === 'unknown') {
      return { label: '성적', state: 'unknown', detail: '지원구간에 따라 C학점대도 가능할 수 있어요.' };
    }
  }
  return check;
}

function combine(checks: Check[]): State {
  if (checks.some((c) => c.state === 'fail')) return 'fail';
  return checks.some((c) => c.state === 'unknown') ? 'unknown' : 'pass';
}

export function evaluate(id: ScholarshipId, p: Profile): Result {
  let checks: Check[];
  let amount: string | null = null;

  if (id === 'national') {
    checks = [incomeCheck(p.band), creditCheck(p), nationalScoreCheck(p)];
    amount = nationalAmount(p.band);
  } else if (id === 'work') {
    checks = [
      incomeCheck(p.band),
      p.enrollment === 'first'
        ? { label: '성적', state: 'unknown', detail: '첫 학기 성적 적용 여부는 공고를 확인해 주세요.' }
        : scoreCheck(p, 2),
    ];
  } else {
    const income: Check =
      p.band === 'basic'
        ? { label: '소득', state: 'pass', detail: '기초·차상위' }
        : p.band === '' || p.band === 'unknown'
          ? { label: '소득', state: 'unknown', detail: '기초·차상위 여부를 확인해 주세요.' }
          : { label: '소득', state: 'fail', detail: '기초·차상위만 대상이에요.' };
    const distance: Check =
      p.distance === 'far'
        ? { label: '거리', state: 'pass', detail: '원거리' }
        : p.distance === 'near'
          ? { label: '거리', state: 'fail', detail: '부모님 주소가 통학 가능 지역이에요.' }
          : { label: '거리', state: 'unknown', detail: '원거리 인정 기준을 확인해 주세요.' };
    const marriage: Check =
      p.unmarried === 'no'
        ? { label: '혼인', state: 'fail', detail: '미혼 학생만 대상이에요.' }
        : { label: '혼인', state: p.unmarried ? 'pass' : 'unknown', detail: '미혼' };
    const score: Check =
      p.enrollment === 'first'
        ? { label: '성적', state: 'pass', detail: '첫 학기는 적용하지 않아요.' }
        : scoreCheck(p, 2);
    checks = [income, distance, marriage, creditCheck({ ...p, lastTerm: false }), score];
    if (p.enrollment === 'enrolled' && p.lastTerm && !isNumberIn(p.credits, 0, 30)) {
      checks[3] = { label: '이수 학점', state: 'unknown', detail: '학점 적용 여부를 공고에서 확인해 주세요.' };
    }
  }

  return { state: combine(checks), checks, amount };
}
