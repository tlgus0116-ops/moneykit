import { TextField } from '@toss/tds-mobile';
import { useState } from 'react';
import bundled from '../data/jobs.json';
import { JOB_PATH, useRemote } from './remote';

export interface Job {
  school: string;
  type: '교내' | '교외';
  place: string;
  work: string;
  location: string;
  term: string;
}

const BUNDLED = bundled as Job[];

const TYPES = ['전체', '교내', '교외'] as const;

export default function Jobs() {
  const [list, status] = useRemote<Job[]>(JOB_PATH, BUNDLED, Array.isArray);
  const [school, setSchool] = useState('');
  const [type, setType] = useState<(typeof TYPES)[number]>('전체');
  const [query, setQuery] = useState('');

  const schools = [...new Set(list.map((j) => j.school))].sort();
  const selected = schools.includes(school) ? school : (schools[0] ?? '');
  const word = query.trim();
  const matched = list.filter(
    (j) =>
      j.school === selected &&
      (type === '전체' || j.type === type) &&
      [j.place, j.work, j.location].some((text) => text.includes(word)),
  );

  if (schools.length === 0) {
    return (
      <section>
        {status === 'loading' ? (
          <p className="empty">근로지를 불러오는 중이에요.</p>
        ) : (
          <p className="empty">근로지 목록을 준비하고 있어요.</p>
        )}
      </section>
    );
  }

  return (
    <section>
      <div className="choices">
        {schools.map((name) => (
          <button key={name} type="button" className="chip" aria-pressed={selected === name} onClick={() => setSchool(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="choices">
        {TYPES.map((name) => (
          <button key={name} type="button" className="chip" aria-pressed={type === name} onClick={() => setType(name)}>
            {name}
          </button>
        ))}
      </div>
      <TextField
        variant="box"
        label="근로지 찾기"
        labelOption="sustain"
        placeholder="기관 이름, 하는 일"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="summary">{matched.length}곳 · 모집 여부는 학교 공지에서 확인해 주세요.</p>
      {matched.map((j, i) => (
        <article key={`${j.type}-${j.place}-${i}`} className="card">
          <div className="row">
            <h2>{j.place}</h2>
            <span className="badge dday">{j.type}</span>
          </div>
          <p className="summary">{j.work}</p>
          <p className="summary">
            {[j.location, j.term].filter(Boolean).join(' · ')}
          </p>
        </article>
      ))}
    </section>
  );
}
