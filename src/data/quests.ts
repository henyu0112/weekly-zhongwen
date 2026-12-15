import type { Localized } from '@/lib/types';

/**
 * Daily quests: three a day, one of each kind. Add a quest by adding a line to
 * QUESTS; the daily rotation picks it up by itself.
 */
export type QuestKind = 'easy' | 'learn' | 'challenge';

/** What is counted. The counting itself is in src/lib/progress.ts. */
export type QuestMetric =
  | 'play' // games played (with at least a few answers)
  | 'distinctGames' // different games played today
  | 'correct' // correct answers in any game
  | 'newWords' // words answered correctly for the first time ever
  | 'listen' // different words listened to in the dictionary
  | 'mastered' // words cleared from the mistake book
  | 'threeStars' // games finished with 3 stars
  | 'noMistakes' // games with no wrong answer
  | 'gameCorrect' // correct answers in `game`
  | 'gameWords' // words completed in `game`
  | 'gameStars'; // stars earned in `game`

export interface QuestDef {
  id: string;
  kind: QuestKind;
  metric: QuestMetric;
  target: number;
  text: Localized;
  /** Where the "Go" button leads. */
  href: string;
  /** Only for quests about one game (catalog slug). */
  game?: string;
}

/** Coins per quest, for finishing all three, and for reaching a streak. */
export const QUEST_COINS: Record<QuestKind, number> = { easy: 15, learn: 20, challenge: 30 };
export const CHEST_COINS = 30;
export const STREAK_BONUS: { days: number; coins: number }[] = [
  { days: 3, coins: 20 },
  { days: 7, coins: 50 },
  { days: 30, coins: 200 },
];

export const QUEST_KINDS: QuestKind[] = ['easy', 'learn', 'challenge'];

/**
 * Practice mode counts for easy and learning quests, not for challenges.
 * Keep the number of quests per kind different (5 / 3 / 6), so the same three
 * don't keep turning up together.
 */
export const QUESTS: QuestDef[] = [
  { id: 'play2', kind: 'easy', metric: 'play', target: 2, href: '/games', text: { zh: '玩 2 局任意游戏', en: 'Play any 2 games' } },
  { id: 'distinct2', kind: 'easy', metric: 'distinctGames', target: 2, href: '/games', text: { zh: '玩 2 款不同的游戏', en: 'Play 2 different games' } },
  { id: 'correct30', kind: 'easy', metric: 'correct', target: 30, href: '/games', text: { zh: '在任意游戏答对 30 次', en: 'Get 30 correct answers in any game' } },
  { id: 'launch2', kind: 'easy', metric: 'play', target: 2, game: 'pinyin-launcher', href: '/games/pinyin-launcher', text: { zh: '玩 2 关拼音弹弓', en: 'Play 2 levels of Pinyin Launcher' } },
  { id: 'play3', kind: 'easy', metric: 'play', target: 3, href: '/games', text: { zh: '玩 3 局任意游戏', en: 'Play any 3 games' } },

  { id: 'newWords5', kind: 'learn', metric: 'newWords', target: 5, href: '/games', text: { zh: '学会 5 个新词语', en: 'Learn 5 new words' } },
  { id: 'listen5', kind: 'learn', metric: 'listen', target: 5, href: '/dictionary', text: { zh: '在词典听 5 个词语的发音', en: 'Listen to 5 words in the dictionary' } },
  { id: 'mastered2', kind: 'learn', metric: 'mastered', target: 2, href: '/games', text: { zh: '用「错题练习」清除 2 个错题', en: 'Clear 2 words with Mistake practice (错题练习)' } },

  { id: 'star3', kind: 'challenge', metric: 'threeStars', target: 1, href: '/games', text: { zh: '拿到一次三星', en: 'Finish a game with 3 stars' } },
  { id: 'slash25', kind: 'challenge', metric: 'gameCorrect', target: 25, game: 'hanzi-slash', href: '/games/hanzi-slash', text: { zh: '在汉字斩切对 25 个词语', en: 'Slice 25 correct words in Hanzi Slash' } },
  { id: 'perfect1', kind: 'challenge', metric: 'noMistakes', target: 1, href: '/games', text: { zh: '完成一局没有答错（至少答对 10 次）', en: 'Finish a game with no mistakes (10+ correct)' } },
  { id: 'snake8', kind: 'challenge', metric: 'gameWords', target: 8, game: 'hanzi-snake', href: '/games/hanzi-snake', text: { zh: '在汉字贪吃蛇拼出 8 个词语或成语', en: 'Build 8 words or idioms in Hanzi Snake' } },
  { id: 'launchStars5', kind: 'challenge', metric: 'gameStars', target: 5, game: 'pinyin-launcher', href: '/games/pinyin-launcher', text: { zh: '在拼音弹弓收集 5 颗星', en: 'Collect 5 stars in Pinyin Launcher' } },
  { id: 'pop20', kind: 'challenge', metric: 'gameCorrect', target: 20, game: 'word-pop', href: '/games/word-pop', text: { zh: '在汉字泡泡答对 20 题', en: 'Get 20 correct answers in Word Pop' } },
];

export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
