import { Button, Checkbox, TextField } from '@toss/tds-mobile';
import { useEffect, useState, type ReactNode } from 'react';
import { ACTIVITIES, type Activity } from './activities';
import AlarmButton from './alarm';
import Jobs from './jobs';
import { BAND_LIMITS, LIMITS_URL, SIMULATOR_URL, bandFromIncome } from './band';
import { APPLY_DEADLINE, BASIS_DATE, SCHOLARSHIPS, type Scholarship } from './data';
import { deadlineLabel, expiryDate, formatDeadline } from './date';
import { groupBySchool, withoutSchool } from './school';
import { NATIONAL_TIERS, evaluate, hasGpa, isComplete, isNumberIn, type Profile, type Result, type State } from './match';
import { ACTIVITY_PATH, EMPTY_NOTICES, NOTICE_PATH, UPCOMING_PATH, isNoticeFile, noticeDeadline, noticeId, useRemote, type NoticeFile } from './remote';
import PartnerCard from './partner';
import { EMPTY_SAVED, load, openLink, save, type Saved } from './storage';
import { PickButton, PickedBar, PickedList, togglePicked, type SetSaved } from './picked';
import { UPCOMING, type Upcoming } from './upcoming';

type Tab = 'profile' | 'result' | 'notice' | 'activity' | 'docs';

const TABS: { id: Tab; label: string; title: string; icon: string }[] = [
  { id: 'profile', label: '내 정보', title: '내가 받을 수 있는\n장학금 찾기', icon: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { id: 'result', label: '결과', title: '', icon: 'M5 6h14M5 12h14M5 18h9' },
  { id: 'notice', label: '공고', title: '장학 공고', icon: 'M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z' },
  { id: 'activity', label: '대외활동', title: '활동하고 받는\n장학금', icon: 'M9 7V5h6v2M4 7h16v12H4zM4 13h16' },
  { id: 'docs', label: '서류', title: '서류와 마감일', icon: 'M6 3h8l4 4v14H6zM9 13h6M9 17h6' },
];

const STATE_LABEL: Record<State, string> = {
  pass: '대상 예상',
  unknown: '확인 필요',
  fail: '대상 아님',
};

const ORDER: Record<State, number> = { pass: 0, unknown: 1, fail: 2 };

function Choices<T extends string>(props: {
  title: string;
  value: string;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="field">
      <legend>{props.title}</legend>
      <div className="choices">
        {props.options.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="chip"
            aria-pressed={props.value === value}
            onClick={() => props.onChange(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function App() {
  const [saved, setSaved] = useState<Saved>(EMPTY_SAVED);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('profile');
  const [flow, setFlow] = useState<{ start: StepId; single: boolean } | null>(null);
  const [finding, setFinding] = useState(false);

  useEffect(() => {
    load().then((value) => {
      setSaved(value);
      if (isComplete(value.profile)) setTab('result');
      else setFlow({ start: stepsOf(value.profile).find((id) => !isAnswered(value.profile, id)) ?? 'enrollment', single: false });
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (ready) void save(saved);
  }, [ready, saved]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (!ready) return <p className="loading">불러오는 중이에요</p>;

  const { profile } = saved;
  const update = (patch: Partial<Profile>) =>
    setSaved((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  const firstEmpty = stepsOf(profile).find((id) => !isAnswered(profile, id)) ?? 'enrollment';
  const openWizard = () => setFlow({ start: firstEmpty, single: false });

  if (finding) {
    return (
      <main>
        <Finding
          onDone={() => {
            setFinding(false);
            setTab('result');
          }}
        />
      </main>
    );
  }

  if (flow) {
    return (
      <main>
        <Wizard
          profile={profile}
          update={update}
          start={flow.start}
          single={flow.single}
          onDone={() => {
            setFlow(null);
            if (flow.single) setTab('profile');
            else setFinding(true);
          }}
          onExit={() => {
            setFlow(null);
            if (!flow.single) setTab('notice');
          }}
        />
      </main>
    );
  }

  return (
    <main>
      <header>
        <span className="brand">장학킥</span>
        {tab !== 'result' && <h1>{TABS.find((t) => t.id === tab)?.title}</h1>}
      </header>
      {tab === 'profile' && (
        <ProfileSummary
          profile={profile}
          onEdit={(start) => setFlow({ start, single: true })}
          onRestart={() => setFlow({ start: 'enrollment', single: false })}
          onDone={() => setTab('result')}
        />
      )}
      {tab === 'result' && (
        <Results profile={profile} goProfile={openWizard} goDocs={() => setTab('docs')} goNotice={() => setTab('notice')} goActivity={() => setTab('activity')} />
      )}
      {tab === 'notice' && <Notices saved={saved} setSaved={setSaved} goDocs={() => setTab('docs')} />}
      {tab === 'activity' && <ActivityTab saved={saved} setSaved={setSaved} goDocs={() => setTab('docs')} />}
      {tab === 'docs' && <Documents saved={saved} setSaved={setSaved} goNotice={() => setTab('notice')} goActivity={() => setTab('activity')} />}
      <footer>
        {BASIS_DATE}에 확인한 공고 기준의 참고용 결과예요. 최종 선발은 한국장학재단과 소속 대학의 심사에 따라요. 입력한
        정보는 이 기기에만 저장돼요.
      </footer>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id} onClick={() => (t.id === 'profile' && !isComplete(profile) ? openWizard() : setTab(t.id))}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            {t.label}
          </button>
        ))}
      </nav>
    </main>
  );
}

type StepId = 'enrollment' | 'credits' | 'gpa' | 'band';

const ENROLLMENTS: [Profile['enrollment'], string][] = [
  ['first', '신입·편입·재입학'],
  ['enrolled', '재학·복학'],
];
const BANDS: [Profile['band'], string][] = [
  ['basic', '기초·차상위'],
  ['ga', '가 (옛 1~3구간)'],
  ['na', '나 (옛 4~6구간)'],
  ['da', '다 (옛 7~8구간)'],
  ['ra', '라 (옛 9구간)'],
  ['ma', '마 (옛 10구간)'],
  ['unknown', '잘 몰라요'],
];

const labelOf = <T extends string>(options: [T, string][], value: T) => options.find(([v]) => v === value)?.[1] ?? '';

function stepsOf(p: Profile): StepId[] {
  return p.enrollment === 'enrolled'
    ? ['enrollment', 'credits', 'gpa', 'band']
    : ['enrollment', 'band'];
}

function isAnswered(p: Profile, step: StepId): boolean {
  if (step === 'credits') return p.lastTerm || isNumberIn(p.credits, 0, 30);
  if (step === 'gpa') return hasGpa(p);
  return p[step] !== '';
}

function BigChoices<T extends string>(props: { value: T; options: [T, string][]; onPick: (value: T) => void }) {
  return (
    <div className="big-choices">
      {props.options.map(([value, label]) => (
        <button key={value} type="button" className="big-chip" aria-pressed={props.value === value} onClick={() => props.onPick(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function Wizard(props: {
  profile: Profile;
  update: (patch: Partial<Profile>) => void;
  start: StepId;
  single: boolean;
  onDone: () => void;
  onExit: () => void;
}) {
  const { profile, update, single } = props;
  const [step, setStep] = useState<StepId>(props.start);
  const [back, setBack] = useState(false);
  const steps = stepsOf(profile);
  const index = steps.indexOf(step);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const advance = (next: Profile) => {
    setBack(false);
    const order = stepsOf(next);
    const target = single ? order.find((id) => !isAnswered(next, id)) : order[order.indexOf(step) + 1];
    if (target) setStep(target);
    else props.onDone();
  };
  const pick = (patch: Partial<Profile>) => {
    update(patch);
    advance({ ...profile, ...patch });
  };
  const goBack = () => {
    if (single || index <= 0) return props.onExit();
    setBack(true);
    setStep(steps[index - 1]);
  };

  const creditsError = profile.credits !== '' && !isNumberIn(profile.credits, 0, 30);
  const gpaError = profile.gpa !== '' && !hasGpa(profile);
  const next = (
    <Button display="block" disabled={!isAnswered(profile, step)} onClick={() => advance(profile)}>
      {single ? '저장하기' : '다음'}
    </Button>
  );

  return (
    <section className="wizard">
      <div className="wizard-top">
        {single || index > 0 ? (
          <button type="button" className="back" aria-label="이전" onClick={goBack}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        ) : (
          <span className="brand">장학킥</span>
        )}
        {!single && index === 0 && (
          <button type="button" className="skip" onClick={props.onExit}>
            먼저 둘러보기
          </button>
        )}
        {!single && index > 0 && (
          <span className="count">
            {index + 1} / {steps.length}
          </span>
        )}
      </div>
      {!single && (
        <div className="bar">
          <i style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>
      )}
      <div key={step} className={back ? 'step slide-back' : 'step slide'}>
        {step === 'enrollment' && (
          <>
            <h1>{'2027년 1학기에\n어떤 학생인가요?'}</h1>
            <BigChoices value={profile.enrollment} options={ENROLLMENTS} onPick={(enrollment) => pick({ enrollment })} />
          </>
        )}
        {step === 'credits' && (
          <>
            <h1>{'직전 학기에\n몇 학점 들었어요?'}</h1>
            <div className="fields">
              <TextField
                variant="box"
                label="이수 학점"
                labelOption="sustain"
                placeholder="예: 15"
                inputMode="numeric"
                value={profile.credits}
                hasError={creditsError}
                help={creditsError ? '0에서 30 사이로 입력해 주세요' : undefined}
                onChange={(e) => update({ credits: e.target.value })}
              />
              <label className="check">
                <Checkbox.Line checked={profile.lastTerm} onCheckedChange={(lastTerm) => update({ lastTerm })} />
                <span>졸업학기이거나 초과학기예요</span>
              </label>
            </div>
            {next}
          </>
        )}
        {step === 'gpa' && (
          <>
            <h1>{'직전 학기\n평점은 몇 점이에요?'}</h1>
            <Choices
              title="성적 만점 기준"
              value={profile.scale}
              options={[
                ['4.5', '4.5 만점'],
                ['4.3', '4.3 만점'],
                ['4.0', '4.0 만점'],
              ]}
              onChange={(scale) => update({ scale })}
            />
            <div className="fields">
              <TextField
                variant="box"
                label={`평점 (${profile.scale} 만점)`}
                labelOption="sustain"
                placeholder="예: 3.5"
                inputMode="decimal"
                value={profile.gpa}
                hasError={gpaError}
                help={gpaError ? `0에서 ${profile.scale} 사이로 입력해 주세요` : undefined}
                onChange={(e) => update({ gpa: e.target.value })}
              />
            </div>
            {next}
          </>
        )}
        {step === 'band' && (
          <>
            <h1>{'학자금 지원구간을\n알고 있나요?'}</h1>
            <BigChoices value={profile.band} options={BANDS} onPick={(band) => pick({ band })} />
            <BandFinder onApply={(band) => pick({ band })} />
          </>
        )}
      </div>
    </section>
  );
}

function Finding({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="finding" role="status">
      <i className="spinner" aria-hidden="true" />
      <h1>{'나에게 맞는 장학금을\n찾고 있어요'}</h1>
      <p className="summary">성적과 지원구간을 확인하는 중이에요</p>
    </section>
  );
}

function ProfileSummary(props: { profile: Profile; onEdit: (step: StepId) => void; onRestart: () => void; onDone: () => void }) {
  const { profile } = props;
  const answers: Record<StepId, [string, string]> = {
    enrollment: ['학생 구분', labelOf(ENROLLMENTS, profile.enrollment)],
    credits: ['직전 학기 이수 학점', profile.lastTerm ? '졸업·초과학기' : `${profile.credits}학점`],
    gpa: ['직전 학기 평점', `${profile.gpa} / ${profile.scale}`],
    band: ['학자금 지원구간', labelOf(BANDS, profile.band)],
  };

  return (
    <section>
      <div className="card list">
        {stepsOf(profile).map((id) => (
          <button key={id} type="button" className="answer" onClick={() => props.onEdit(id)}>
            <span>
              <small>{answers[id][0]}</small>
              <strong>{isAnswered(profile, id) ? answers[id][1] : '아직 입력하지 않았어요'}</strong>
            </span>
            <em>{isAnswered(profile, id) ? '바꾸기' : '입력하기'}</em>
          </button>
        ))}
      </div>
      <Button display="block" onClick={props.onDone}>
        결과 보기
      </Button>
      <Button display="block" variant="weak" onClick={props.onRestart}>
        처음부터 다시 입력하기
      </Button>
    </section>
  );
}

function BandFinder(props: { onApply: (band: Profile['band']) => void }) {
  const [income, setIncome] = useState('');
  const [open, setOpen] = useState(false);
  const valid = isNumberIn(income, 0, 1_000_000);
  const found = valid ? bandFromIncome(Math.round(Number(income) * 10_000)) : null;

  return (
    <article className="card">
      <button type="button" className="toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <strong>내 지원구간 알아보기</strong>
        <span>{open ? '접기' : '열기'}</span>
      </button>
      {open && (
        <>
          <p className="summary">
            1. 한국장학재단 모의계산에서 2027년 기준 월 소득인정액을 구해요. 월급이 아니라 소득과 재산을 합쳐 환산한
            금액이에요.
          </p>
          <Button display="block" variant="weak" size="medium" onClick={() => void openLink(SIMULATOR_URL)}>
            소득인정액 모의계산 열기
          </Button>
          <p className="summary">2. 나온 금액을 입력하면 예상 구간을 알려드려요.</p>
          <TextField
            variant="box"
            label="월 소득인정액 (만원)"
            labelOption="sustain"
            placeholder="예: 650"
            inputMode="decimal"
            value={income}
            hasError={income !== '' && !valid}
            help={income !== '' && !valid ? '숫자만 입력해 주세요' : undefined}
            onChange={(e) => setIncome(e.target.value)}
          />
          {found && (
            <>
              <p className="amount">예상 {found.label} 구간</p>
              <Button display="block" size="medium" onClick={() => props.onApply(found.band)}>
                내 정보에 적용하기
              </Button>
            </>
          )}
          <table>
            <tbody>
              {BAND_LIMITS.map((l) => (
                <tr key={l.band}>
                  <th>{l.label} 구간</th>
                  <td>{l.max.toLocaleString('ko-KR')}원 이하</td>
                </tr>
              ))}
              <tr>
                <th>마 구간</th>
                <td>라 구간 초과</td>
              </tr>
            </tbody>
          </table>
          <p className="note">
            2027년 기준이에요. 기초·차상위는 수급 자격으로 확인해요. 확정 구간은 장학금 신청 후 한국장학재단에서 조회할
            수 있어요.
          </p>
          <Button display="block" variant="weak" size="medium" onClick={() => void openLink(LIMITS_URL)}>
            공식 경곗값 확인하기
          </Button>
        </>
      )}
    </article>
  );
}



function Notices({ saved, setSaved, goDocs }: { saved: Saved; setSaved: SetSaved; goDocs: () => void }) {
  const [file, status] = useRemote<NoticeFile>(NOTICE_PATH, EMPTY_NOTICES, isNoticeFile);
  const [query, setQuery] = useState('');
  const [count, setCount] = useState(20);
  const now = Date.now();
  const word = query.trim();
  const matched = file.items.filter(
    (n) =>
      Date.parse(noticeDeadline(n)) >= now &&
      [n.name, n.organization, n.qualification, n.region].some((text) => text.includes(word)),
  );

  const groups = groupBySchool(matched, '여러 대학교에서 신청');
  const shown = groupBySchool(groups.flatMap((group) => group.items).slice(0, count), '여러 대학교에서 신청');

  return (
    <section>
      <AlarmButton />
      <TextField
        variant="box"
        label="장학금 찾기"
        labelOption="sustain"
        placeholder="학교, 지역, 재단 이름"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setCount(20);
        }}
      />
      <p className="summary">
        {status === 'loading' ? '최신 공고를 불러오는 중이에요.' : `모집 중·예정 ${matched.length}건`}
        {file.sourceVersion && ` · 공공데이터 ${file.sourceVersion} 기준`}
      </p>
      {status === 'stale' && <p className="note">최신 공고를 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</p>}
      {status !== 'loading' && matched.length === 0 && <p className="empty">보여드릴 공고가 아직 없어요.</p>}
      {shown.map((group) => (
        <div key={group.title} className="group">
          <h2>
            {group.title}
            <span>{groups.find((g) => g.title === group.title)?.items.length}개</span>
          </h2>
          {group.items.map((n, i) => (
            <article key={`${n.organization}-${n.name}-${n.end}-${i}`} className="card">
              <div className="pickable">
                {!(Date.parse(`${n.start}T00:00:00+09:00`) > now) && (
                  <PickButton name={n.name} picked={saved.picked.includes(noticeId(n))} onToggle={() => setSaved((s) => togglePicked(s, noticeId(n)))} />
                )}
                <div className="row">
                  <h2>{withoutSchool(n.name)}</h2>
                  <span className="badge dday">{n.varies ? '학교별 일정' : deadlineLabel(noticeDeadline(n), now)}</span>
                </div>
              </div>
              <p className="summary">
                {n.organization} · {n.start && `${n.start} ~ `}
                {n.end}
              </p>
              {[
                ['지원', n.support],
                ['성적', n.grade],
                ['소득', n.income],
                ['자격', n.qualification],
                ['지역', n.region],
              ].map(
                ([label, text]) =>
                  text && (
                    <p key={label} className="summary clamp">
                      <strong>{label}</strong> {text}
                    </p>
                  ),
              )}
              {n.url && (
                <Button display="block" variant="weak" size="medium" onClick={() => void openLink(n.url)}>
                  홈페이지에서 확인
                </Button>
              )}
            </article>
          ))}
        </div>
      ))}
      {matched.length > count && (
        <Button display="block" variant="weak" onClick={() => setCount(count + 20)}>
          더 보기
        </Button>
      )}
      <PickedBar picked={saved.picked} goDocs={goDocs} />
    </section>
  );
}

interface PickProps {
  picked: string[];
  onPick: (id: string) => void;
}

function ActivityTab({ saved, setSaved, goDocs }: { saved: Saved; setSaved: SetSaved; goDocs: () => void }) {
  const [view, setView] = useState<'activity' | 'upcoming' | 'job'>('activity');
  const pick: PickProps = { picked: saved.picked, onPick: (id) => setSaved((s) => togglePicked(s, id)) };

  return (
    <>
      <div className="choices views">
        {(
          [
            ['activity', '장학 활동'],
            ['upcoming', '모집 예정'],
            ['job', '근로 찾기'],
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" className="chip" aria-pressed={view === value} onClick={() => setView(value)}>
            {label}
          </button>
        ))}
      </div>
      <div key={view} className="slide">
        {view === 'activity' && <Activities {...pick} />}
        {view === 'upcoming' && <UpcomingList />}
        {view === 'job' && <Jobs />}
      </div>
      {view === 'activity' && <PickedBar picked={saved.picked} goDocs={goDocs} />}
    </>
  );
}

function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={open ? 'fold open' : 'fold'}>
      <div>
        <div className="fold-body">{children}</div>
      </div>
    </div>
  );
}

function UpcomingList() {
  const [list, status] = useRemote<Upcoming[]>(UPCOMING_PATH, UPCOMING, Array.isArray);
  const [openId, setOpenId] = useState('');

  return (
    <section className="upcoming">
      <p className="summary">곧 모집할 활동이에요. 시기는 지난 모집보다 10일쯤 앞당긴 예상이니 새 공고를 꼭 확인해 주세요.</p>
      {status === 'stale' && <p className="note">최신 목록을 불러오지 못해 저장된 목록을 보여드려요.</p>}
      {list.length === 0 && <p className="empty">곧 모집할 활동이 아직 없어요.</p>}
      {list.map((u) => {
        const open = openId === u.id;
        return (
          <article key={u.id} className="card">
            <button type="button" className="result" aria-expanded={open} onClick={() => setOpenId(open ? '' : u.id)}>
              <span className="row">
                <strong>{u.name}</strong>
                <span className="badge unknown">{u.expected}</span>
              </span>
              <span className="amount">{u.reward}</span>
              <span className="more">{open ? '접기' : '준비할 것 보기'}</span>
            </button>
            <Fold open={open}>
              <p className="summary">{u.about}</p>
              <div className="prepare">
                <strong>미리 준비할 것</strong>
                <ol>
                  {u.prepare.map((step, index) => (
                    <li key={step}>
                      <b>{index + 1}</b>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <dl className="facts past">
                <dt>지난 모집</dt>
                <dd>
                  {u.last.replace(/^[^:]+: /, '').split(', ').map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </dd>
              </dl>
              <Button display="block" variant="weak" size="medium" onClick={() => void openLink(u.source)}>
                홈페이지에서 확인
              </Button>
            </Fold>
          </article>
        );
      })}
    </section>
  );
}

const CATEGORIES = ['전체', '봉사', '멘토링', '근로', '그 외'];

function inCategory(a: Activity, category: string): boolean {
  if (category === '전체') return true;
  if (category === '그 외') return !CATEGORIES.includes(a.category ?? '');
  return a.category === category;
}

function deadlineText(deadline: string): string {
  const text = formatDeadline(deadline);
  return deadline.includes('T23:59:59') ? text.replace(/ \d{2}:\d{2}$/, '') : text;
}

function Activities({ picked, onPick }: PickProps) {
  const now = Date.now();
  const [list, status] = useRemote<Activity[]>(ACTIVITY_PATH, ACTIVITIES, Array.isArray);
  const closed = (deadline: string | null) => deadline !== null && now > Date.parse(deadline);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('전체');
  const [openId, setOpenId] = useState('');
  const word = query.trim().toLowerCase();
  const items = list
    .filter((a) => inCategory(a, category))
    .filter((a) => [a.name, a.host, a.reward, a.requirement].some((text) => text.toLowerCase().includes(word)))
    .sort((a, b) => (Date.parse(a.deadline ?? '') || 0) - (Date.parse(b.deadline ?? '') || 0));
  const groups = [
    ...groupBySchool(items.filter((a) => a.deadline !== null && !closed(a.deadline)), '지금 모집 중'),
    { title: '학교마다 일정이 달라요', items: items.filter((a) => a.deadline === null) },
    { title: '마감됐어요', items: items.filter((a) => closed(a.deadline)) },
  ].filter((group) => group.items.length > 0);

  return (
    <section>
      <AlarmButton />
      <div className="filters">
        {CATEGORIES.map((c) => (
          <button key={c} type="button" className="filter" aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      {status === 'stale' && <p className="note">최신 목록을 불러오지 못해 저장된 목록을 보여드려요.</p>}
      <TextField
        variant="box"
        label="활동 찾기"
        labelOption="sustain"
        placeholder="멘토링, 근로, 기관 이름"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {items.length === 0 && <p className="empty">찾는 활동이 없어요.</p>}
      {groups.map((group) => (
        <div key={group.title} className="group">
          <h2>
            {group.title}
            <span>{group.items.length}개</span>
          </h2>
          <div className="card list">
            {group.items.map((a) => {
              const open = openId === a.id;
              const pay = /^(.+?) \((.+)\)$/.exec(a.reward);
              return (
                <article key={a.id} className="item">
                  <div className="pickable">
                    {!closed(a.deadline) && <PickButton name={a.name} picked={picked.includes(a.id)} onToggle={() => onPick(a.id)} />}
                  <button type="button" className="result" aria-expanded={open} onClick={() => setOpenId(open ? '' : a.id)}>
                    <span className="row">
                      <strong>{closed(a.deadline) ? a.name : withoutSchool(a.name)}</strong>
                      <span className={`badge ${closed(a.deadline) ? 'closed' : 'dday'}`}>
                        {a.deadline ? deadlineLabel(a.deadline, now) : '학교별 일정'}
                      </span>
                    </span>
                    {a.limit && <span className="limit">{a.limit}</span>}
                    <span className="row">
                      <span className="pay">
                        <b>{pay ? pay[1] : a.reward}</b>
                        {pay && <small>{pay[2]}</small>}
                      </span>
                      <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </span>
                  </button>
                  </div>
                  <Fold open={open}>
                    <dl className="facts">
                      <dt>주최</dt>
                      <dd>{a.host}</dd>
                      <dt>마감</dt>
                      <dd>{a.deadline ? deadlineText(a.deadline) : '학교마다 달라요'}</dd>
                      <dt>자격</dt>
                      <dd>{a.requirement}</dd>
                      <dt>기간</dt>
                      <dd>{a.period}</dd>
                    </dl>
                    <Button display="block" variant="weak" size="medium" onClick={() => void openLink(a.source)}>
                      {a.sourceLabel}
                    </Button>
                  </Fold>
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}

function deadlineSentence(deadline: string): string {
  const label = deadlineLabel(deadline);
  if (label === '마감') return '1차 신청이 마감됐어요';
  if (label === 'D-DAY') return '오늘 18시에 신청이 마감돼요';
  return `신청 마감까지 ${label.slice(2)}일 · ${formatDeadline(deadline)}`;
}

function MoreLinks(props: { goNotice: () => void; goActivity: () => void }) {
  const [activities] = useRemote<Activity[]>(ACTIVITY_PATH, ACTIVITIES, Array.isArray);
  const now = Date.now();
  const recruiting = activities.filter((a) => a.deadline !== null && now <= Date.parse(a.deadline)).length;

  return (
    <div className="card list">
      <button type="button" className="answer" onClick={props.goNotice}>
        <span>
          <strong>다른 장학금 공고</strong>
          <small>학교·지역·재단 장학금 찾기</small>
        </span>
        <em>보러 가기 ›</em>
      </button>
      <button type="button" className="answer" onClick={props.goActivity}>
        <span>
          <strong>대외활동·봉사</strong>
          <small>{recruiting > 0 ? `지금 ${recruiting}개 모집 중` : '모집 예정 활동 확인하기'}</small>
        </span>
        <em>보러 가기 ›</em>
      </button>
    </div>
  );
}

function Results(props: { profile: Profile; goProfile: () => void; goDocs: () => void; goNotice: () => void; goActivity: () => void }) {
  const [openId, setOpenId] = useState('');

  if (!isComplete(props.profile)) {
    return (
      <section>
        <h1>아직 결과가 없어요</h1>
        <p className="summary">내 정보를 모두 입력하면 결과를 볼 수 있어요.</p>
        <Button display="block" onClick={props.goProfile}>
          입력하러 가기
        </Button>
      </section>
    );
  }

  const results = SCHOLARSHIPS.map((s) => ({ scholarship: s, result: evaluate(s.id, props.profile) })).sort(
    (a, b) => ORDER[a.result.state] - ORDER[b.result.state],
  );
  const count = (state: State) => results.filter((r) => r.result.state === state).length;
  const pass = count('pass');
  const unknown = count('unknown');

  return (
    <section>
      <h1>
        {pass > 0
          ? `받을 수 있는 장학금이\n${pass}개 있어요`
          : unknown > 0
            ? `확인이 필요한 장학금이\n${unknown}개 있어요`
            : '지금 조건에 맞는\n장학금이 없어요'}
      </h1>
      <p className="deadline">{deadlineSentence(APPLY_DEADLINE)}</p>
      {results.map(({ scholarship, result }) => (
        <ResultCard key={scholarship.id} scholarship={scholarship} result={result} band={props.profile.band} open={openId === scholarship.id} onToggle={() => setOpenId(openId === scholarship.id ? '' : scholarship.id)} />
      ))}
      <Button display="block" onClick={props.goDocs}>
        서류 챙기러 가기
      </Button>
      <h2 className="docs-title">더 찾아보기</h2>
      <MoreLinks goNotice={props.goNotice} goActivity={props.goActivity} />
      <PartnerCard />
    </section>
  );
}

function NationalTiers({ band }: { band: Profile['band'] }) {
  return (
    <div className="tiers">
      <div className="row">
        <strong>구간별 금액</strong>
        <span className="summary">한 학기 최대</span>
      </div>
      {NATIONAL_TIERS.map((t) => (
        <div key={t.name} className={t.band === band ? 'tier mine' : 'tier'}>
          <strong>{t.name}</strong>
          {t.label && <span>{t.label}</span>}
          {t.band === band && <em>내 구간</em>}
          <b>{t.amount}</b>
        </div>
      ))}
      <p className="summary">
        가·나·다·라는 2027년부터 쓰는 새 구간 이름이에요. 10구간(마)은 대상이 아니에요. 금액은 바뀔 수 있고 등록금보다 많이 받을 수는 없어요. 다자녀 가구는 금액이 달라요.
      </p>
    </div>
  );
}

function WorkPay() {
  return (
    <div className="tiers">
      <div className="row">
        <strong>시급</strong>
        <span className="summary">2026년 기준</span>
      </div>
      <div className="tier">
        <strong>교내근로</strong>
        <b>10,320원</b>
      </div>
      <div className="tier">
        <strong>교외근로</strong>
        <b>12,790원</b>
      </div>
      <p className="summary">구간과 상관없이 시급은 같고, 일한 시간만큼 받아요. 2027년 시급은 바뀔 수 있어요.</p>
    </div>
  );
}

function ResultCard(props: { scholarship: Scholarship; result: Result; band: Profile['band']; open: boolean; onToggle: () => void }) {
  const { scholarship, result, band, open, onToggle } = props;
  const failed = result.checks.find((c) => c.state === 'fail');
  const description = failed ? failed.detail : (result.amount ?? scholarship.summary);

  return (
    <article className="card">
      <button type="button" className="result" aria-expanded={open} onClick={onToggle}>
        <span className="row">
          <strong>{scholarship.name}</strong>
          <span className={`badge ${result.state}`}>{scholarship.checklist.length === 0 ? '신청 종료' : STATE_LABEL[result.state]}</span>
        </span>
        <span className="summary">{description}</span>
        <span className="more">{open ? '접기' : '조건 보기'}</span>
      </button>
      <Fold open={open}>
          {scholarship.id === 'national' && <NationalTiers band={band} />}
          {scholarship.id === 'work' && <WorkPay />}
          <ul>
            {result.checks.map((c) => (
              <li key={c.label}>
                <span className={`dot ${c.state}`} aria-label={STATE_LABEL[c.state]} />
                <strong>{c.label}</strong>
                <span>{c.detail}</span>
              </li>
            ))}
          </ul>
          <p className="note">{scholarship.note}</p>
          <Button display="block" variant="weak" size="medium" onClick={() => void openLink(scholarship.source)}>
            한국장학재단 공식 안내
          </Button>
      </Fold>
    </article>
  );
}

function Documents(props: { saved: Saved; setSaved: SetSaved; goNotice: () => void; goActivity: () => void }) {
  const { saved, setSaved } = props;
  const [name, setName] = useState('');
  const [issued, setIssued] = useState('');
  const [validDays, setValidDays] = useState('');
  const canAdd = name.trim() !== '' && issued !== '' && isNumberIn(validDays, 1, 3650);

  const toggle = (id: string, checked: boolean) =>
    setSaved((s) => ({ ...s, done: checked ? [...s.done, id] : s.done.filter((d) => d !== id) }));

  const add = () => {
    setSaved((s) => ({
      ...s,
      documents: [
        ...s.documents,
        { id: `${Date.now()}`, name: name.trim(), issued, validDays: Math.floor(Number(validDays)) },
      ],
    }));
    setName('');
    setIssued('');
    setValidDays('');
  };

  return (
    <section>
      <PickedList saved={saved} setSaved={setSaved} goNotice={props.goNotice} goActivity={props.goActivity} />
      <h2 className="docs-title">국가장학금</h2>
      {SCHOLARSHIPS.filter((s) => s.checklist.length > 0).map((s) => (
        <article key={s.id} className="card">
          <div className="row">
            <h2>{s.name}</h2>
            <span className="badge dday">{s.applyDeadline ? deadlineLabel(s.applyDeadline) : '일정 미확인'}</span>
          </div>
          {s.applyDeadline && <p className="summary">신청 {formatDeadline(s.applyDeadline)}까지</p>}
          <div className="bar">
            <i style={{ width: `${(s.checklist.filter((c) => saved.done.includes(c.id)).length / s.checklist.length) * 100}%` }} />
          </div>
          {s.documentDeadline && (
            <p className="summary">
              서류·동의 {formatDeadline(s.documentDeadline)}까지 ({deadlineLabel(s.documentDeadline)})
            </p>
          )}
          <p className="summary">
            {s.checklist.length}개 중 {s.checklist.filter((c) => saved.done.includes(c.id)).length}개 완료
          </p>
          {s.checklist.map((item) => (
            <div key={item.id} className="task">
              <label className="check">
                <Checkbox.Line checked={saved.done.includes(item.id)} onCheckedChange={(v) => toggle(item.id, v)} />
                <span>
                  {item.label}
                  {item.where && <small>{item.where}</small>}
                </span>
              </label>
              {item.url && (
                <button type="button" className={saved.done.includes(item.id) ? 'go done' : 'go'} aria-label={`${item.label} 페이지로 이동`} onClick={() => void openLink(item.url!)}>
                  {(saved.done.includes(item.id) ? item.goDone : item.go) ?? '이동'} ›
                </button>
              )}
            </div>
          ))}
        </article>
      ))}
      <article className="card">
        <h2>내 서류 유효기간</h2>
        <p className="summary">제출처가 요구하는 유효기간을 확인하고 입력해 주세요.</p>
        {saved.documents.map((d) => {
          const until = expiryDate(d.issued, d.validDays);
          return (
            <div key={d.id} className="row doc">
              <div>
                <strong>{d.name}</strong>
                <p className="summary">{until}까지</p>
              </div>
              <span className="badge dday">{deadlineLabel(`${until}T23:59:59+09:00`).replace('마감', '만료')}</span>
              <button
                type="button"
                className="remove"
                onClick={() => setSaved((s) => ({ ...s, documents: s.documents.filter((x) => x.id !== d.id) }))}
              >
                삭제
              </button>
            </div>
          );
        })}
        <TextField variant="box" label="서류 이름" labelOption="sustain" placeholder="예: 주민등록등본" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField variant="box" label="발급일" labelOption="sustain" type="date" value={issued} onChange={(e) => setIssued(e.target.value)} />
        <TextField variant="box" label="유효기간 (일)" labelOption="sustain" inputMode="numeric" placeholder="제출처 기준" value={validDays} onChange={(e) => setValidDays(e.target.value)} />
        <Button display="block" size="medium" disabled={!canAdd} onClick={add}>
          서류 추가하기
        </Button>
      </article>
    </section>
  );
}
