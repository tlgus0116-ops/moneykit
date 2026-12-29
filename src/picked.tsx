import { Checkbox } from '@toss/tds-mobile';
import { ACTIVITIES, type Activity } from './activities';
import { deadlineLabel, formatDeadline } from './date';
import { ACTIVITY_PATH, useRemote } from './remote';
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
}

function planOf(a: Activity): Plan {
  return {
    id: a.id,
    name: a.name,
    badge: a.deadline ? deadlineLabel(a.deadline) : '학교별 일정',
    when: a.deadline
      ? `마감 ${a.deadline.includes('T23:59:59') ? formatDeadline(a.deadline).replace(/ \d{2}:\d{2}$/, '') : formatDeadline(a.deadline)}`
      : '일정은 학교마다 달라요',
    steps: [
      { label: '공고에서 자격 확인하기', go: '공고' },
      ...(a.docs ?? ['제출 서류 준비하기']).map((label) => ({ label })),
      { label: '지원하기', go: '지원' },
    ],
    url: a.source,
  };
}

export function PickedList({ saved, setSaved, goActivity }: { saved: Saved; setSaved: SetSaved; goActivity: () => void }) {
  const [activities] = useRemote<Activity[]>(ACTIVITY_PATH, ACTIVITIES, Array.isArray);
  const plans = activities.filter((a) => saved.picked.includes(a.id)).map(planOf);

  const check = (key: string, on: boolean) =>
    setSaved((s) => ({ ...s, done: on ? [...s.done, key] : s.done.filter((d) => d !== key) }));

  return (
    <div className="group picked">
      <h2>
        내가 담은 활동
        <span>{plans.length}개</span>
      </h2>
      {plans.length === 0 && (
        <button type="button" className="card empty-pick" onClick={goActivity}>
          <strong>아직 담은 활동이 없어요</strong>
          <span className="summary">대외활동에서 동그라미를 누르면 여기서 챙길 수 있어요.</span>
          <span className="more">활동 고르러 가기</span>
        </button>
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
