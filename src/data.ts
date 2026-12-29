export type ScholarshipId = 'national' | 'work' | 'housing';

export const BASIS_DATE = '2026-12-29';

export const APPLY_DEADLINE = '2027-01-07T18:00:00+09:00';

export const DOCUMENT_DEADLINE = '2027-01-14T18:00:00+09:00';

export interface Scholarship {
  id: ScholarshipId;
  name: string;
  summary: string;
  applyDeadline: string | null;
  documentDeadline: string | null;
  source: string;
  note: string;
  checklist: { id: string; label: string; url?: string; where?: string; go?: string; goDone?: string }[];
}

const KOSAF = 'https://www.kosaf.go.kr/ko/main.do';

const CONSENT =
  'https://portal.kosaf.go.kr/jsp/pt/makeEncData.jsp?forwardOnlyFlag=Y&forwardPage=pt/jh/requestscholar/fmlyInfoAgmt/PTJHFmlyInfoAgmt_01M&ignoreSession=Y';

export const SCHOLARSHIPS: Scholarship[] = [
  {
    id: 'national',
    name: '국가장학금 Ⅰ유형',
    summary: '소득 구간에 따라 등록금을 지원해요',
    applyDeadline: APPLY_DEADLINE,
    documentDeadline: DOCUMENT_DEADLINE,
    source: 'https://www.kosaf.go.kr/ko/scholar.do?pg=scholarship05_12_01_01&tab=1',
    note: '장애인·자립준비청년 등은 성적 기준 예외가 있어요. 지원 대상 대학인지도 확인해 주세요.',
    checklist: [
      { id: 'national-apply', label: '장학금 신청하기', url: KOSAF, where: '신청현황에서 확인', go: '신청', goDone: '신청 내역' },
      { id: 'national-consent', label: '가구원 정보제공 동의', url: CONSENT, where: '로그인 후 동의 여부 확인', go: '동의', goDone: '동의 현황' },
      { id: 'national-docs', label: '서류 제출 대상인지 확인하고 제출', url: KOSAF, where: '서류제출현황에서 확인', go: '제출', goDone: '제출 내역' },
    ],
  },
  {
    id: 'work',
    name: '국가근로장학금',
    summary: '근로한 시간만큼 장학금을 받아요',
    applyDeadline: APPLY_DEADLINE,
    documentDeadline: DOCUMENT_DEADLINE,
    source: 'https://www.kosaf.go.kr/ko/scholar.do?pg=scholarship05_04_01',
    note: '자격을 충족해도 최종 선발은 소속 대학 기준에 따라요.',
    checklist: [
      { id: 'work-apply', label: '근로장학금 신청하기', url: KOSAF, where: '신청현황에서 확인', go: '신청', goDone: '신청 내역' },
      { id: 'work-consent', label: '가구원 정보제공 동의', url: CONSENT, where: '로그인 후 동의 여부 확인', go: '동의', goDone: '동의 현황' },
      { id: 'work-school', label: '학교 선발 공지 확인' },
    ],
  },
  {
    id: 'housing',
    name: '주거안정장학금',
    summary: '2027년부터 청년월세 지원으로 합쳐졌어요',
    applyDeadline: null,
    documentDeadline: null,
    source: 'https://www.kosaf.go.kr/ko/notice.do?mode=view&seqNo=21496',
    note: '대신 국토교통부 청년월세 지원을 확인해 보세요. 월 20만 원을 24개월(기초·차상위 48개월) 지원할 예정이고, 18~34세, 월 소득 274만 원 이하가 기준이에요. 군 복무 기간에 따라 나이는 최대 3세 늘어나요. 신청 시기와 자세한 조건은 2027년 공고를 확인해 주세요.',
    checklist: [],
  },
];
