const SCHOOL = /^\[([^\]]+대)\]\s*/;

export const schoolOf = (name: string): string => SCHOOL.exec(name)?.[1] ?? '';

export const withoutSchool = (name: string): string => name.replace(SCHOOL, '');

export function groupBySchool<T extends { name: string }>(items: T[], common: string): { title: string; items: T[] }[] {
  const schools = [...new Set(items.map((item) => schoolOf(item.name)))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko'));
  return [
    { title: common, items: items.filter((item) => !schoolOf(item.name)) },
    ...schools.map((school) => ({ title: `${school} 학생만`, items: items.filter((item) => schoolOf(item.name) === school) })),
  ].filter((group) => group.items.length > 0);
}
