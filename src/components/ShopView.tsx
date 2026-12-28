'use client';

import { useEffect, useState } from 'react';
import { Check, Coins, LayoutGrid, Lock, Search, Sparkles, Trophy, UserRound, X } from 'lucide-react';
import { Avatar } from './Avatar';
import { GameArt } from './GameArt';
import { getGame, isPlayable } from '@/games/catalog';
import { SkinPreview } from '@/games/hanzi-slash/SkinPreview';
import { PopSkinPreview } from '@/games/word-pop/skins';
import { SnakePreview } from '@/games/hanzi-snake/skins';
import { LaunchPreview } from '@/games/pinyin-launcher/skins';
import { DefensePreview } from '@/games/star-defenders/skins';
import { SHOP_ITEMS, SHOP_SLOTS, type ShopItem, type ShopSlot, type SlotId } from '@/data/shop';
import { FEATURES } from '@/lib/config';
import { levelFromXp } from '@/lib/economy';
import { loc, useT } from '@/lib/i18n';
import { useProfile } from '@/lib/profile';
import { buyItem, equipItem, equippedAll, isOwned } from '@/lib/shop';

const ALL = 'all';
const GENERAL = 'general';
const GROUP_KEY = 'wz.shopTab';
type Status = 'all' | 'canBuy' | 'owned';

/** One group per game that has items, then site-wide items (avatar frames). */
const groupOf = (s: ShopSlot) => s.game ?? GENERAL;
const GROUPS = [...new Set(SHOP_SLOTS.map(groupOf))]
  .filter((id) => {
    const game = getGame(id);
    return !game || isPlayable(game, FEATURES.devTools);
  })
  .sort((a, b) => (a === GENERAL ? 1 : b === GENERAL ? -1 : 0));

const slotsIn = (group: string) => SHOP_SLOTS.filter((s) => groupOf(s) === group);
const itemsIn = (group: string) => slotsIn(group).flatMap((s) => SHOP_ITEMS.filter((i) => i.slot === s.id));
/** The tab or heading already names the game, so a slot shows just its item type. */
const typeName = (name: string) => name.split(' · ').pop()!;

/** Which preview draws a slot's items. A new game adds one line here. */
const PREVIEWS: Record<string, (props: { itemId: string }) => React.ReactNode> = {
  slash: SkinPreview,
  pop: PopSkinPreview,
  snake: SnakePreview,
  launch: LaunchPreview,
  defense: DefensePreview,
};

export function ShopView() {
  const { t, locale } = useT();
  const p = useProfile();
  const level = levelFromXp(p.xp);
  const equipped = equippedAll(p);
  const [group, setGroup] = useState(ALL);
  const [type, setType] = useState<SlotId | typeof ALL>(ALL);
  const [status, setStatus] = useState<Status>('all');
  const [query, setQuery] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Come back to the same game after visiting another page.
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(GROUP_KEY);
      if (saved && GROUPS.includes(saved)) setGroup(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const chooseGroup = (id: string) => {
    setGroup(id);
    setType(ALL);
    setPending(null);
    try {
      window.sessionStorage.setItem(GROUP_KEY, id);
    } catch {
      /* storage unavailable */
    }
  };
  const clear = () => {
    chooseGroup(ALL);
    setStatus('all');
    setQuery('');
  };

  const groupName = (id: string) => {
    const game = id === GENERAL ? undefined : getGame(id);
    return game ? loc(game.title, locale) : t('shop.general');
  };
  const canGet = (i: ShopItem) => !isOwned(p, i) && !i.earned && level >= i.level && p.coins >= i.price;

  /** Search matches the item, its type and its game, in either language. */
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (item: ShopItem) => {
    if (status === 'canBuy' && !canGet(item)) return false;
    if (status === 'owned' && !isOwned(p, item)) return false;
    if (!words.length) return true;
    const slot = SHOP_SLOTS.find((s) => s.id === item.slot)!;
    const game = slot.game ? getGame(slot.game) : undefined;
    const text = [item.name.en, item.name.zh, slot.name.en, slot.name.zh, game?.title.en, game?.title.zh, game?.pinyin]
      .join(' ')
      .toLowerCase();
    return words.every((w) => text.includes(w));
  };

  const shownGroups = group === ALL ? GROUPS : [group];
  const results = shownGroups.map((id) => ({
    id,
    items: itemsIn(id).filter((i) => (type === ALL || i.slot === type) && matches(i)),
  }));
  const total = results.reduce((n, r) => n + r.items.length, 0);
  /** With nothing narrowed down, each game is one sideways row, so the page stays short as games are added. */
  const shelves = group === ALL && status === 'all' && !words.length;

  const action = (item: ShopItem) => {
    const base = 'inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full px-3 text-center text-sm font-extrabold';
    if (equipped[item.slot] === item.id) {
      return (
        <span className={`${base} bg-soft text-brand`}>
          <Check className="size-4" aria-hidden strokeWidth={3} /> {t('shop.equipped')}
        </span>
      );
    }
    if (isOwned(p, item)) {
      return (
        <button type="button" onClick={() => equipItem(item.id)} className={`${base} border border-brand text-brand hover:bg-soft`}>
          {t('shop.equip')}
        </button>
      );
    }
    if (item.earned) {
      return (
        <span className={`${base} bg-soft text-muted`}>
          <Trophy className="size-4 shrink-0" aria-hidden /> {loc(item.earned, locale)}
        </span>
      );
    }
    if (level < item.level) {
      return (
        <span className={`${base} bg-soft text-muted`}>
          <Lock className="size-4" aria-hidden /> {t('shop.locked', { n: item.level })}
        </span>
      );
    }
    if (p.coins < item.price) {
      return <span className={`${base} bg-soft text-muted`}>{t('shop.needCoins', { n: item.price - p.coins })}</span>;
    }
    if (pending === item.id) {
      return (
        <div className="grid w-full grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setPending(null);
              if (buyItem(item.id).ok) setNotice(`${loc(item.name, locale)} · ${t('shop.done')}`);
            }}
            className={`${base} bg-brand text-brand-fg`}
          >
            {t('shop.confirm')}
          </button>
          <button type="button" onClick={() => setPending(null)} className={`${base} border border-line hover:bg-soft`}>
            {t('shop.cancel')}
          </button>
        </div>
      );
    }
    return (
      <button type="button" onClick={() => setPending(item.id)} className={`${base} bg-brand text-brand-fg`}>
        {item.price === 0 ? t('shop.claim') : t('shop.buy')}
      </button>
    );
  };

  const card = (item: ShopItem, inShelf: boolean) => {
    const Preview = PREVIEWS[item.slot.split('.')[0]];
    const slot = SHOP_SLOTS.find((s) => s.id === item.slot)!;
    return (
      <article
        key={item.id}
        className={`glow flex flex-col overflow-hidden rounded-2xl border border-line bg-surface ${
          inShelf ? 'w-48 shrink-0 snap-start' : ''
        }`}
      >
        <div className="h-24 bg-soft">
          {item.slot === 'frame' ? (
            <div className="grid h-full place-items-center">
              <Avatar char={p.avatar} frame={item.id} size="md" />
            </div>
          ) : (
            Preview && <Preview itemId={item.id} />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-3">
          <div>
            <p className="text-xs font-bold text-muted">{typeName(loc(slot.name, locale))}</p>
            <h3 className="font-extrabold leading-snug">{loc(item.name, locale)}</h3>
          </div>
          <p className="mt-auto flex items-center gap-1 text-sm font-black">
            {item.earned ? (
              t('shop.earned')
            ) : item.price === 0 ? (
              t('shop.free')
            ) : (
              <>
                <Coins className="size-4 text-amber-500" aria-hidden /> {item.price}
              </>
            )}
          </p>
          {action(item)}
        </div>
      </article>
    );
  };

  const groupIcon = (id: string, size = 'size-8') => {
    const game = id === GENERAL || id === ALL ? undefined : getGame(id);
    return (
      <span
        aria-hidden
        className={`grid ${size} shrink-0 place-items-center rounded-full ${game ? `bg-gradient-to-br ${game.gradient}` : 'bg-soft text-brand'}`}
      >
        {game ? <GameArt slug={game.slug} className="size-6" /> : id === ALL ? <LayoutGrid className="size-4" /> : <UserRound className="size-4" />}
      </span>
    );
  };

  const chip = (active: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-extrabold transition-colors ${
      active ? 'border-brand bg-brand text-brand-fg' : 'border-line bg-surface hover:bg-soft'
    }`;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">{t('shop.title')}</h1>
          <p className="mt-1 max-w-xl text-muted">{t('shop.sub')}</p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-2xl border border-line bg-surface px-4 py-2 text-center">
            <div className="text-xs font-bold text-muted">{t('shop.balance')}</div>
            <div className="flex items-center justify-center gap-1.5 text-2xl font-black">
              <Coins className="size-5 text-amber-500" aria-hidden /> {p.coins}
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface px-4 py-2 text-center">
            <div className="text-xs font-bold text-muted">{t('shop.yourLevel')}</div>
            <div className="flex items-center justify-center gap-1.5 text-2xl font-black">
              <Sparkles className="size-5 text-brand" aria-hidden /> {level}
            </div>
          </div>
        </div>
      </header>

      <p className="rounded-2xl bg-soft px-4 py-3 text-sm font-bold">{t('shop.howToEarn')}</p>

      <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start lg:gap-6">
        {/* Wide screens: a list of games down the side, which scrolls once it gets long. */}
        <nav
          aria-label={t('shop.tabs')}
          className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] space-y-1 overflow-y-auto rounded-3xl border border-line bg-surface p-2 lg:block"
        >
          {[ALL, ...GROUPS].map((id) => {
            const items = id === ALL ? GROUPS.flatMap(itemsIn) : itemsIn(id);
            const ready = items.filter(canGet).length;
            const active = group === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => chooseGroup(id)}
                className={`flex w-full items-center gap-2 rounded-2xl p-2 text-left ${active ? 'bg-brand text-brand-fg' : 'hover:bg-soft'}`}
              >
                {groupIcon(id)}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{id === ALL ? t('shop.allItems') : groupName(id)}</span>
                  <span className={`block text-xs font-bold ${active ? 'opacity-80' : 'text-muted'}`}>
                    {t('shop.ownedCount', { n: items.filter((i) => isOwned(p, i)).length, total: items.length })}
                  </span>
                </span>
                {ready > 0 && (
                  <span
                    className="grid min-w-5 place-items-center rounded-full bg-amber-400 px-1.5 text-xs font-black text-slate-900"
                    title={t('shop.canBuy', { n: ready })}
                  >
                    {ready}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-5">
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('shop.search')}
                  aria-label={t('shop.search')}
                  className="min-h-11 w-full rounded-full border border-line bg-surface pl-11 pr-4 font-bold"
                />
              </label>
              {/* Phones: a drop-down takes the same room however many games there are. */}
              <select
                value={group}
                onChange={(e) => chooseGroup(e.target.value)}
                aria-label={t('shop.tabs')}
                className="min-h-11 rounded-full border border-line bg-surface px-4 font-extrabold lg:hidden"
              >
                <option value={ALL}>{t('shop.allItems')}</option>
                {GROUPS.map((id) => (
                  <option key={id} value={id}>
                    {groupName(id)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['all', 'canBuy', 'owned'] as const).map((s) => (
                <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={chip(status === s)}>
                  {t(s === 'all' ? 'shop.filterAll' : s === 'canBuy' ? 'shop.filterCanBuy' : 'shop.filterOwned')}
                </button>
              ))}
              {group !== ALL && slotsIn(group).length > 1 && (
                <>
                  <span aria-hidden className="mx-1 hidden w-px self-stretch bg-line sm:block" />
                  {slotsIn(group).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={type === s.id}
                      onClick={() => setType(type === s.id ? ALL : s.id)}
                      className={chip(type === s.id)}
                    >
                      {typeName(loc(s.name, locale))}
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>

          <p aria-live="polite" className="sr-only">
            {t('shop.results', { n: total })}
          </p>
          {total === 0 && (
            <div className="rounded-3xl border border-line bg-surface p-8 text-center">
              <p className="font-bold text-muted">{t('shop.empty')}</p>
              <button type="button" onClick={clear} className={`${chip(false)} mt-3`}>
                {t('shop.clear')}
              </button>
            </div>
          )}

          {results
            .filter((r) => r.items.length > 0)
            .map((r) => (
              <section key={r.id} aria-labelledby={`group-${r.id}`}>
                <div className="mb-3 flex items-center gap-2">
                  {groupIcon(r.id)}
                  <h2 id={`group-${r.id}`} className="text-xl font-extrabold">
                    {groupName(r.id)}
                  </h2>
                  <span className="text-sm font-bold text-muted">{t('shop.results', { n: r.items.length })}</span>
                  {shelves && (
                    <button type="button" onClick={() => chooseGroup(r.id)} className="ml-auto text-sm font-extrabold text-brand">
                      {t('shop.seeAll')}
                    </button>
                  )}
                </div>
                {shelves ? (
                  <div className="relative flex snap-x gap-3 overflow-x-auto pb-2">{r.items.map((i) => card(i, true))}</div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{r.items.map((i) => card(i, false))}</div>
                )}
              </section>
            ))}
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="fixed left-1/2 top-24 z-50 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface px-4 py-3 text-sm font-extrabold text-good shadow-xl"
        >
          <Check className="size-4" aria-hidden strokeWidth={3} /> {notice}
          <button type="button" onClick={() => setNotice(null)} aria-label={t('shop.cancel')} className="text-muted">
            <X className="size-4" aria-hidden />
          </button>
        </p>
      )}
    </div>
  );
}
