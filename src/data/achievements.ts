import type { Locale } from '@/lib/settings';
import type { Localized } from '@/lib/types';

/**
 * Achievements: permanent goals in up to three tiers. Add one by adding an entry
 * to ACHIEVEMENTS. If it needs a new number, add that to `metrics()` in
 * src/lib/progress.ts.
 */
export type Tier = 'bronze' | 'silver' | 'gold';
export type AchievementGroup = 'learn' | 'play' | 'habit' | 'collect';
export type AchievementMetric =
  | 'words'
  | 'idioms'
  | 'mastered'
  | 'games'
  | 'threeStars'
  | 'distinctGames'
  | 'streak'
  | 'quests'
  | 'items'
  | 'launcherStars';

export interface AchievementDef {
  id: string;
  group: AchievementGroup;
  metric: AchievementMetric;
  title: Localized;
  /** {n} = the tier's target. */
  goal: Localized;
  /** 'everyGame' = the number of games released so far. */
  tiers: { tier: Tier; target: number | 'everyGame' }[];
}

export const TIER_COINS: Record<Tier, number> = { bronze: 20, silver: 50, gold: 100 };

export const TIER_NAME: Record<Tier, Localized> = {
  bronze: { zh: '铜牌', en: 'Bronze' },
  silver: { zh: '银牌', en: 'Silver' },
  gold: { zh: '金牌', en: 'Gold' },
};

export const GROUPS: { id: AchievementGroup; name: Localized }[] = [
  { id: 'learn', name: { zh: '学习', en: 'Learning' } },
  { id: 'play', name: { zh: '游戏', en: 'Games' } },
  { id: 'habit', name: { zh: '坚持', en: 'Consistency' } },
  { id: 'collect', name: { zh: '收藏', en: 'Collection' } },
];

const tiers = (bronze: number, silver: number, gold: number): AchievementDef['tiers'] => [
  { tier: 'bronze', target: bronze },
  { tier: 'silver', target: silver },
  { tier: 'gold', target: gold },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'words', group: 'learn', metric: 'words', title: { zh: '词语大师', en: 'Word master' }, goal: { zh: '学会 {n} 个词语', en: 'Learn {n} words' }, tiers: tiers(25, 100, 200) },
  { id: 'idioms', group: 'learn', metric: 'idioms', title: { zh: '成语达人', en: 'Idiom expert' }, goal: { zh: '学会 {n} 个成语', en: 'Learn {n} idioms' }, tiers: tiers(10, 30, 54) },
  { id: 'mastered', group: 'learn', metric: 'mastered', title: { zh: '改错能手', en: 'Mistake fixer' }, goal: { zh: '清除 {n} 个错题', en: 'Clear {n} words from the mistake book' }, tiers: tiers(10, 30, 100) },

  { id: 'games', group: 'play', metric: 'games', title: { zh: '游戏迷', en: 'Game fan' }, goal: { zh: '玩 {n} 局游戏', en: 'Play {n} games' }, tiers: tiers(10, 50, 200) },
  { id: 'threeStars', group: 'play', metric: 'threeStars', title: { zh: '三星高手', en: 'Three-star pro' }, goal: { zh: '拿到 {n} 次三星', en: 'Get 3 stars {n} time(s)' }, tiers: tiers(1, 10, 50) },
  { id: 'launcher', group: 'play', metric: 'launcherStars', title: { zh: '神射手', en: 'Sharpshooter' }, goal: { zh: '在拼音弹弓收集 {n} 颗星', en: 'Collect {n} stars in Pinyin Launcher' }, tiers: tiers(18, 36, 54) },
  { id: 'allGames', group: 'play', metric: 'distinctGames', title: { zh: '全能玩家', en: 'All-rounder' }, goal: { zh: '玩过全部 {n} 款游戏', en: 'Play all {n} games' }, tiers: [{ tier: 'silver', target: 'everyGame' }] },

  { id: 'streak', group: 'habit', metric: 'streak', title: { zh: '连续打卡', en: 'Day streak' }, goal: { zh: '连续 {n} 天完成任务', en: 'Finish a quest {n} days in a row' }, tiers: tiers(3, 7, 30) },
  { id: 'quests', group: 'habit', metric: 'quests', title: { zh: '任务达人', en: 'Quest hero' }, goal: { zh: '完成 {n} 个每日任务', en: 'Finish {n} daily quests' }, tiers: tiers(10, 50, 150) },

  { id: 'items', group: 'collect', metric: 'items', title: { zh: '购物达人', en: 'Collector' }, goal: { zh: '购买 {n} 件商品', en: 'Buy {n} shop items' }, tiers: tiers(3, 10, 20) },
];

export const ACHIEVEMENT_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

/** Key used in the profile for an unlocked tier, e.g. "words.gold". */
export const tierKey = (id: string, tier: Tier) => `${id}.${tier}`;

/** Shop items that can only be earned, by tier key. */
export const ACHIEVEMENT_ITEMS: Record<string, string> = { 'streak.gold': 'frame.flame' };

/** "words.gold" -> "词语大师 · 金牌". */
export function achievementName(key: string, locale: Locale): string {
  const [id, tier] = key.split('.');
  const def = ACHIEVEMENT_BY_ID[id];
  return def && tier in TIER_NAME ? `${def.title[locale]} · ${TIER_NAME[tier as Tier][locale]}` : key;
}
