import type { Tier } from '@/data/achievements';
import type { GameResult } from './types';

/** Something worth telling the player about, shown as a toast. */
export type ProgressNotice =
  | { type: 'quest'; id: string }
  | { type: 'streak'; days: number; coins: number }
  | { type: 'achievement'; id: string; tier: Tier; coins: number }
  /** Yesterday's finished quests that were never claimed, paid out automatically. */
  | { type: 'carried'; coins: number };

/**
 * A minimal typed event bus.
 *
 * Games never know about XP, coins or quests. They just report what happened;
 * quests and achievements (src/lib/progress.ts) subscribe here.
 */
export interface PlatformEvents {
  game_started: { gameSlug: string };
  answer: { gameSlug: string; correct: boolean };
  game_completed: GameResult;
  /** The result has been saved to the profile. `mastered` counts words that really left the mistake book. */
  game_recorded: { result: GameResult; newWords: number; mastered: number };
  word_listened: { id: string };
  item_bought: { id: string };
  progress: ProgressNotice[];
  daily_visit: { date: string };
}

type Handler<K extends keyof PlatformEvents> = (payload: PlatformEvents[K]) => void;

// Loosely typed storage; the public on()/emit() signatures keep callers type-safe.
const handlers = new Map<keyof PlatformEvents, Set<(payload: never) => void>>();

export function on<K extends keyof PlatformEvents>(event: K, handler: Handler<K>): () => void {
  const set = handlers.get(event) ?? new Set<(payload: never) => void>();
  handlers.set(event, set);
  set.add(handler);
  return () => {
    set.delete(handler);
  };
}

export function emit<K extends keyof PlatformEvents>(event: K, payload: PlatformEvents[K]): void {
  handlers.get(event)?.forEach((h) => (h as Handler<K>)(payload));
}
