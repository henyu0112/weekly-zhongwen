import { computeRewards, type RewardSummary } from './economy';
import { emit } from './events';
import { localDay, profileStore } from './profile';
import type { GameResult } from './types';

/**
 * Records a finished game in the profile: stats, best score, mistake book,
 * learned words, and (when the game has rewards on) XP, level and coins.
 * Returns what was earned so the game can show it.
 */
export function recordGameResult(r: GameResult, opts: { rewards: boolean }): RewardSummary | null {
  let summary: RewardSummary | null = null;
  let newWords = 0;
  let mastered = 0;
  let firstClear = false;
  const idle = r.correct + r.wrong === 0;

  profileStore.set((p) => {
    const mistakes = { ...p.mistakes };
    for (const id of r.mistakeIds ?? []) {
      mistakes[id] = { count: (mistakes[id]?.count ?? 0) + 1, lastAt: r.completedAt };
    }
    mastered = 0;
    for (const id of r.masteredIds ?? []) {
      if (mistakes[id]) mastered++;
      delete mistakes[id];
    }

    const wordsLearned = { ...p.wordsLearned };
    newWords = 0;
    for (const id of new Set(r.correctIds ?? [])) {
      if (!wordsLearned[id]) {
        wordsLearned[id] = 1;
        newWords++;
      }
    }

    // A game left idle earns nothing and doesn't count as played.
    if (idle) return { ...p, mistakes };

    // Level-based games keep the best stars per level; clearing one the first time earns a bonus.
    const gameLevels = p.levels?.[r.gameSlug] ?? {};
    const before = r.levelId ? (gameLevels[r.levelId] ?? 0) : 0;
    firstClear = !!r.levelId && (r.stars ?? 0) > 0 && before === 0;
    const levels = r.levelId
      ? { ...p.levels, [r.gameSlug]: { ...gameLevels, [r.levelId]: Math.max(before, r.stars ?? 0) } }
      : p.levels;

    const next = {
      ...p,
      levels,
      mistakes,
      wordsLearned,
      stats: {
        gamesPlayed: p.stats.gamesPlayed + 1,
        bestScores: {
          ...p.stats.bestScores,
          [r.gameSlug]: Math.max(p.stats.bestScores[r.gameSlug] ?? 0, r.score),
        },
        lastPlayedAt: r.completedAt,
      },
      totals: {
        ...p.totals,
        correct: p.totals.correct + r.correct,
        answered: p.totals.answered + r.correct + r.wrong,
      },
      recent: [r, ...p.recent].slice(0, 20),
    };

    if (!opts.rewards) return next;

    const today = localDay();
    summary = computeRewards(
      {
        correct: r.correct,
        newWords,
        mastered: r.masteredIds?.length ?? 0,
        perfectRounds: r.perfectRounds ?? 0,
        stars: r.stars ?? 0,
        practice: !!r.practice,
        difficulty: r.difficulty,
        firstClear,
      },
      { xpBefore: p.xp, dailyAvailable: p.lastDailyBonus !== today },
    );
    const gotDaily = summary.lines.some((l) => l.key === 'daily');

    return {
      ...next,
      xp: summary.xpAfter,
      level: summary.levelAfter,
      coins: p.coins + summary.coins,
      lastDailyBonus: gotDaily ? today : p.lastDailyBonus,
      totals: {
        ...next.totals,
        xpEarned: p.totals.xpEarned + summary.xp,
        coinsEarned: p.totals.coinsEarned + summary.coins,
      },
      ledger: [
        { at: r.completedAt, kind: 'game' as const, ref: r.gameSlug, xp: summary.xp, coins: summary.coins },
        ...p.ledger,
      ].slice(0, 100),
    };
  });

  if (!idle) emit('game_recorded', { result: r, newWords, mastered });
  return summary;
}
