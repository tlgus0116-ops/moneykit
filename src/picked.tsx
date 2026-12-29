import { Checkbox } from '@toss/tds-mobile';
import { ACTIVITIES, type Activity } from './activities';
import { deadlineLabel, formatDeadline } from './date';
import { ACTIVITY_PATH, EMPTY_NOTICES, NOTICE_PATH, isNoticeFile, noticeDeadline, noticeId, useRemote, type NoticeFile } from './remote';
import { openLink, type Saved } from './storage';

export type SetSaved = (next: (s: Saved) => Saved) => void;

export function togglePicked(s: Saved, id: string): Saved {
  if (!s.picked.includes(id)) return { ...s, picked: [...s.picked, id] };
  return {
    ...s,
    picked: s.picked.filter((p) => p !== id),
    done: s.done.filter((d) => !d.startsWith(`pick:${id}:`)),
  };
}

export function PickButton({ name, picked, onToggle }: { name: string; picked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="pick"
      aria-pressed={picked}
      aria-label={picked ? `${name} 서류에서 빼기` : `${name} 서류에 담기`}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="11" />
        <path d="M7 12.5l3.5 3.5L17 9" />
      </svg>
    </button>
  );
}

interface Plan {
  id: string;
  name: string;
  badge: string;
  when: string;
  steps: { label: string; go?: string }[];
  url: string;
  end: number;
}

function planOf(id: string, name: string, deadline: string | null, docs: string[] | undefined, url: string): Plan {
  return {
    id,
    name,
    badge: deadline ? deadlineLabel(deadline) : '학교별 일정',
    when: deadline
      ? `마감 ${deadline.includes('T23:59:59') ? formatDeadline(deadline).replace(/ \d{2}:\d{2}$/, '') : formatDeadline(deadline)}`
      : '일정은 학교마다 달라요',
    steps: [
      { label: '공고에서 자격 확인하기', go: url && '공고' },
      ...(docs ?? ['제출 서류 준비하기']).map((label) => ({ label })),
      { label: '지원하기', go: url && '지원' },
    ],
    url,
    end: deadline ? Date.parse(deadline) : Infinity,
  };
}

function usePlans(picked: string[]): Plan[] {
  const [activities] = useRemote<Activity[]>(ACTIVITY_PATH, ACTIVITIES, Array.isArray);
  const [notices] = useRemote<NoticeFile>(NOTICE_PATH, EMPTY_NOTICES, isNoticeFile);
  return [
    ...activities.map((a) => planOf(a.id, a.name, a.deadline, a.docs, a.source)),
    ...notices.items.map((n) => planOf(noticeId(n), `${n.organization} ${n.name}`, n.varies ? null : noticeDeadline(n), n.docs, n.url)),
  ]
    .filter((plan) => picked.includes(plan.id))
    .sort((a, b) => (a.end === b.end ? 0 : a.end - b.end));
}

export function PickedBar({ picked, goDocs }: { picked: string[]; goDocs: () => void }) {
  const plans = usePlans(picked);
  if (plans.length === 0) return null;

  return (
    <div className="picked-bar">
      <button type="button" onClick={goDocs}>
        <span>{plans.length}개 담았어요</span>
        <b>서류에서 챙기기 ›</b>
      </button>
    </div>
  );
}

export function PickedList(props: { saved: Saved; setSaved: SetSaved; goNotice: () => void; goActivity: () => void }) {
  const { saved, setSaved } = props;
  const plans = usePlans(saved.picked);

  const check = (key: string, on: boolean) =>
    setSaved((s) => ({ ...s, done: on ? [...s.done, key] : s.done.filter((d) => d !== key) }));

  return (
    <div className="group picked">
      <h2>
        내가 담은 공고·활동
        <span>{plans.length}개</span>
      </h2>
      {plans.length === 0 && (
        <div className="card empty-pick">
          <strong>아직 담은 게 없어요</strong>
          <span className="summary">공고나 대외활동에서 동그라미를 누르면 여기서 서류를 챙길 수 있어요.</span>
          <div className="empty-links">
            <button type="button" className="go" onClick={props.goNotice}>
              장학 공고 ›
            </button>
            <button type="button" className="go" onClick={props.goActivity}>
              대외활동 ›
            </button>
          </div>
        </div>
      )}
      {plans.map((plan) => {
        const keys = plan.steps.map((step) => `pick:${plan.id}:${step.label}`);
        const count = keys.filter((key) => saved.done.includes(key)).length;
        return (
          <article key={plan.id} className="card">
            <div className="row">
              <h2>{plan.name}</h2>
              <span className={`badge ${plan.badge === '마감' ? 'closed' : 'dday'}`}>{plan.badge}</span>
            </div>
            <div className="row">
              <p className="summary">
                {plan.when} · {keys.length}개 중 {count}개 완료
              </p>
              <button type="button" className="remove" aria-label={`${plan.name} 빼기`} onClick={() => setSaved((s) => togglePicked(s, plan.id))}>
                빼기
              </button>
            </div>
            <div className="bar">
              <i style={{ width: `${(count / keys.length) * 100}%` }} />
            </div>
            {plan.steps.map((step, index) => {
              const key = keys[index];
              return (
                <div key={key} className="task">
                  <label className="check">
                    <Checkbox.Line checked={saved.done.includes(key)} onCheckedChange={(on) => check(key, on)} />
                    <span>{step.label}</span>
                  </label>
                  {step.go && (
                    <button type="button" className="go" aria-label={`${plan.name} ${step.label} 페이지로 이동`} onClick={() => void openLink(plan.url)}>
                      {step.go} ›
                    </button>
                  )}
                </div>
              );
            })}
          </article>
        );
      })}
    </div>
  );
}
