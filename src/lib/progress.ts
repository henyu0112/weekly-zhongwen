import { ACHIEVEMENTS, ACHIEVEMENT_ITEMS, TIER_COINS, tierKey, type AchievementDef, type AchievementMetric } from '@/data/achievements';
import { CHEST_COINS, QUESTS, QUEST_BY_ID, QUEST_COINS, QUEST_KINDS, STREAK_BONUS, type QuestDef, type QuestKind } from '@/data/quests';
import { SHOP_ITEM_BY_ID } from '@/data/shop';
import { WORDS, WORD_BY_ID } from '@/data/words';
import { GAMES, getGame, isPlayable } from '@/games/catalog';
import { FEATURES } from './config';
import { emit, on, type PlatformEvents, type ProgressNotice } from './events';
import { localDay, profileStore, shiftDay, type LedgerEntry, type PlayerProfile } from './profile';
import { chestState, questRows } from './quests';

/**
 * Daily quests, streaks and achievements.
 *
 * Listens to the event bus (a game was recorded, a word was listened to, an item
 * was bought) and updates the profile. Games know nothing about any of this.
 * Everything is a pure profile -> profile step, so it can move to a server later.
 */

/** A game needs this many answers before it counts as "played" for a quest. */
const MIN_ANSWERS = 5;
/** "No mistakes" needs a real game, not one lucky answer. */
const MIN_CORRECT_FOR_PERFECT = 10;

// ---------- small profile steps ----------
function credit(p: PlayerProfile, coins: number, kind: LedgerEntry['kind'], ref: string): PlayerProfile {
  return {
    ...p,
    coins: p.coins + coins,
    totals: { ...p.totals, coinsEarned: p.totals.coinsEarned + coins },
    ledger: [{ at: new Date().toISOString(), kind, ref, xp: 0, coins }, ...p.ledger].slice(0, 100),
  };
}

const countersOf = (p: PlayerProfile) => p.counters ?? { mastered: 0, threeStars: 0, questsDone: 0 };

const releasedGames = () => GAMES.filter((g) => isPlayable(g, FEATURES.devTools) && g.releaseDate <= localDay());

// ---------- picking the day's quests ----------
const dayNumber = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

/** Can this player actually finish the quest today? */
function possible(q: QuestDef, p: PlayerProfile): boolean {
  if (q.game) {
    const game = getGame(q.game);
    if (!game || !isPlayable(game, FEATURES.devTools) || game.releaseDate > localDay()) return false;
  }
  if (q.metric === 'newWords') return WORDS.length - Object.keys(p.wordsLearned).length >= q.target;
  if (q.metric === 'mastered') return Object.keys(p.mistakes).filter((id) => WORD_BY_ID[id]).length >= q.target;
  if (q.metric === 'distinctGames') return releasedGames().length >= q.target;
  return true;
}

/** Progress already made today, for quests that count different games or words. */
function startingProgress(q: QuestDef, daily: PlayerProfile['daily']): number {
  if (q.metric === 'distinctGames') return daily?.games.length ?? 0;
  if (q.metric === 'listen') return daily?.listened.length ?? 0;
  return 0;
}

/**
 * The day's quest of one kind. The date decides where in the list to start, so
 * everyone gets the same quest unless they can't do it (e.g. an empty mistake book).
 */
function pickQuest(kind: QuestKind, p: PlayerProfile, index: number): QuestDef {
  const pool = QUESTS.filter((q) => q.kind === kind);
  for (let i = 0; i < pool.length; i++) {
    const q = pool[(index + i) % pool.length];
    if (possible(q, p)) return q;
  }
  return pool[index % pool.length];
}

/** Starts a new day: pays out anything left unclaimed, then picks new quests. */
function ensureToday(p: PlayerProfile, notices: ProgressNotice[]): PlayerProfile {
  const today = localDay();
  if (p.daily?.day === today) return p;

  let next = p;
  if (!next.counters) {
    // First run: give credit for what the recent-games list still remembers.
    next = {
      ...next,
      counters: {
        mastered: p.recent.reduce((n, r) => n + (r.masteredIds?.length ?? 0), 0),
        threeStars: p.recent.filter((r) => r.stars === 3 && !r.practice).length,
        questsDone: 0,
      },
    };
  }

  let carried = 0;
  for (const row of questRows(next)) {
    if (!row.claimable) continue;
    carried += row.coins;
    next = credit(next, row.coins, 'quest', row.def.id);
  }
  if (chestState(next).claimable) {
    carried += CHEST_COINS;
    next = credit(next, CHEST_COINS, 'quest', 'chest');
  }
  if (carried > 0) notices.push({ type: 'carried', coins: carried });

  const index = dayNumber(today) + (p.devDayOffset ?? 0);
  return {
    ...next,
    daily: {
      day: today,
      quests: QUEST_KINDS.map((kind) => ({ id: pickQuest(kind, next, index).id, progress: 0, claimed: false })),
      chestClaimed: false,
      rerolled: false,
      games: [],
      listened: [],
    },
  };
}

// ---------- quest progress ----------
/** One quest was just finished: count it and keep the streak going. */
function finishQuest(p: PlayerProfile, id: string, notices: ProgressNotice[]): PlayerProfile {
  const counters = countersOf(p);
  let next: PlayerProfile = { ...p, counters: { ...counters, questsDone: counters.questsDone + 1 } };
  notices.push({ type: 'quest', id });

  const today = localDay();
  if (next.streak.lastDay !== today) {
    const days = next.streak.lastDay === shiftDay(today, -1) ? next.streak.days + 1 : 1;
    next = { ...next, streak: { days, best: Math.max(next.streak.best, days), lastDay: today } };
    const bonus = STREAK_BONUS.find((b) => b.days === days);
    if (bonus) {
      next = credit(next, bonus.coins, 'streak', String(days));
      notices.push({ type: 'streak', days, coins: bonus.coins });
    }
  }
  return next;
}

/** Sets each unfinished quest's progress using `value(quest, current progress)`. */
function advance(
  p: PlayerProfile,
  notices: ProgressNotice[],
  value: (q: QuestDef, progress: number) => number,
): PlayerProfile {
  if (!p.daily) return p;
  const finished: string[] = [];
  const quests = p.daily.quests.map((item) => {
    const def = QUEST_BY_ID[item.id];
    if (!def || item.progress >= def.target) return item;
    const progress = Math.min(def.target, value(def, item.progress));
    if (progress >= def.target) finished.push(item.id);
    return progress === item.progress ? item : { ...item, progress };
  });
  const next: PlayerProfile = { ...p, daily: { ...p.daily, quests } };
  return finished.reduce((acc, id) => finishQuest(acc, id, notices), next);
}

function afterGame(
  p: PlayerProfile,
  { result: r, newWords, mastered }: PlatformEvents['game_recorded'],
  notices: ProgressNotice[],
): PlayerProfile {
  const counters = countersOf(p);
  const threeStars = r.stars === 3 && !r.practice;
  // A level of a level-based game is short (about 3 answers), so one answer is enough there.
  const played = r.correct + r.wrong >= (r.levelId ? 1 : MIN_ANSWERS);
  const games = p.daily!.games;
  const next: PlayerProfile = {
    ...p,
    counters: {
      ...counters,
      mastered: counters.mastered + mastered,
      threeStars: counters.threeStars + (threeStars ? 1 : 0),
    },
    daily: { ...p.daily!, games: played && !games.includes(r.gameSlug) ? [...games, r.gameSlug] : games },
  };

  return advance(next, notices, (q, now) => {
    if (q.kind === 'challenge' && r.practice) return now;
    if (q.game && q.game !== r.gameSlug) return now;
    switch (q.metric) {
      case 'play':
        return now + (played ? 1 : 0);
      case 'distinctGames':
        return next.daily!.games.length;
      case 'correct':
      case 'gameCorrect':
        return now + r.correct;
      case 'newWords':
        return now + newWords;
      case 'mastered':
        return now + mastered;
      case 'threeStars':
        return now + (threeStars ? 1 : 0);
      case 'noMistakes':
        return now + (r.wrong === 0 && r.correct >= MIN_CORRECT_FOR_PERFECT ? 1 : 0);
      case 'gameWords':
        return now + r.vocabIds.length;
      case 'gameStars':
        return now + (r.stars ?? 0);
      default:
        return now;
    }
  });
}

function afterListen(p: PlayerProfile, id: string, notices: ProgressNotice[]): PlayerProfile {
  const listened = p.daily!.listened;
  if (listened.includes(id)) return p;
  const next: PlayerProfile = { ...p, daily: { ...p.daily!, listened: [...listened, id] } };
  return advance(next, notices, (q, now) => (q.metric === 'listen' ? listened.length + 1 : now));
}

// ---------- achievements ----------
/** The number behind each achievement. */
export function metrics(p: PlayerProfile): Record<AchievementMetric, number> {
  const counters = countersOf(p);
  const learned = Object.keys(p.wordsLearned);
  return {
    words: learned.length,
    idioms: learned.filter((id) => WORD_BY_ID[id]?.pos === 'idiom').length,
    mastered: counters.mastered,
    games: p.stats.gamesPlayed,
    threeStars: counters.threeStars,
    distinctGames: releasedGames().filter((g) => g.slug in p.stats.bestScores).length,
    streak: p.streak.best,
    quests: counters.questsDone,
    items: p.inventory.filter((id) => (SHOP_ITEM_BY_ID[id]?.price ?? 0) > 0).length,
    launcherStars: Object.values(p.levels?.['pinyin-launcher'] ?? {}).reduce((n, s) => n + s, 0),
  };
}

export const targetOf = (tier: AchievementDef['tiers'][number]): number =>
  tier.target === 'everyGame' ? releasedGames().length : tier.target;

/** Unlocks every tier that has been reached, with its coins. */
function unlock(p: PlayerProfile, notices: ProgressNotice[]): PlayerProfile {
  const m = metrics(p);
  let next = p;
  for (const def of ACHIEVEMENTS) {
    for (const t of def.tiers) {
      const key = tierKey(def.id, t.tier);
      if (next.achievements[key] || m[def.metric] < targetOf(t)) continue;
      next = { ...next, achievements: { ...next.achievements, [key]: new Date().toISOString() } };
      next = credit(next, TIER_COINS[t.tier], 'achievement', key);
      notices.push({ type: 'achievement', id: def.id, tier: t.tier, coins: TIER_COINS[t.tier] });
    }
  }
  for (const [key, item] of Object.entries(ACHIEVEMENT_ITEMS)) {
    if (next.achievements[key] && !next.inventory.includes(item)) next = { ...next, inventory: [...next.inventory, item] };
  }
  return next;
}

// ---------- applying changes ----------
type Step = (p: PlayerProfile, notices: ProgressNotice[]) => PlayerProfile;

function commit(step: Step = (p) => p): void {
  const notices: ProgressNotice[] = [];
  profileStore.set((p) => unlock(step(ensureToday(p, notices), notices), notices));
  if (notices.length) emit('progress', notices);
}

export function claimQuest(id: string): void {
  commit((p) => {
    const row = questRows(p).find((r) => r.def.id === id);
    if (!row?.claimable) return p;
    const quests = p.daily!.quests.map((q) => (q.id === id ? { ...q, claimed: true } : q));
    return credit({ ...p, daily: { ...p.daily!, quests } }, row.coins, 'quest', id);
  });
}

export function claimChest(): void {
  commit((p) =>
    chestState(p).claimable ? credit({ ...p, daily: { ...p.daily!, chestClaimed: true } }, CHEST_COINS, 'quest', 'chest') : p,
  );
}

/** The quest that would replace this one, or null if there is nothing to swap to. */
function replacementFor(p: PlayerProfile, id: string): QuestDef | null {
  const def = QUEST_BY_ID[id];
  if (!def) return null;
  const pool = QUESTS.filter((q) => q.kind === def.kind);
  const at = pool.indexOf(def);
  for (let i = 1; i < pool.length; i++) {
    const q = pool[(at + i) % pool.length];
    if (possible(q, p) && startingProgress(q, p.daily) < q.target) return q;
  }
  return null;
}

/** Swaps one unfinished quest for another of the same kind. Once a day. */
export function rerollQuest(id: string): void {
  commit((p) => {
    const row = questRows(p).find((r) => r.def.id === id);
    if (!row || row.done || p.daily!.rerolled) return p;
    const next = replacementFor(p, id);
    if (!next) return p;
    const quests = p.daily!.quests.map((q) =>
      q.id === id ? { id: next.id, progress: startingProgress(next, p.daily), claimed: false } : q,
    );
    return { ...p, daily: { ...p.daily!, quests, rerolled: true } };
  });
}

/** Starts listening. Called once from Providers; returns a function that stops it. */
export function startProgress(): () => void {
  const newDay = () => {
    if (profileStore.get().daily?.day !== localDay()) commit();
  };
  commit();

  const stops = [
    on('game_recorded', (e) => commit((p, n) => afterGame(p, e, n))),
    on('word_listened', ({ id }) => commit((p, n) => afterListen(p, id, n))),
    on('item_bought', () => commit()),
    // A reset or a restored backup can leave the profile without today's quests.
    profileStore.subscribe(() => queueMicrotask(newDay)),
  ];
  const timer = setInterval(newDay, 30_000);
  document.addEventListener('visibilitychange', newDay);
  return () => {
    stops.forEach((stop) => stop());
    clearInterval(timer);
    document.removeEventListener('visibilitychange', newDay);
  };
}

// ---------- testing tools (Settings, staging only) ----------
export const devProgress = {
  finishQuests: () => commit((p, n) => advance(p, n, (q) => q.target)),
  /** Makes today look like yesterday, so a new day starts straight away. */
  nextDay: () => {
    profileStore.set((p) => ({
      ...p,
      devDayOffset: (p.devDayOffset ?? 0) + 1,
      daily: p.daily && { ...p.daily, day: shiftDay(p.daily.day, -1) },
      streak: { ...p.streak, lastDay: p.streak.lastDay && shiftDay(p.streak.lastDay, -1) },
    }));
    commit();
  },
  reset: () => {
    profileStore.set({
      daily: undefined,
      streak: { days: 0, best: 0 },
      counters: { mastered: 0, threeStars: 0, questsDone: 0 },
      achievements: {},
      devDayOffset: 0,
    });
    commit();
  },
};
