import type { Band } from './match';

export const BAND_LIMITS: { band: Band; label: string; max: number }[] = [
  { band: 'ga', label: '가', max: 4_850_920 },
  { band: 'na', label: '나', max: 9_008_851 },
  { band: 'da', label: '다', max: 13_859_770 },
  { band: 'ra', label: '라', max: 20_789_655 },
];

export const SIMULATOR_URL =
  'https://portal.kosaf.go.kr/CO/jspAction.do?forwardOnlyFlag=Y&forwardPage=pt%2Fsb%2Fincpsmltmngt%2FPTSBIncpSmltMngt_01M&ignoreSession=Y&naviParam=JH%2C01%2C01%2C04';

export const LIMITS_URL = 'https://www.kosaf.go.kr/ko/tuition.do?pg=tuition04_09_07&type=scholar';

export function bandFromIncome(won: number): { band: Band; label: string } {
  const found = BAND_LIMITS.find((limit) => won <= limit.max);
  return found ? { band: found.band, label: found.label } : { band: 'ma', label: '마' };
}
