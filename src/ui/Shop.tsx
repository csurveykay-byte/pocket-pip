import { useState } from 'react';
import { BUNDLES, FOODS, GARDEN_SEEDS, ITEMS, SCARVES, SKINS, food, gardenSeedPacketId, item, scarf, skin, type Boost, type Item } from '../data';
import { buy, equipCoat, equipScarf, equipWheel, maxOwned, placedCount, type BuyKind } from '../game/actions';
import { homeAreaFor, placedArea, spareCount, thingOfKind } from '../game/decor';
import { run, useGame } from '../store';
import { BALANCE } from '../balance';
import { Avatar, Band, Bar, Icon, PipSprite, lookOf, toast, SeedAmount, type ShopTab, SpriteFit, useLayout, useNav, useSceneBg } from './kit';
import type { GameState } from '../game/types';

const PLUS = ['', '+', '++', '+++'];
export function boostLabel(b: Boost): string {
  const name = b.target[0].toUpperCase() + b.target.slice(1);
  return `${name} ${PLUS[b.strength] ?? '+'}${b.atNight ? ' at night' : ''}`;
}

type Sel = { kind: BuyKind; id: string } | null;
const TABS: { id: ShopTab; label: string }[] = [
  { id: 'furniture', label: 'Furniture' },
  { id: 'decor', label: 'Decor' },
  { id: 'plants', label: 'Plants' },
  { id: 'food', label: 'Food' },
  { id: 'outfits', label: 'Outfits' },
];

export function Shop({ initialTab, initialSection }: { initialTab?: ShopTab; initialSection?: string }) {
  const s = useGame();
  const nav = useNav();
  useSceneBg(null, '#FBF3E4');
  const lay = useLayout();
  const [tab, setTab] = useState<ShopTab>(initialTab ?? 'furniture');
  const [section, setSection] = useState(initialSection ?? 'all');
  const [sel, setSel] = useState<Sel>(null);
  const changeTab = (t: ShopTab) => {
    setTab(t);
    setSection(t === 'outfits' ? 'coats' : 'all');
    setSel(null);
  };
  return (
    <div className="screen dots" style={{ background: 'var(--paper)' }}>
      <Band dy={lay.top}>
      {/* Awning */}
      <div className="abs" style={{ left: 0, right: 0, top: 0, height: 40, background: 'repeating-linear-gradient(90deg, #A86F45 0 2px, #C08455 2px 120px)', borderBottom: '3px solid var(--ink)' }} />
      <div className="abs" style={{ left: 0, right: 0, top: 40, height: 74, background: 'repeating-linear-gradient(90deg, var(--berry) 0 30px, var(--cream) 30px 60px)', borderBottom: '3px solid var(--ink)', borderRadius: '0 0 18px 18px' }} />
      <button className="btn square abs" style={{ left: 12, top: 52 }} onClick={nav.back} aria-label="Back">
        ‹
      </button>
      <div className="abs pill" style={{ right: 12, top: 58, height: 38 }}>
        <SeedAmount n={s.seeds} />
        {s.dewdrops > 0 && (
          <>
            <Icon id="dew" size={16} /> {s.dewdrops}
          </>
        )}
      </div>
      <div className="abs" style={{ left: 95, right: 95, top: 120, height: 60, background: 'var(--oak)', border: '3px solid var(--ink)', borderRadius: 14, boxShadow: '0 4px 0 var(--ink)', textAlign: 'center', color: 'var(--cream)' }}>
        <div className="display" style={{ fontSize: 24, lineHeight: '30px', marginTop: 4 }}>
          Bramble &amp; Co.
        </div>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--ink)' }}>Furniture · Decor · Seeds</div>
      </div>
      <div className="abs tabs" style={{ left: 10, right: 10, top: 198 }}>
        {TABS.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} style={{ fontSize: 13 }} onClick={() => changeTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      </Band>
      <div className="abs scroll" style={{ left: 0, right: 0, top: 246 + lay.top, bottom: sel ? 150 : 0, padding: '0 12px 20px' }}>
        {tab === 'furniture' && <Furniture s={s} section={section} setSection={setSection} sel={sel} setSel={setSel} />}
        {tab === 'decor' && <Decor s={s} sel={sel} setSel={setSel} />}
        {tab === 'plants' && <Plants s={s} sel={sel} setSel={setSel} />}
        {tab === 'food' && <Food s={s} sel={sel} setSel={setSel} />}
        {tab === 'outfits' && <Outfits s={s} section={section} setSection={setSection} sel={sel} setSel={setSel} />}
      </div>
      {sel && <BuyBar s={s} sel={sel} onClose={() => setSel(null)} />}
    </div>
  );
}

type P = { s: GameState; sel: Sel; setSel: (x: Sel) => void };

function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="seg" style={{ margin: '4px 20px 12px' }}>
      {options.map(([v, l]) => (
        <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

const roomWheel = (s: GameState) => thingOfKind(s, 'home', 'wheel')?.item ?? 'wheel-w1';

function itemStatus(s: GameState, it: Item): { text: string; tone: 'owned' | 'lock' | 'price' } {
  const owned = s.inventory.items[it.id] ?? 0;
  if (owned > 0 && owned >= maxOwned(it.id)) {
    const where = placedArea(s, it.id);
    return { text: where === 'home' ? 'In your room' : where === 'garden' ? 'In your garden' : 'Owned', tone: 'owned' };
  }
  if (it.unlockLevel && s.level < it.unlockLevel) return { text: `Unlocks Lv ${it.unlockLevel}`, tone: 'lock' };
  return { text: String(it.price ?? ''), tone: 'price' };
}

function Card({ selected, onClick, art, name, tag, status, locked }: { selected: boolean; onClick: () => void; art: React.ReactNode; name: string; tag?: string; status: { text: string; tone: string }; locked?: boolean }) {
  return (
    <button className="panel" onClick={onClick} style={{ padding: 6, cursor: 'pointer', textAlign: 'left', position: 'relative', outline: selected ? '4px solid var(--butter)' : 'none', outlineOffset: 1, borderRadius: 18 }}>
      <div className="dots" style={{ height: 76, borderRadius: 12, background: locked ? '#EDE7DC' : '#F7EEDC', display: 'grid', placeItems: 'center', filter: locked ? 'grayscale(1) opacity(.7)' : undefined }}>{art}</div>
      {tag && (
        <span className="chip" style={{ position: 'absolute', left: 4, top: 4, background: 'var(--butter)', fontSize: 11 }}>
          {tag}
        </span>
      )}
      <div style={{ fontSize: 13, fontWeight: 800, marginTop: 4, lineHeight: '15px', minHeight: 30 }}>{name}</div>
      <div style={{ fontSize: 13, fontWeight: 800, color: status.tone === 'owned' ? 'var(--moss)' : status.tone === 'lock' ? 'var(--bark)' : 'var(--ink)' }}>
        {status.tone === 'owned' ? '✓ ' : status.tone === 'lock' ? <Icon id="lock" size={13} /> : <Icon id="seed" size={14} />} {status.text}
      </div>
    </button>
  );
}

function ItemGrid({ s, items, sel, setSel }: P & { items: Item[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
      {items.map((it) => {
        const st = itemStatus(s, it);
        return (
          <Card
            key={it.id}
            selected={sel?.id === it.id}
            onClick={() => setSel({ kind: 'item', id: it.id })}
            art={<SpriteFit id={it.sprite} w={86} h={68} />}
            name={it.name}
            tag={it.boost ? `+${it.boost.target[0].toUpperCase()}${it.boost.target.slice(1)}` : undefined}
            status={st}
            locked={st.tone === 'lock'}
          />
        );
      })}
    </div>
  );
}

const GroupTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="h2" style={{ fontSize: 18, margin: '14px 4px 8px' }}>
    {children}
  </h3>
);

function Furniture({ s, section, setSection, sel, setSel }: P & { section: string; setSection: (x: string) => void }) {
  const bundle = BUNDLES[0];
  const list = ITEMS.filter((it) => it.shopTab === 'furniture' && !it.isPlant);
  const general = list.filter((it) => it.slot !== 'wheel' && it.shopSection !== 'sofas-and-chairs' && (it.forSale || it.starter));
  const sofas = list.filter((it) => it.shopSection === 'sofas-and-chairs');
  const wheels = list.filter((it) => it.slot === 'wheel');
  return (
    <>
      <Seg value={section} onChange={(v) => { setSection(v); setSel(null); }} options={[['all', 'All furniture'], ['sofas', 'Sofas & chairs'], ['wheels', 'Wheels']]} />
      {section === 'all' && (
        <>
          {bundle && (
            <button className="panel dots" onClick={() => setSel({ kind: 'bundle', id: bundle.id })} style={{ width: '100%', padding: 14, textAlign: 'left', background: '#FCE9E2', marginBottom: 12, display: 'flex', cursor: 'pointer', outline: sel?.id === bundle.id ? '4px solid var(--butter)' : 'none' }}>
              <div className="grow">
                <span className="chip" style={{ background: 'var(--badge)', color: '#fff', fontSize: 11 }}>
                  NEW THIS WEEK
                </span>
                <div className="h1" style={{ marginTop: 6 }}>
                  {bundle.name}
                </div>
                <div className="small muted">{bundle.contents.map((c) => item(c)?.name).join(', ')}</div>
                <div className="row display" style={{ fontSize: 20, marginTop: 4 }}>
                  <SeedAmount n={bundle.price} size={20} />
                  <s style={{ fontSize: 14, color: 'var(--bark)' }}>{bundle.wasPrice.toLocaleString('en-GB')}</s>
                </div>
              </div>
              <div style={{ position: 'relative', width: 130 }}>
                {bundle.contents.map((c, i) => (
                  <SpriteFit key={c} id={item(c)!.sprite} w={70} h={70} style={{ position: 'absolute', left: i * 30, top: i === 2 ? 58 : 0, zIndex: i === 2 ? 0 : 1 }} />
                ))}
              </div>
            </button>
          )}
          <ItemGrid s={s} items={general} sel={sel} setSel={setSel} />
        </>
      )}
      {section === 'sofas' && (
        <>
          <Preview id={sel?.kind === 'item' && sofas.some((x) => x.id === sel.id) ? item(sel.id)!.sprite : sofas[0].sprite} title={sel ? item(sel.id)?.name : 'Sofas & chairs'} sub="Seats two · Rest + while Pip naps" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            {sofas.map((it) => (
              <Card key={it.id} selected={sel?.id === it.id} onClick={() => setSel({ kind: 'item', id: it.id })} art={<SpriteFit id={it.sprite} w={130} h={68} />} name={it.name} tag={it.boost ? boostLabel(it.boost) : undefined} status={itemStatus(s, it)} locked={itemStatus(s, it).tone === 'lock'} />
            ))}
          </div>
        </>
      )}
      {section === 'wheels' && (
        <>
          <Preview id={sel ? item(sel.id)?.sprite ?? 'wheel.w1' : item(roomWheel(s))!.sprite} title={sel ? item(sel.id)?.name : item(roomWheel(s))?.name} sub={`Looks only · Joy +${BALANCE.wheel.joyPerMin} a minute`} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            {wheels.map((it) => (
              <Card key={it.id} selected={sel?.id === it.id} onClick={() => setSel({ kind: 'item', id: it.id })} art={<SpriteFit id={it.sprite} w={70} h={70} />} name={it.name} status={itemStatus(s, it)} />
            ))}
          </div>
          <div className="small" style={{ border: '2.5px dashed var(--oak)', borderRadius: 18, padding: 12, marginTop: 12 }}>
            Every wheel works the same: Joy +{BALANCE.wheel.joyPerMin} and Energy −{BALANCE.wheel.energyPerMin} a minute while {s.pip.name} runs. Upgrades only change the look, and you can swap back any time.
          </div>
        </>
      )}
    </>
  );
}

function Preview({ id, title, sub }: { id: string; title?: string; sub?: string }) {
  return (
    <div className="panel dots" style={{ background: '#EAF3E0', padding: 12, marginBottom: 12, textAlign: 'center' }}>
      <SpriteFit id={id} w={220} h={130} />
      <div className="h2">{title}</div>
      <div className="small muted">{sub}</div>
    </div>
  );
}

function Decor({ s, sel, setSel }: P) {
  const groups = ['Walls', 'Floors', 'Decor', 'Garden'];
  const list = ITEMS.filter((it) => it.shopTab === 'decor' && (it.forSale || (s.inventory.items[it.id] ?? 0) > 0));
  return (
    <>
      {groups.map((g) => (
        <div key={g}>
          <GroupTitle>{g}</GroupTitle>
          <ItemGrid s={s} items={list.filter((it) => it.group === g)} sel={sel} setSel={setSel} />
        </div>
      ))}
    </>
  );
}

function Plants({ s, sel, setSel }: P) {
  const plants = ITEMS.filter((it) => it.isPlant);
  const next = plants.filter((p) => p.unlockLevel && p.unlockLevel > s.level).sort((a, b) => a.unlockLevel! - b.unlockLevel!)[0];
  return (
    <>
      {next && (
        <div className="panel row" style={{ background: '#EAF3E0', padding: 12, marginBottom: 6 }}>
          <div className="panel" style={{ width: 64, height: 64, display: 'grid', placeItems: 'center', borderRadius: 14 }}>
            <SpriteFit id={next.sprite} w={52} h={52} />
          </div>
          <div className="grow">
            <div className="row">
              <span className="h2 grow" style={{ fontSize: 18 }}>
                Next: {next.name}
              </span>
              <span className="small" style={{ fontWeight: 800 }}>
                Lv {s.level} → {next.unlockLevel}
              </span>
            </div>
            <Bar value={(s.level / next.unlockLevel!) * 100} color="var(--leaf)" />
            <div className="small muted" style={{ marginTop: 4 }}>
              Plants boost {s.pip.name}'s needs and care stats
            </div>
          </div>
        </div>
      )}
      <ItemGrid s={s} items={plants} sel={sel} setSel={setSel} />
      <GroupTitle>Garden seeds</GroupTitle>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {GARDEN_SEEDS.map((g) => (
          <Card
            key={g.id}
            selected={sel?.id === g.id}
            onClick={() => setSel({ kind: 'gardenSeed', id: g.id })}
            art={<SpriteFit id={g.sprites.ready} w={70} h={68} />}
            name={`${g.name} seeds`}
            tag={(s.inventory.gardenSeeds[gardenSeedPacketId(g.id)] ?? 0) ? `×${s.inventory.gardenSeeds[gardenSeedPacketId(g.id)]}` : undefined}
            status={{ text: String(g.price), tone: 'price' }}
          />
        ))}
      </div>
    </>
  );
}

function Food({ s, sel, setSel }: P) {
  const forSale = FOODS.filter((f) => f.forSale && !f.cures);
  const remedies = FOODS.filter((f) => f.forSale && f.cures);
  const mood = s.needs.tummy < 30 ? 'is hungry' : s.needs.tummy < 60 ? 'is peckish' : 'is nicely full';
  const tint: Record<string, string> = { staple: '#FBEFD9', fresh: '#EAF3E0', treat: '#FCE6EC', remedy: '#E6F0F1' };
  const FoodCard = ({ id }: { id: string }) => {
    const f = food(id)!;
    const have = s.inventory.food[id] ?? 0;
    return (
      <button className="panel" onClick={() => setSel({ kind: 'food', id })} style={{ padding: 4, textAlign: 'center', cursor: 'pointer', borderRadius: 16, outline: sel?.id === id ? '4px solid var(--butter)' : 'none', position: 'relative' }}>
        <div className="dots" style={{ background: tint[f.type], borderRadius: 10, height: 52, display: 'grid', placeItems: 'center' }}>
          <SpriteFit id={f.sprite} w={46} h={46} />
        </div>
        <div style={{ fontSize: 11, fontWeight: 800, lineHeight: '13px', minHeight: 26, marginTop: 2 }}>{f.name}</div>
        <div style={{ fontSize: 13, fontWeight: 800 }}>
          <Icon id="seed" size={12} /> {f.price}
        </div>
        {have > 0 && (
          <span className="badge" style={{ background: 'var(--ink)', width: 22, height: 22, fontSize: 12, top: -6, right: -6 }}>
            {have}
          </span>
        )}
      </button>
    );
  };
  return (
    <>
      <div className="panel row" style={{ padding: 10, gap: 10 }}>
        <Avatar look={lookOf(s)} size={52} />
        <div className="grow">
          <div className="row">
            <span className="h2 grow" style={{ fontSize: 18 }}>
              {s.pip.name} {mood}
            </span>
            <span className="small" style={{ fontWeight: 800 }}>
              <Icon id="apple" size={14} /> Tummy {Math.round(s.needs.tummy)}%
            </span>
          </div>
          <Bar value={s.needs.tummy} color="var(--need-tummy)" />
          <div className="small muted" style={{ marginTop: 3 }}>
            Staples fill the tummy, treats lift Joy
          </div>
        </div>
      </div>
      <GroupTitle>Pantry</GroupTitle>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7 }}>
        {forSale.map((f) => (
          <FoodCard key={f.id} id={f.id} />
        ))}
      </div>
      <GroupTitle>Remedies</GroupTitle>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7 }}>
        {remedies.map((f) => (
          <FoodCard key={f.id} id={f.id} />
        ))}
      </div>
    </>
  );
}

function Outfits({ s, section, setSection, sel, setSel }: P & { section: string; setSection: (x: string) => void }) {
  const coats = section === 'coats';
  const previewCoat = coats && sel?.kind === 'coat' ? sel.id : s.pip.coat;
  const previewScarf = !coats && sel?.kind === 'scarf' ? sel.id : s.pip.scarf;
  // Scarves are a Sproutling outfit, so preview on a Sproutling.
  const look = { stage: coats ? (s.pip.stage === 'seed' ? 'pipling' : s.pip.stage) : 'sproutling', coat: previewCoat, scarf: previewScarf };
  const list = coats ? SKINS : SCARVES;
  const ix = list.findIndex((x) => x.id === (coats ? previewCoat : previewScarf));
  const step = (d: number) => {
    const n = list[(ix + d + list.length) % list.length];
    setSel({ kind: coats ? 'coat' : 'scarf', id: n.id });
  };
  const current = coats ? skin(previewCoat) : scarf(previewScarf);
  return (
    <>
      <Seg value={section} onChange={(v) => { setSection(v); setSel(null); }} options={[['coats', 'Coats'], ['scarves', 'Scarves']]} />
      <div className="panel dots" style={{ background: '#FCE9E2', padding: 12, marginBottom: 12, position: 'relative', height: 250 }}>
        <button className="btn icon abs" style={{ left: 12, top: 90, borderRadius: '50%' }} onClick={() => step(-1)} aria-label="Previous">
          ‹
        </button>
        <button className="btn icon abs" style={{ right: 12, top: 90, borderRadius: '50%' }} onClick={() => step(1)} aria-label="Next">
          ›
        </button>
        <div className="pip idle abs" style={{ left: 110, top: 6, width: 150, height: 158 }}>
          <PipSprite look={look} width={150} />
        </div>
        <div className="abs" style={{ left: 0, right: 0, top: 172, textAlign: 'center' }}>
          <span className="h1" style={{ fontSize: 24 }}>
            {current?.name}
          </span>{' '}
          {coats && <span className="chip">{cap((current as (typeof SKINS)[number]).tier)}</span>}
          <div className="small muted">
            {coats ? `${(current as (typeof SKINS)[number]).basedOn} · works on every stage` : `${(current as (typeof SCARVES)[number]).colours} · a Sproutling outfit`}
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7 }}>
        {list.map((x) => {
          const owned = coats ? s.inventory.coats.includes(x.id) : s.inventory.scarves.includes(x.id);
          const on = coats ? s.pip.coat === x.id : s.pip.scarf === x.id;
          return (
            <button key={x.id} className="panel" onClick={() => setSel({ kind: coats ? 'coat' : 'scarf', id: x.id })} style={{ padding: 4, textAlign: 'center', cursor: 'pointer', borderRadius: 16, outline: sel?.id === x.id ? '4px solid var(--butter)' : 'none' }}>
              {coats ? (
                <Avatar look={{ stage: 'pipling', coat: x.id, scarf: 'coral-knit' }} size={50} />
              ) : (
                <SpriteFit id={(x as (typeof SCARVES)[number]).icon} w={50} h={50} />
              )}
              <div style={{ fontSize: 11, fontWeight: 800, lineHeight: '13px', minHeight: 26 }}>{x.name}</div>
              <div style={{ fontSize: 12, fontWeight: 800, color: owned ? 'var(--moss)' : 'var(--ink)' }}>{on ? '✓ On' : owned ? '✓ Owned' : <><Icon id="seed" size={12} /> {x.price.toLocaleString('en-GB')}</>}</div>
            </button>
          );
        })}
      </div>
      {!coats && <p className="small muted">Scarves show on {s.pip.name}'s Sproutling standing pose. Final forms wear their own outfits.</p>}
    </>
  );
}

const cap = (x: string) => x[0].toUpperCase() + x.slice(1);

function BuyBar({ s, sel, onClose }: { s: GameState; sel: NonNullable<Sel>; onClose: () => void }) {
  const nav = useNav();
  const [qty, setQty] = useState(1);
  let name = '';
  let desc = '';
  let price = 0;
  let currency: 'seeds' | 'dewdrops' = 'seeds';
  let owned = false;
  let lock: string | null = null;
  let equip: null | { label: string; on: boolean; fn: () => void } = null;
  let stepper = false;
  switch (sel.kind) {
    case 'item': {
      const it = item(sel.id)!;
      name = it.name;
      desc = [it.boost ? boostLabel(it.boost) : '', it.note && it.slot === 'veggie-bed' ? it.note : ''].filter(Boolean).join(' · ') || it.group;
      price = it.price ?? 0;
      currency = it.currency;
      owned = (s.inventory.items[it.id] ?? 0) >= maxOwned(it.id);
      if (it.unlockLevel && s.level < it.unlockLevel) lock = `Unlocks at Lv ${it.unlockLevel}`;
      if (!it.forSale) lock = owned ? null : 'Not sold here';
      if (it.slot === 'wheel' && (s.inventory.items[it.id] ?? 0) > 0)
        equip = { label: roomWheel(s) === it.id ? 'In your room' : 'Put in my room', on: roomWheel(s) === it.id, fn: () => run(equipWheel, it.id) };
      if (maxOwned(it.id) > 1) desc += ` · You have ${s.inventory.items[it.id] ?? 0} (${placedCount(s, it.id)} placed)`;
      break;
    }
    case 'bundle': {
      const b = BUNDLES.find((x) => x.id === sel.id)!;
      name = b.name;
      desc = `${b.contents.map((c) => item(c)?.name).join(', ')} · was ${b.wasPrice.toLocaleString('en-GB')}`;
      price = b.price;
      owned = b.contents.every((c) => (s.inventory.items[c] ?? 0) > 0);
      break;
    }
    case 'food': {
      const f = food(sel.id)!;
      name = f.name;
      desc = Object.entries(f.effects).map(([k, v]) => `${cap(k)} +${v}`).join(' · ') || (f.cures ? 'Cures the sniffles' : '');
      desc += ` · ${f.description}`;
      price = (f.price ?? 0) * qty;
      stepper = true;
      break;
    }
    case 'gardenSeed': {
      const g = GARDEN_SEEDS.find((x) => x.id === sel.id)!;
      name = `${g.name} seeds`;
      const crop = Object.entries(g.harvest.food).map(([k, v]) => `${v} × ${food(k)?.name ?? k}`).join(', ');
      desc = `Grows in ${(BALANCE.gardenGrowMinutes[g.id] ?? g.growMinutes) / 60} h · harvest ${g.harvest.seeds} seeds and ${crop}${g.regrowMinutes ? ' · fruits again' : ''}`;
      price = g.price * qty;
      stepper = true;
      break;
    }
    case 'coat': {
      const c = skin(sel.id)!;
      name = `${c.name} coat`;
      desc = c.description;
      price = c.price;
      owned = s.inventory.coats.includes(c.id);
      if (owned) equip = { label: s.pip.coat === c.id ? 'Wearing it' : 'Wear', on: s.pip.coat === c.id, fn: () => run(equipCoat, c.id) };
      break;
    }
    case 'scarf': {
      const c = scarf(sel.id)!;
      name = `${c.name} scarf`;
      desc = c.colours;
      price = c.price;
      owned = s.inventory.scarves.includes(c.id);
      if (owned) equip = { label: s.pip.scarf === c.id ? 'Wearing it' : 'Wear', on: s.pip.scarf === c.id, fn: () => run(equipScarf, c.id) };
      break;
    }
  }
  const doBuy = () => {
    const err = run(buy, sel.kind, sel.id, qty);
    if (err) return toast(err);
    toast(`Bought ${stepper && qty > 1 ? `${qty} × ` : ''}${name}!`);
    if (sel.kind === 'bundle') toast('Find them under Decorate › Add.');
  };
  return (
    <div className="abs" style={{ left: 0, right: 0, bottom: 0, height: 150, background: 'var(--ink)', color: 'var(--cream)', borderRadius: '24px 24px 0 0', padding: '12px 16px', zIndex: 20 }}>
      <div className="row">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="display" style={{ fontSize: 19 }}>
            {name}
          </div>
          <div className="small" style={{ opacity: 0.85, maxHeight: 36, overflow: 'hidden' }}>
            {desc}
          </div>
        </div>
        <button className="btn icon" style={{ background: 'transparent', color: 'var(--cream)', borderColor: 'var(--cream)', boxShadow: 'none' }} onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>
      <div className="row" style={{ marginTop: 10, gap: 10 }}>
        {stepper && (
          <div className="row" style={{ background: 'var(--parchment)', color: 'var(--ink)', borderRadius: 16, border: '2.5px solid var(--cream)', padding: '2px 6px' }}>
            <button className="btn sm" style={{ boxShadow: 'none', border: 'none', background: 'none', fontSize: 22 }} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Fewer">
              −
            </button>
            <span className="display" style={{ fontSize: 20, width: 24, textAlign: 'center' }}>
              {qty}
            </span>
            <button className="btn sm" style={{ boxShadow: 'none', border: 'none', background: 'none', fontSize: 22 }} onClick={() => setQty((q) => Math.min(BALANCE.maxQuantityPerPurchase, q + 1))} aria-label="More">
              +
            </button>
          </div>
        )}
        <span className="grow" />
        {equip && (
          <button className="btn" disabled={equip.on} onClick={equip.fn}>
            {equip.label}
          </button>
        )}
        {sel.kind === 'item' && (s.inventory.items[sel.id] ?? 0) > 0 && !equip && (
          // Straight to Decorate with the item in hand: drag it anywhere, then Place.
          <button className={spareCount(s, sel.id) > 0 ? 'btn primary' : 'btn'} onClick={() => nav.go({ name: placedArea(s, sel.id) ?? homeAreaFor(sel.id), place: sel.id })}>
            {spareCount(s, sel.id) > 0 ? 'Place it' : 'Move it'}
          </button>
        )}
        {!owned &&
          (lock ? (
            <button className="btn" disabled>
              <Icon id="lock" size={18} /> {lock}
            </button>
          ) : (
            <button className="btn primary" onClick={doBuy}>
              Buy for <Icon id={currency === 'dewdrops' ? 'dew' : 'seed'} size={20} /> {price.toLocaleString('en-GB')}
            </button>
          ))}
      </div>
    </div>
  );
}
