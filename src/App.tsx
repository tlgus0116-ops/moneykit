import { Button, Checkbox, TextField } from '@toss/tds-mobile';
import { useEffect, useState } from 'react';
import { ACTIVITIES, type Activity } from './activities';
import { BAND_LIMITS, LIMITS_URL, SIMULATOR_URL, bandFromIncome } from './band';
import { BASIS_DATE, SCHOLARSHIPS } from './data';
import { deadlineLabel, expiryDate, formatDeadline } from './date';
import { evaluate, isComplete, isNumberIn, type Profile, type State } from './match';
import { ACTIVITY_PATH, NOTICE_PATH, useRemote, type NoticeFile } from './remote';
import { EMPTY_SAVED, load, openLink, save, type Saved } from './storage';

type Tab = 'profile' | 'result' | 'notice' | 'activity' | 'docs';

const TABS: { id: Tab; label: string }[] = [
  { id: 'profile', label: '내 정보' },
  { id: 'result', label: '진단' },
  { id: 'notice', label: '공고' },
  { id: 'activity', label: '대외활동' },
  { id: 'docs', label: '서류' },
];

const STATE_LABEL: Record<State, string> = {
  pass: '조건 충족',
  unknown: '확인 필요',
  fail: '조건 부족',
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

  useEffect(() => {
    load().then((value) => {
      setSaved(value);
      if (isComplete(value.profile)) setTab('result');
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

  return (
    <main>
      <header>
        <h1>장학킥</h1>
        <p>내가 받을 수 있는 장학금과 마감일을 확인해요</p>
      </header>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'profile' && <ProfileForm profile={profile} update={update} onDone={() => setTab('result')} />}
      {tab === 'result' && <Results profile={profile} goProfile={() => setTab('profile')} />}
      {tab === 'notice' && <Notices />}
      {tab === 'activity' && <Activities />}
      {tab === 'docs' && <Documents saved={saved} setSaved={setSaved} />}
      <footer>
        {BASIS_DATE}에 확인한 공고 기준의 참고용 결과예요. 최종 선발은 한국장학재단과 소속 대학의 심사에 따라요. 입력한
        정보는 이 기기에만 저장돼요.
      </footer>
    </main>
  );
}

function ProfileForm(props: { profile: Profile; update: (patch: Partial<Profile>) => void; onDone: () => void }) {
  const { profile, update } = props;
  const enrolled = profile.enrollment === 'enrolled';
  const creditsError = profile.credits !== '' && !isNumberIn(profile.credits, 0, 30);
  const scoreError = profile.score !== '' && !isNumberIn(profile.score, 0, 100);

  return (
    <section>
      <Choices
        title="2027년 1학기에 나는"
        value={profile.enrollment}
        options={[
          ['first', '신입·편입·재입학'],
          ['enrolled', '재학·복학'],
        ]}
        onChange={(enrollment) => update({ enrollment })}
      />
      {enrolled && (
        <>
          <TextField
            variant="box"
            label="직전 학기 이수 학점"
            labelOption="sustain"
            placeholder="예: 15"
            inputMode="numeric"
            value={profile.credits}
            hasError={creditsError}
            help={creditsError ? '0에서 30 사이로 입력해 주세요' : undefined}
            onChange={(e) => update({ credits: e.target.value })}
          />
          <TextField
            variant="box"
            label="직전 학기 성적 (100점 만점)"
            labelOption="sustain"
            placeholder="예: 85"
            inputMode="decimal"
            value={profile.score}
            hasError={scoreError}
            help={scoreError ? '0에서 100 사이로 입력해 주세요' : undefined}
            onChange={(e) => update({ score: e.target.value })}
          />
          <label className="check">
            <Checkbox.Line checked={profile.lastTerm} onCheckedChange={(lastTerm) => update({ lastTerm })} />
            <span>졸업학기이거나 초과학기예요</span>
          </label>
        </>
      )}
      <Choices
        title="학자금 지원구간"
        value={profile.band}
        options={[
          ['basic', '기초·차상위'],
          ['ga', '가 (옛 1~3)'],
          ['na', '나 (옛 4~6)'],
          ['da', '다 (옛 7~8)'],
          ['ra', '라 (옛 9)'],
          ['ma', '마 (옛 10)'],
          ['unknown', '잘 몰라요'],
        ]}
        onChange={(band) => update({ band })}
      />
      <BandFinder onApply={(band) => update({ band })} />
      <Choices
        title="부모님 주소에서 학교까지"
        value={profile.distance}
        options={[
          ['far', '통학이 어려워요'],
          ['near', '통학할 수 있어요'],
          ['unknown', '잘 몰라요'],
        ]}
        onChange={(distance) => update({ distance })}
      />
      <Choices
        title="결혼 여부"
        value={profile.unmarried}
        options={[
          ['yes', '미혼'],
          ['no', '기혼'],
        ]}
        onChange={(unmarried) => update({ unmarried })}
      />
      <Button display="full" disabled={!isComplete(profile)} onClick={props.onDone}>
        내 장학금 확인하기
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
          <Button display="full" variant="weak" size="medium" onClick={() => void openLink(SIMULATOR_URL)}>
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
              <Button display="full" size="medium" onClick={() => props.onApply(found.band)}>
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
          <Button display="full" variant="weak" size="medium" onClick={() => void openLink(LIMITS_URL)}>
            공식 경곗값 확인하기
          </Button>
        </>
      )}
    </article>
  );
}

const EMPTY_NOTICES: NoticeFile = { sourceVersion: '', items: [] };

const isNoticeFile = (value: unknown) => Array.isArray((value as NoticeFile | null)?.items);

function Notices() {
  const [file, status] = useRemote<NoticeFile>(NOTICE_PATH, EMPTY_NOTICES, isNoticeFile);
  const [query, setQuery] = useState('');
  const [count, setCount] = useState(20);
  const now = Date.now();
  const word = query.trim();
  const matched = file.items.filter(
    (n) =>
      Date.parse(`${n.end}T23:59:59+09:00`) >= now &&
      [n.name, n.organization, n.qualification, n.region].some((text) => text.includes(word)),
  );

  return (
    <section>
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
      {matched.slice(0, count).map((n, i) => (
        <article key={`${n.organization}-${n.name}-${n.end}-${i}`} className="card">
          <div className="row">
            <h2>{n.name}</h2>
            <span className="badge dday">{deadlineLabel(`${n.end}T23:59:59+09:00`, now)}</span>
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
            <Button display="full" variant="weak" size="medium" onClick={() => void openLink(n.url)}>
              홈페이지에서 확인
            </Button>
          )}
        </article>
      ))}
      {matched.length > count && (
        <Button display="full" variant="weak" onClick={() => setCount(count + 20)}>
          더 보기
        </Button>
      )}
    </section>
  );
}

function Activities() {
  const now = Date.now();
  const [list, status] = useRemote<Activity[]>(ACTIVITY_PATH, ACTIVITIES, Array.isArray);
  const closed = (deadline: string | null) => deadline !== null && now > Date.parse(deadline);
  const items = [...list].sort((a, b) => Number(closed(a.deadline)) - Number(closed(b.deadline)));

  return (
    <section>
      <p className="summary">활동하고 장학금을 받는 프로그램이에요. 마감된 공고는 다음 모집을 준비할 때 참고하세요.</p>
      {status === 'stale' && <p className="note">최신 목록을 불러오지 못해 저장된 목록을 보여드려요.</p>}
      {items.map((a) => (
        <article key={a.id} className="card">
          <div className="row">
            <h2>{a.name}</h2>
            <span className={`badge ${closed(a.deadline) ? 'closed' : 'dday'}`}>
              {a.deadline ? deadlineLabel(a.deadline, now) : '학교별 일정'}
            </span>
          </div>
          <p className="summary">{a.host}</p>
          <p className="amount">{a.reward}</p>
          <p className="summary">{a.requirement}</p>
          <p className="summary">{a.period}</p>
          <Button display="full" variant="weak" size="medium" onClick={() => void openLink(a.source)}>
            {a.sourceLabel}
          </Button>
        </article>
      ))}
    </section>
  );
}

function Results(props: { profile: Profile; goProfile: () => void }) {
  if (!isComplete(props.profile)) {
    return (
      <section>
        <p className="empty">내 정보를 모두 입력하면 결과를 볼 수 있어요.</p>
        <Button display="full" onClick={props.goProfile}>
          입력하러 가기
        </Button>
      </section>
    );
  }

  const results = SCHOLARSHIPS.map((s) => ({ scholarship: s, result: evaluate(s.id, props.profile) })).sort(
    (a, b) => ORDER[a.result.state] - ORDER[b.result.state],
  );

  return (
    <section>
      {results.map(({ scholarship, result }) => (
        <article key={scholarship.id} className="card">
          <div className="row">
            <h2>{scholarship.name}</h2>
            <span className={`badge ${result.state}`}>{STATE_LABEL[result.state]}</span>
          </div>
          <p className="summary">{scholarship.summary}</p>
          {result.amount && result.state !== 'fail' && <p className="amount">{result.amount}</p>}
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
          <Button display="full" variant="weak" size="medium" onClick={() => void openLink(scholarship.source)}>
            한국장학재단 공식 안내
          </Button>
        </article>
      ))}
    </section>
  );
}

function Documents(props: { saved: Saved; setSaved: (next: (s: Saved) => Saved) => void }) {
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
      {SCHOLARSHIPS.map((s) => (
        <article key={s.id} className="card">
          <div className="row">
            <h2>{s.name}</h2>
            <span className="badge dday">{s.applyDeadline ? deadlineLabel(s.applyDeadline) : '일정 미확인'}</span>
          </div>
          {s.applyDeadline && <p className="summary">신청 {formatDeadline(s.applyDeadline)}까지</p>}
          {s.documentDeadline && (
            <p className="summary">
              서류·동의 {formatDeadline(s.documentDeadline)}까지 ({deadlineLabel(s.documentDeadline)})
            </p>
          )}
          {s.checklist.map((item) => (
            <label key={item.id} className="check">
              <Checkbox.Line checked={saved.done.includes(item.id)} onCheckedChange={(v) => toggle(item.id, v)} />
              <span>{item.label}</span>
            </label>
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
        <Button display="full" size="medium" disabled={!canAdd} onClick={add}>
          서류 추가하기
        </Button>
      </article>
    </section>
  );
}
