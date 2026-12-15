import { WORD_BY_ID, type Word } from '@/data/words';
import type { BirdKind, Material } from './game';

/**
 * 拼音弹弓 levels, grouped in packs.
 *
 * A level fixes the layout, the skill and a list of words. Each try picks three
 * words from the list and moves the answers around, so players practise the
 * pinyin instead of remembering which tower to hit. Wrong answers are made from
 * the real pinyin (see `wrongAnswers`), so any word in src/data/words.ts can be
 * used: add a level by adding an entry to LEVELS.
 */
export interface TowerSpot {
  /** Centre of the tower in world units (the world is 760 wide). */
  x: number;
  /** Blocks under the enemy (stone in fortress levels). Towers further back need to be taller, or the ones in front hide them. */
  blocks: number;
}

export interface LevelDef {
  id: string;
  title: string;
  /** Which pack the level belongs to (see PACKS). */
  pack: PackId;
  /** tone: hear/see one character, pick its tone. read: see a word, pick its pinyin. */
  skill: 'tone' | 'read';
  tip: string;
  towers: TowerSpot[];
  birds: number;
  /** Dots shown on the aiming line: fewer dots = harder to aim. */
  guide: number;
  /** A stone wall the birds must fly over. */
  wall?: { x: number; height: number };
  /** Towers slide up and down. */
  moving?: boolean;
  /** Fortress levels: what each enemy's shelter is made of, one per tower. */
  shelters?: Material[];
  /** The birds, in launch order (default: `birds` normal birds). */
  lineup?: BirdKind[];
  /** Word ids from the database. Tone levels use single characters. */
  words: string[];
}

export type PackId = 'tone' | 'read' | 'fort';

export const PACKS: { id: PackId; title: string; sub: string }[] = [
  { id: 'tone', title: '声调', sub: '听一听、看一看，选出正确的声调' },
  { id: 'read', title: '看字选音', sub: '看词语，选出正确的拼音' },
  { id: 'fort', title: '堡垒', sub: '撞开小屋，打败举着正确拼音的年兽' },
];

export const QUESTIONS_PER_LEVEL = 3;

const chars = (s: string) => [...s];
const words = (s: string) => s.split(' ');

// Layouts that were checked by simulating hundreds of shots (every enemy can be hit).
const L3_LOW: TowerSpot[] = [
  { x: 390, blocks: 0 },
  { x: 530, blocks: 1 },
  { x: 670, blocks: 3 },
];
const L3_MID: TowerSpot[] = [
  { x: 420, blocks: 0 },
  { x: 555, blocks: 1 },
  { x: 690, blocks: 2 },
];
const L3_MOVE: TowerSpot[] = [
  { x: 400, blocks: 0 },
  { x: 540, blocks: 1 },
  { x: 685, blocks: 2 },
];
const L4: TowerSpot[] = [
  { x: 355, blocks: 0 },
  { x: 465, blocks: 1 },
  { x: 575, blocks: 2 },
  { x: 680, blocks: 3 },
];
const L4_MOVE: TowerSpot[] = [
  { x: 350, blocks: 0 },
  { x: 455, blocks: 1 },
  { x: 560, blocks: 2 },
  { x: 665, blocks: 3 },
];
const L4_WALL: TowerSpot[] = [
  { x: 380, blocks: 0 },
  { x: 480, blocks: 1 },
  { x: 580, blocks: 2 },
  { x: 680, blocks: 3 },
];
const HUTS: TowerSpot[] = [
  { x: 430, blocks: 0 },
  { x: 560, blocks: 0 },
  { x: 690, blocks: 1 },
];
const HUTS_FLAT: TowerSpot[] = [
  { x: 450, blocks: 0 },
  { x: 575, blocks: 0 },
  { x: 700, blocks: 0 },
];

export const LEVELS: LevelDef[] = [
  // ---------- 声调 ----------
  { id: 'tone-1', pack: 'tone', title: '声调入门', skill: 'tone', tip: '听一听，选出正确的声调', towers: L3_LOW, birds: 5, guide: 46, words: chars('山水火花鱼书猫狗') },
  { id: 'tone-2', pack: 'tone', title: '高高低低', skill: 'tone', tip: '后面的塔更高，力气要大一点', towers: [{ x: 400, blocks: 0 }, { x: 540, blocks: 2 }, { x: 680, blocks: 3 }], birds: 5, guide: 42, words: chars('人手口鸟月日白红') },
  { id: 'tone-3', pack: 'tone', title: '四声齐全', skill: 'tone', tip: '四个声调都来了，看准再发射', towers: L4, birds: 5, guide: 40, words: chars('高矮快慢黑脚跑跳') },
  { id: 'tone-4', pack: 'tone', title: '隔墙听声', skill: 'tone', tip: '小鸟要飞过石墙', towers: L3_MID, wall: { x: 280, height: 130 }, birds: 5, guide: 36, words: chars('新旧冷热洗写读坏') },
  { id: 'tone-5', pack: 'tone', title: '上上下下', skill: 'tone', tip: '高塔会上下移动，抓准时机', towers: L3_MOVE, moving: true, birds: 5, guide: 32, words: chars('远近胖瘦开关吃走') },
  { id: 'tone-6', pack: 'tone', title: '声调大师', skill: 'tone', tip: '四座会动的塔，瞄准线也变短了', towers: L4_MOVE, moving: true, birds: 5, guide: 26, words: chars('多短喝头山鸟冷跳') },

  // ---------- 看字选音 ----------
  { id: 'read-1', pack: 'read', title: '看字读音', skill: 'read', tip: '看词语，选出正确的拼音', towers: L3_LOW, birds: 5, guide: 46, words: words('苹果 面包 牛奶 米饭 老师 学校 西瓜 飞机') },
  { id: 'read-2', pack: 'read', title: '越过石墙', skill: 'read', tip: '小鸟要飞过石墙', towers: L3_MID, wall: { x: 280, height: 130 }, birds: 5, guide: 36, words: words('汽车 书包 铅笔 老虎 大象 香蕉 电话 火车') },
  { id: 'read-3', pack: 'read', title: '四选一', skill: 'read', tip: '四个拼音，只有一个是对的', towers: L4, birds: 5, guide: 40, words: words('医生 医院 公园 彩虹 蝴蝶 雨伞 帮助 打扫') },
  { id: 'read-4', pack: 'read', title: '会动的塔', skill: 'read', tip: '高塔会上下移动，抓准时机', towers: L3_MOVE, moving: true, birds: 5, guide: 30, words: words('森林 海洋 地球 电脑 比赛 老鹰 企鹅 节约') },
  { id: 'read-5', pack: 'read', title: '墙后四塔', skill: 'read', tip: '飞过石墙，再从四个拼音里选', towers: L4_WALL, wall: { x: 260, height: 100 }, birds: 5, guide: 32, words: words('勇敢 安静 诚实 勤奋 保护 浪费 参加 胆小') },
  { id: 'read-6', pack: 'read', title: '拼音高手', skill: 'read', tip: '四座会动的塔，瞄准线也变短了', towers: L4_MOVE, moving: true, birds: 5, guide: 24, words: words('火山 沙漠 鲸鱼 市场 邮局 实验 文化 简单') },

  // ---------- 堡垒 ----------
  { id: 'fort-1', pack: 'fort', title: '木头小屋', skill: 'read', tip: '小屋都可以撞，但只能打败举着正确拼音的年兽！', towers: HUTS, shelters: ['wood', 'wood', 'wood'], birds: 6, guide: 36, words: words('苹果 西瓜 香蕉 面包 牛奶 米饭') },
  { id: 'fort-2', pack: 'fort', title: '玻璃小屋', skill: 'read', tip: '玻璃一撞就碎，木头要用力', towers: HUTS, shelters: ['glass', 'wood', 'glass'], birds: 6, guide: 32, words: words('医生 老师 公园 学校 医院 邮局') },
  { id: 'fort-3', pack: 'fort', title: '玻璃与石头', skill: 'read', tip: '石头只有重重鸟才撞得碎。看看下一只是什么鸟', towers: HUTS, shelters: ['glass', 'stone', 'wood'], lineup: ['heavy', 'normal', 'heavy', 'normal', 'heavy', 'heavy'], birds: 6, guide: 30, words: words('地球 森林 海洋 彩虹 火山 沙漠') },
  { id: 'fort-4', pack: 'fort', title: '冲过高墙', skill: 'read', tip: '飞过高墙后点一下屏幕，冲冲鸟会向前冲', towers: HUTS_FLAT, shelters: ['wood', 'glass', 'wood'], wall: { x: 300, height: 190 }, lineup: ['dash', 'dash', 'dash', 'heavy', 'dash', 'dash', 'heavy', 'dash'], birds: 8, guide: 26, words: words('飞机 火车 汽车 电话 电脑 雨伞') },
  { id: 'fort-5', pack: 'fort', title: '石头堡垒', skill: 'read', tip: '两座石头小屋，好好安排重重鸟', towers: HUTS, shelters: ['stone', 'wood', 'stone'], lineup: ['heavy', 'heavy', 'normal', 'heavy', 'heavy', 'normal', 'heavy'], birds: 7, guide: 28, words: words('勇敢 安静 美丽 高兴 干净 简单') },
  { id: 'fort-6', pack: 'fort', title: '终极堡垒', skill: 'read', tip: '高墙加石头：用上所有的鸟！', towers: HUTS_FLAT, shelters: ['stone', 'glass', 'stone'], wall: { x: 300, height: 170 }, lineup: ['dash', 'heavy', 'dash', 'heavy', 'dash', 'heavy', 'heavy', 'dash'], birds: 8, guide: 24, words: words('科学 环境 社会 文化 传统 节日') },
];

// ---------- pinyin ----------
const MARKS: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' };

/** "huā" -> ["hua", 1]. Tone 0 = neutral (no mark). */
function splitTone(syllable: string): [string, number] {
  let tone = 0;
  const base = [...syllable]
    .map((c) => {
      for (const [v, marks] of Object.entries(MARKS)) {
        const k = marks.indexOf(c);
        if (k >= 0) {
          tone = k + 1;
          return v;
        }
      }
      return c;
    })
    .join('');
  return [base, tone];
}

/** Puts tone 1–4 on a syllable, on the letter the spelling rules choose (0 = no mark). */
function withTone(base: string, tone: number): string {
  if (tone === 0) return base;
  const at = /[ae]/.test(base) ? base.search(/[ae]/) : base.includes('ou') ? base.indexOf('o') : base.search(/[iouü](?![iouü])/);
  return base.slice(0, at) + MARKS[base[at]][tone - 1] + base.slice(at + 1);
}

/** Every syllable that exists in Mandarin, without tones. Wrong answers must be real-looking pinyin. */
const SYLLABLES = new Set(
  `a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng
  cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan
  cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en
  eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui
  gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie
  jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo
  la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu long lou lu luan lun luo lü lüe ma mai man
  mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang
  niao nie nin ning niu nong nou nu nuan nuo nü nüe o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping
  po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru ruan
  rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai
  shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te teng ti tian tiao tie ting tong
  tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue
  xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan
  zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui
  zun zuo`.split(/\s+/),
);

/** Sounds learners mix up. */
const INITIAL_SWAP: Record<string, string> = {
  zh: 'z', z: 'zh', ch: 'c', c: 'ch', sh: 's', s: 'sh', n: 'l', l: 'n', b: 'p', p: 'b',
  d: 't', t: 'd', g: 'k', k: 'g', f: 'h', h: 'f', j: 'q', q: 'j', r: 'l',
};

/** Changes of one sound in one syllable that still give real pinyin. */
function soundSwaps(base: string): string[] {
  const out: string[] = [];
  const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(.*)$/.exec(base)!;
  const [initial = '', final] = [m[1], m[2]];
  if (INITIAL_SWAP[initial]) out.push(INITIAL_SWAP[initial] + final);
  if (final.endsWith('ng')) out.push(initial + final.slice(0, -1));
  else if (final.endsWith('n')) out.push(initial + final + 'g');
  return out.filter((s) => s !== base && SYLLABLES.has(s));
}

/**
 * Believable wrong answers for a word: a different tone on one syllable, or a
 * commonly confused sound (zh/z, an/ang, n/l, …). Mixed so both kinds appear.
 */
export function wrongAnswers(pinyin: string, count: number): string[] {
  const syllables = pinyin.split(' ');
  const tones = new Set<string>();
  const sounds = new Set<string>();
  syllables.forEach((s, i) => {
    const [base, tone] = splitTone(s);
    const swap = (next: string) => syllables.map((x, k) => (k === i ? next : x)).join(' ');
    if (tone > 0) for (let t = 1; t <= 4; t++) if (t !== tone) tones.add(swap(withTone(base, t)));
    for (const b of soundSwaps(base)) sounds.add(swap(withTone(b, tone)));
  });
  const t = shuffle([...tones]);
  const s = shuffle([...sounds]);
  // Take sounds and tones in turn, starting with whichever there are more of.
  const picked: string[] = [];
  const [first, second] = s.length >= t.length ? [s, t] : [t, s];
  for (let i = 0; picked.length < count && (i < first.length || i < second.length); i++) {
    if (i < first.length) picked.push(first[i]);
    if (picked.length < count && i < second.length) picked.push(second[i]);
  }
  return picked.filter((p) => p !== pinyin).slice(0, count);
}

// ---------- building the questions ----------
export interface Question {
  word: Word;
  answer: string;
  /** One per tower, in tower order. */
  options: string[];
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeQuestions(level: LevelDef): Question[] {
  const wrongCount = level.towers.length - 1;
  return shuffle(level.words)
    .slice(0, QUESTIONS_PER_LEVEL)
    .map((id) => {
      const word = WORD_BY_ID[id];
      if (!word) throw new Error(`Level "${level.id}" uses unknown word "${id}"`);
      const answer = word.pinyin;
      const wrong =
        level.skill === 'tone'
          ? shuffle([1, 2, 3, 4].map((t) => withTone(splitTone(answer)[0], t)).filter((p) => p !== answer)).slice(0, wrongCount)
          : wrongAnswers(answer, wrongCount);
      return { word, answer, options: shuffle([answer, ...wrong]) };
    });
}
