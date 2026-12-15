import { CHEST_COINS, QUEST_BY_ID, QUEST_COINS, STREAK_BONUS, type QuestDef } from '@/data/quests';
import { localDay, shiftDay, type DailyQuest, type PlayerProfile } from './profile';

/**
 * Read-only helpers for showing quests. Kept separate from progress.ts (which
 * needs the whole word database) so the header stays light.
 */
export interface QuestRow {
  def: QuestDef;
  item: DailyQuest;
  done: boolean;
  claimable: boolean;
  coins: number;
}

export function questRows(p: PlayerProfile): QuestRow[] {
  return (p.daily?.quests ?? []).flatMap((item) => {
    const def = QUEST_BY_ID[item.id];
    if (!def) return [];
    const done = item.progress >= def.target;
    return [{ def, item, done, claimable: done && !item.claimed, coins: QUEST_COINS[def.kind] }];
  });
}

export function chestState(p: PlayerProfile) {
  const rows = questRows(p);
  const done = rows.filter((r) => r.done).length;
  const ready = rows.length > 0 && done === rows.length;
  const claimed = !!p.daily?.chestClaimed;
  return { done, total: rows.length, claimed, claimable: ready && !claimed, coins: CHEST_COINS };
}

/** Number of rewards waiting to be collected (the red dot). */
export function claimableCount(p: PlayerProfile): number {
  return questRows(p).filter((r) => r.claimable).length + (chestState(p).claimable ? 1 : 0);
}

/** Days in a row, or 0 once a whole day has been missed. */
export function currentStreak(p: PlayerProfile): { days: number; today: boolean } {
  const today = localDay();
  const { days, lastDay } = p.streak;
  if (lastDay === today) return { days, today: true };
  if (lastDay === shiftDay(today, -1)) return { days, today: false };
  return { days: 0, today: false };
}

/** The next streak bonus to reach, or null after the last one. */
export const nextStreakBonus = (days: number) => STREAK_BONUS.find((b) => b.days > days) ?? null;
