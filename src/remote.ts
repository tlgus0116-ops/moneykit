import { useEffect, useState } from 'react';

const BASE = 'https://raw.githubusercontent.com/tlgus0116-ops/moneykit/main';

export interface Notice {
  organization: string;
  name: string;
  grade: string;
  income: string;
  support: string;
  qualification: string;
  region: string;
  url: string;
  start: string;
  end: string;
  university: string;
  docs?: string[];
  varies?: boolean;
}

export interface NoticeFile {
  sourceVersion: string;
  items: Notice[];
}

export const NOTICE_PATH = 'public-data/scholarships.json';
export const ACTIVITY_PATH = 'data/activities.json';
export const UPCOMING_PATH = 'data/upcoming.json';
export const PARTNER_PATH = 'data/partner.json';
export const JOB_PATH = 'data/jobs.json';
export const SCHOOL_PATH = 'data/schools.json';

export const EMPTY_NOTICES: NoticeFile = { sourceVersion: '', items: [] };

export const isNoticeFile = (value: unknown) => Array.isArray((value as NoticeFile | null)?.items);

export const noticeId = (n: Notice) => `notice:${n.organization}|${n.name}`.replace(/\s/g, '');

export const noticeDeadline = (n: Notice) => `${n.end}T23:59:59+09:00`;

export type Status = 'loading' | 'fresh' | 'stale';

export function useRemote<T>(path: string, fallback: T, valid: (value: unknown) => boolean): [T, Status] {
  const [data, setData] = useState<T>(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(`janghak-kick:${path}`) ?? 'null');
      return valid(cached) ? (cached as T) : fallback;
    } catch {
      return fallback;
    }
  });
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let alive = true;
    fetch(`${BASE}/${path}`, { cache: 'no-cache', signal: AbortSignal.timeout(10_000) })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`${response.status}`))))
      .then((value: unknown) => {
        if (!valid(value)) throw new Error('invalid');
        if (!alive) return;
        setData(value as T);
        setStatus('fresh');
        try {
          localStorage.setItem(`janghak-kick:${path}`, JSON.stringify(value));
        } catch {
          return;
        }
      })
      .catch(() => alive && setStatus('stale'));
    return () => {
      alive = false;
    };
  }, [path]);

  return [data, status];
}
