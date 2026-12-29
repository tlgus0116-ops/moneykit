import bundled from '../data/activities.json';

export interface Activity {
  id: string;
  name: string;
  category?: string;
  limit?: string;
  host: string;
  reward: string;
  requirement: string;
  period: string;
  deadline: string | null;
  source: string;
  sourceLabel: string;
  docs?: string[];
}

export const ACTIVITIES: Activity[] = bundled;
