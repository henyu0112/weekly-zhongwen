import type { Localized } from '@/lib/types';

export type TopicId =
  | 'vocabulary'
  | 'characters'
  | 'pinyin'
  | 'idioms'
  | 'sentences'
  | 'wordtypes'
  | 'antonyms';

/** Icons for each topic live in components/TopicIcon.tsx. */
export const TOPICS: Record<TopicId, { label: Localized }> = {
  vocabulary: { label: { en: 'Vocabulary', zh: '词汇' } },
  wordtypes: { label: { en: 'Word types', zh: '词性' } },
  antonyms: { label: { en: 'Antonyms', zh: '反义词' } },
  characters: { label: { en: 'Characters', zh: '汉字' } },
  pinyin: { label: { en: 'Pinyin', zh: '拼音' } },
  idioms: { label: { en: 'Idioms', zh: '成语' } },
  sentences: { label: { en: 'Sentences', zh: '句子' } },
};

export interface GameMeta {
  /** URL id: /games/<slug>. Must match the key in loaders.ts if playable. */
  slug: string;
  title: Localized;
  description: Localized;
  howTo: Localized;
  /** Toneless pinyin of the title, so players can search by typing pinyin. */
  pinyin: string;
  /** Tailwind gradient classes behind the game's illustration (components/GameArt.tsx, keyed by slug). */
  gradient: string;
  topics: TopicId[];
  /** Inclusive level range: 1–6 = Standard 1–6, 7–11 = Form 1–5. */
  standards: [number, number];
  /** Monday the game goes live (YYYY-MM-DD). Future dates stay hidden. */
  releaseDate: string;
  tags: string[];
  /** The classic game it is inspired by. */
  inspiredBy?: string;
  /** false = sample entry, game not built yet. */
  playable: boolean;
  /** A trial version exists. Shown only while the testing tools are on (FEATURES.devTools). */
  trial?: boolean;
  /** Earns XP and coins (src/lib/economy.ts). Switch on per game once it reports full results. */
  rewards?: boolean;
}

/**
 * ADD A NEW WEEKLY GAME HERE (and in loaders.ts if it is playable).
 * Newest release date = "This week's game" on the home page.
 */
export const GAMES: GameMeta[] = [
  {
    slug: 'hanzi-slash',
    title: { en: 'Hanzi Slash', zh: '汉字斩' },
    description: {
      en: 'Slice only the fruits whose words follow the rule, like adjectives, food words or antonyms. Every round brings a new rule. Cut a wrong fruit and it explodes, because it was a bomb in disguise!',
      zh: '只切开符合规则的水果，例如形容词、食物类词语或反义词。每回合都有新规则。切错的水果会爆炸，它其实是伪装的炸弹！',
    },
    howTo: {
      en: 'Read the rule at the top. Swipe (or tap) the fruits that match it. Never cut the black bombs with no word on them. Cut the glowing orbs to collect powerups (freeze, shield, hint lens, double points, extra life, defuse); you can turn them off in the menu. Wrong cuts cost a life and the words are saved in your mistake book (错题本).',
      zh: '看清楚上方的规则，滑动（或点击）符合规则的水果。不要切没有词语的黑色炸弹。切开发光的圆球可获得道具（冰冻、护盾、提示镜、双倍分、加命、拆弹），可在菜单中关闭。切错会失去一条命，词语会存进错题本。',
    },
    pinyin: 'han zi zhan qie shui guo',
    gradient: 'from-indigo-500 to-violet-700',
    topics: ['vocabulary', 'wordtypes', 'antonyms'],
    standards: [1, 11],
    releaseDate: '2026-11-09',
    tags: ['slash', 'fruit', 'swipe', 'rules', 'mistake book'],
    inspiredBy: 'Fruit Ninja',
    playable: true,
    rewards: true,
  },
  {
    slug: 'word-pop',
    title: { en: 'Word Pop', zh: '汉字泡泡' },
    description: {
      en: 'Race the clock! Match pictures to the right Chinese words, and Chinese words to the right pictures, before time runs out.',
      zh: '和时间赛跑！在时间用完之前，把图片和正确的中文词语配对。',
    },
    howTo: {
      en: 'Tap the correct answer. Build a streak for bonus points; every 10 in a row is a perfect streak. Words you miss go into your mistake book. You have 45 seconds!',
      zh: '点击正确的答案。连续答对可获得额外加分，每连对 10 题就是一次完美连击。答错的词语会存进错题本。你有 45 秒！',
    },
    pinyin: 'han zi pao pao',
    gradient: 'from-sky-400 to-blue-600',
    topics: ['vocabulary', 'characters'],
    standards: [1, 6],
    releaseDate: '2026-11-02',
    tags: ['quiz', 'timed', 'matching'],
    inspiredBy: 'Bubble Pop',
    playable: true,
    rewards: true,
  },
  {
    slug: 'hanzi-snake',
    title: { en: 'Hanzi Snake', zh: '汉字贪吃蛇' },
    description: {
      en: 'Build words one character at a time! Read the Chinese clue, then steer the snake to eat the characters in the right order. Every correct character makes the snake one tile longer. Choose 组词 to build words, or 成语 to build four-character idioms.',
      zh: '一个字一个字地拼出词语！看清中文提示，控制小蛇按正确顺序吃下汉字。每吃对一个字，小蛇就长一格。可以选择「组词」拼词语，或「成语」拼四字成语。',
    },
    howTo: {
      en: 'Steer with the arrow keys or WASD, swipe on the board, or use the on-screen arrows. Eat the characters of the word in order. A wrong character, or one eaten too early, makes the snake shorter and goes into your mistake book. Hitting a wall or yourself costs a life (on Easy the walls wrap round). Finish 10 words (or 6 idioms) to clear the stage. Hard mode adds lookalike and same-sound characters as traps.',
      zh: '用方向键或 WASD 控制，也可以在棋盘上滑动或使用屏幕方向键。按顺序吃下词语里的字。吃错字或太早吃，小蛇会变短，词语会存进错题本。撞墙或咬到自己会失去一条命（简单模式可以穿墙）。完成 10 个词语（或 6 个成语）就过关。困难模式会出现形近字和同音字陷阱。',
    },
    pinyin: 'han zi tan chi she zu ci cheng yu',
    gradient: 'from-emerald-400 to-teal-600',
    topics: ['characters', 'vocabulary', 'idioms'],
    standards: [1, 11],
    releaseDate: '2026-11-23',
    tags: ['snake', 'classic', 'arcade', 'word building', '组词', 'idioms', '成语'],
    inspiredBy: 'Snake',
    playable: true,
    rewards: true,
  },
  {
    slug: 'pinyin-launcher',
    title: { en: 'Pinyin Launcher', zh: '拼音弹弓' },
    description: {
      en: 'Launch birds at the towers that hold the matching pinyin and knock them down.',
      zh: '用弹弓发射小鸟，击倒写着对应拼音的高塔。',
    },
    howTo: {
      en: 'Drag back, aim and release to launch the bird.',
      zh: '向后拉动、瞄准，然后松手发射小鸟。',
    },
    pinyin: 'pin yin dan gong',
    gradient: 'from-amber-400 to-red-500',
    topics: ['pinyin'],
    standards: [1, 6],
    releaseDate: '2026-10-19',
    tags: ['physics', 'aim', 'birds'],
    inspiredBy: 'Angry Birds',
    playable: false,
    trial: true,
    rewards: true,
  },
  {
    slug: 'star-defenders',
    title: { en: 'Star Defenders', zh: '汉字保卫战' },
    description: {
      en: 'Every mission is different: four random waves of questions, then a boss. Shoot only the aliens carrying the right answer, watch out for shapeshifters and armor, and dodge their shots.',
      zh: '每次出击都不一样：随机的 4 波题目，再迎战首领。只打举着正确答案的外星怪，小心变形怪和护甲怪，也要躲开它们的子弹。',
    },
    howTo: {
      en: 'Arrow keys or WASD to move, hold Space to fire, P to pause. On a phone, drag the ship and hold the fire button. Shooting a wrong answer makes that alien angry and saves the word in your mistake book.',
      zh: '方向键或 WASD 移动，按住空格射击，P 暂停。手机上拖动飞船，按住射击按钮。打错答案，外星怪会生气，词语会存进错题本。',
    },
    pinyin: 'han zi bao wei zhan',
    gradient: 'from-violet-500 to-fuchsia-600',
    topics: ['characters', 'pinyin', 'vocabulary', 'idioms'],
    standards: [1, 11],
    // Placeholder date while it is a trial; set the real week before release.
    releaseDate: '2026-10-26',
    tags: ['shooter', 'space'],
    inspiredBy: 'Space Invaders',
    playable: false,
    trial: true,
  },
];

export const getGame = (slug: string): GameMeta | undefined => GAMES.find((g) => g.slug === slug);

/** Playable for players, or a trial version while the testing tools are on. */
export const isPlayable = (g: GameMeta, testing: boolean): boolean => g.playable || (!!g.trial && testing);
