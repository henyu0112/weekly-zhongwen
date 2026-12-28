import type { Localized } from '@/lib/types';

/**
 * Shop catalogue. Items are cosmetic only: they change how things look and
 * never make a game easier. Add new items here; no other code changes needed
 * unless a game gets a brand-new slot.
 */
export type SlotId =
  | 'slash.board'
  | 'slash.blade'
  | 'pop.scene'
  | 'pop.bubble'
  | 'snake.skin'
  | 'snake.board'
  | 'launch.sky'
  | 'launch.sling'
  | 'defense.ship'
  | 'defense.laser'
  | 'defense.sky'
  | 'frame';

export interface ShopSlot {
  id: SlotId;
  name: Localized;
  /** Game the slot belongs to (catalog slug): its shop tab. Leave out for items used site-wide. */
  game?: string;
}

export const SHOP_SLOTS: ShopSlot[] = [
  { id: 'slash.board', game: 'hanzi-slash', name: { en: 'Hanzi Slash · Cutting board', zh: '汉字斩 · 砧板' } },
  { id: 'slash.blade', game: 'hanzi-slash', name: { en: 'Hanzi Slash · Blade trail', zh: '汉字斩 · 刀光' } },
  { id: 'pop.scene', game: 'word-pop', name: { en: 'Word Pop · Background', zh: '汉字泡泡 · 背景' } },
  { id: 'pop.bubble', game: 'word-pop', name: { en: 'Word Pop · Bubbles', zh: '汉字泡泡 · 泡泡' } },
  { id: 'snake.skin', game: 'hanzi-snake', name: { en: 'Hanzi Snake · Snake skin', zh: '汉字贪吃蛇 · 蛇皮' } },
  { id: 'snake.board', game: 'hanzi-snake', name: { en: 'Hanzi Snake · Board', zh: '汉字贪吃蛇 · 棋盘' } },
  { id: 'launch.sky', game: 'pinyin-launcher', name: { en: 'Pinyin Launcher · Sky', zh: '拼音弹弓 · 天空' } },
  { id: 'launch.sling', game: 'pinyin-launcher', name: { en: 'Pinyin Launcher · Slingshot', zh: '拼音弹弓 · 弹弓' } },
  { id: 'defense.ship', game: 'star-defenders', name: { en: 'Star Defenders · Spaceship', zh: '汉字保卫战 · 飞船' } },
  { id: 'defense.laser', game: 'star-defenders', name: { en: 'Star Defenders · Laser', zh: '汉字保卫战 · 激光' } },
  { id: 'defense.sky', game: 'star-defenders', name: { en: 'Star Defenders · Space', zh: '汉字保卫战 · 星空' } },
  { id: 'frame', name: { en: 'Avatar frame', zh: '头像框' } },
];

export interface ShopItem {
  id: string;
  slot: SlotId;
  name: Localized;
  price: number;
  /** Player level needed before it can be bought or claimed. */
  level: number;
  /** Can't be bought: unlocked by an achievement (see ACHIEVEMENT_ITEMS). The text says how. */
  earned?: Localized;
  /** Free starter item, owned by everyone. */
  default?: boolean;
}

export const SHOP_ITEMS: ShopItem[] = [
  // Hanzi Slash cutting boards
  { id: 'board.wood', slot: 'slash.board', name: { en: 'Classic wood', zh: '经典木纹' }, price: 0, level: 1, default: true },
  { id: 'board.bamboo', slot: 'slash.board', name: { en: 'Bamboo', zh: '竹子' }, price: 120, level: 1 },
  { id: 'board.walnut', slot: 'slash.board', name: { en: 'Dark walnut', zh: '深色胡桃木' }, price: 150, level: 2 },
  { id: 'board.marble', slot: 'slash.board', name: { en: 'Marble', zh: '大理石' }, price: 200, level: 3 },
  { id: 'board.chalk', slot: 'slash.board', name: { en: 'Chalkboard', zh: '黑板' }, price: 250, level: 5 },

  // Hanzi Slash blade trails
  { id: 'blade.white', slot: 'slash.blade', name: { en: 'Classic white', zh: '经典白光' }, price: 0, level: 1, default: true },
  { id: 'blade.fire', slot: 'slash.blade', name: { en: 'Fire', zh: '火焰' }, price: 100, level: 1 },
  { id: 'blade.ice', slot: 'slash.blade', name: { en: 'Ice', zh: '冰霜' }, price: 100, level: 2 },
  { id: 'blade.rainbow', slot: 'slash.blade', name: { en: 'Rainbow', zh: '彩虹' }, price: 180, level: 4 },
  { id: 'blade.ink', slot: 'slash.blade', name: { en: 'Ink brush', zh: '毛笔墨迹' }, price: 220, level: 6 },

  // Word Pop backgrounds
  { id: 'scene.sky', slot: 'pop.scene', name: { en: 'Blue sky', zh: '蓝天' }, price: 0, level: 1, default: true },
  { id: 'scene.sunset', slot: 'pop.scene', name: { en: 'Sunset', zh: '晚霞' }, price: 120, level: 1 },
  { id: 'scene.ocean', slot: 'pop.scene', name: { en: 'Deep ocean', zh: '深海' }, price: 150, level: 2 },
  { id: 'scene.forest', slot: 'pop.scene', name: { en: 'Bamboo forest', zh: '竹林' }, price: 200, level: 3 },
  { id: 'scene.night', slot: 'pop.scene', name: { en: 'Starry night', zh: '星空' }, price: 250, level: 5 },

  // Word Pop bubbles
  { id: 'bubble.classic', slot: 'pop.bubble', name: { en: 'Classic', zh: '经典' }, price: 0, level: 1, default: true },
  { id: 'bubble.candy', slot: 'pop.bubble', name: { en: 'Candy', zh: '糖果' }, price: 100, level: 1 },
  { id: 'bubble.mint', slot: 'pop.bubble', name: { en: 'Mint', zh: '薄荷' }, price: 100, level: 2 },
  { id: 'bubble.gold', slot: 'pop.bubble', name: { en: 'Golden', zh: '金色' }, price: 180, level: 4 },
  { id: 'bubble.galaxy', slot: 'pop.bubble', name: { en: 'Galaxy', zh: '银河' }, price: 220, level: 6 },

  // Hanzi Snake skins
  { id: 'skin.classic', slot: 'snake.skin', name: { en: 'Classic green', zh: '经典绿' }, price: 0, level: 1, default: true },
  { id: 'skin.bamboo', slot: 'snake.skin', name: { en: 'Bamboo', zh: '竹节' }, price: 100, level: 1 },
  { id: 'skin.dragon', slot: 'snake.skin', name: { en: 'Dragon', zh: '中国龙' }, price: 160, level: 2 },
  { id: 'skin.ink', slot: 'snake.skin', name: { en: 'Ink brush', zh: '水墨' }, price: 200, level: 4 },
  { id: 'skin.rainbow', slot: 'snake.skin', name: { en: 'Rainbow', zh: '彩虹' }, price: 250, level: 6 },

  // Hanzi Snake boards
  { id: 'field.grass', slot: 'snake.board', name: { en: 'Grass', zh: '草地' }, price: 0, level: 1, default: true },
  { id: 'field.sand', slot: 'snake.board', name: { en: 'Sand', zh: '沙滩' }, price: 100, level: 1 },
  { id: 'field.paper', slot: 'snake.board', name: { en: 'Rice paper', zh: '宣纸' }, price: 140, level: 2 },
  { id: 'field.chalk', slot: 'snake.board', name: { en: 'Chalkboard', zh: '黑板' }, price: 180, level: 3 },
  { id: 'field.night', slot: 'snake.board', name: { en: 'Starry night', zh: '星空' }, price: 220, level: 5 },

  // Pinyin Launcher skies
  { id: 'sky.day', slot: 'launch.sky', name: { en: 'Blue sky', zh: '晴天' }, price: 0, level: 1, default: true },
  { id: 'sky.sunset', slot: 'launch.sky', name: { en: 'Sunset', zh: '黄昏' }, price: 120, level: 1 },
  { id: 'sky.snow', slot: 'launch.sky', name: { en: 'Snowy day', zh: '雪天' }, price: 160, level: 2 },
  { id: 'sky.night', slot: 'launch.sky', name: { en: 'Moonlit night', zh: '月夜' }, price: 220, level: 4 },

  // Pinyin Launcher slingshots
  { id: 'sling.wood', slot: 'launch.sling', name: { en: 'Wooden', zh: '木头弹弓' }, price: 0, level: 1, default: true },
  { id: 'sling.bamboo', slot: 'launch.sling', name: { en: 'Bamboo', zh: '竹子弹弓' }, price: 100, level: 1 },
  { id: 'sling.jade', slot: 'launch.sling', name: { en: 'Jade', zh: '翡翠弹弓' }, price: 180, level: 3 },
  { id: 'sling.gold', slot: 'launch.sling', name: { en: 'Golden', zh: '黄金弹弓' }, price: 260, level: 6 },

  // Star Defenders spaceships
  { id: 'ship.classic', slot: 'defense.ship', name: { en: 'Classic blue', zh: '经典蓝' }, price: 0, level: 1, default: true },
  { id: 'ship.dragon', slot: 'defense.ship', name: { en: 'Red dragon', zh: '赤龙号' }, price: 120, level: 1 },
  { id: 'ship.jade', slot: 'defense.ship', name: { en: 'Jade', zh: '翡翠号' }, price: 150, level: 2 },
  { id: 'ship.panda', slot: 'defense.ship', name: { en: 'Panda', zh: '熊猫号' }, price: 200, level: 3 },
  { id: 'ship.gold', slot: 'defense.ship', name: { en: 'Golden', zh: '黄金号' }, price: 260, level: 6 },

  // Star Defenders lasers
  { id: 'laser.blue', slot: 'defense.laser', name: { en: 'Blue beam', zh: '蓝色光束' }, price: 0, level: 1, default: true },
  { id: 'laser.fire', slot: 'defense.laser', name: { en: 'Fire beam', zh: '火焰光束' }, price: 100, level: 1 },
  { id: 'laser.jade', slot: 'defense.laser', name: { en: 'Jade orbs', zh: '翡翠光球' }, price: 140, level: 2 },
  { id: 'laser.star', slot: 'defense.laser', name: { en: 'Shooting stars', zh: '流星弹' }, price: 200, level: 4 },

  // Star Defenders space
  { id: 'space.deep', slot: 'defense.sky', name: { en: 'Deep space', zh: '深空' }, price: 0, level: 1, default: true },
  { id: 'space.aurora', slot: 'defense.sky', name: { en: 'Aurora', zh: '极光' }, price: 120, level: 1 },
  { id: 'space.sunset', slot: 'defense.sky', name: { en: 'Sunset nebula', zh: '晚霞星云' }, price: 160, level: 2 },
  { id: 'space.lantern', slot: 'defense.sky', name: { en: 'Festival night', zh: '元宵夜' }, price: 220, level: 4 },

  // Avatar frames (level rewards are free to claim)
  { id: 'frame.none', slot: 'frame', name: { en: 'No frame', zh: '无边框' }, price: 0, level: 1, default: true },
  { id: 'frame.bronze', slot: 'frame', name: { en: 'Bronze', zh: '青铜框' }, price: 0, level: 5 },
  { id: 'frame.jade', slot: 'frame', name: { en: 'Jade', zh: '翡翠框' }, price: 250, level: 3 },
  { id: 'frame.silver', slot: 'frame', name: { en: 'Silver', zh: '白银框' }, price: 0, level: 10 },
  { id: 'frame.gold', slot: 'frame', name: { en: 'Gold', zh: '黄金框' }, price: 0, level: 20 },
  { id: 'frame.flame', slot: 'frame', name: { en: 'Flame', zh: '烈焰框' }, price: 0, level: 1, earned: { en: '30-day streak', zh: '连续打卡 30 天' } },
];

export const SHOP_ITEM_BY_ID: Record<string, ShopItem> = Object.fromEntries(SHOP_ITEMS.map((i) => [i.id, i]));

export const defaultItemFor = (slot: SlotId) => SHOP_ITEMS.find((i) => i.slot === slot && i.default)!;
