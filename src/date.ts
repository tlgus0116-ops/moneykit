const DAY = 86_400_000;
const KST = 9 * 3_600_000;

const dayNumber = (time: number) => Math.floor((time + KST) / DAY);

export function deadlineLabel(deadline: string, now: number = Date.now()): string {
  const end = Date.parse(deadline);
  if (now > end) return '마감';
  const days = dayNumber(end) - dayNumber(now);
  return days === 0 ? 'D-DAY' : `D-${days}`;
}

export function formatDeadline(deadline: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(deadline));
}

export function expiryDate(issued: string, validDays: number): string {
  return new Date(Date.parse(`${issued}T00:00:00Z`) + validDays * DAY).toISOString().slice(0, 10);
}
