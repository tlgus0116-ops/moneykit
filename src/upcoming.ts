import bundled from '../data/upcoming.json';

export interface Upcoming {
  id: string;
  name: string;
  host: string;
  reward: string;
  expected: string;
  last: string;
  about: string;
  prepare: string[];
  source: string;
}

export const UPCOMING: Upcoming[] = bundled;
