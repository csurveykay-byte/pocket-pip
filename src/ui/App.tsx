import { useEffect, useState } from 'react';
import { gardenSeed, STAGES } from '../data';
import { onGameEvent, useGame, useLoaded } from '../store';
import { BathScreen } from './Bath';
import { DevPanel, DevCtx } from './DevPanel';
import { Evolution } from './Evolution';
import { FirstRun } from './FirstRun';
import { GardenScreen } from './Garden';
import { Home } from './Home';
import { Journal } from './Journal';
import { MapScreen } from './MapScreen';
import { MiniGame } from './MiniGame';
import { PlaceScreen } from './Place';
import { Shop } from './Shop';
import { InstallHint } from './InstallHint';
import { NavCtx, PhoneFrame, toast, Toasts, type Route } from './kit';

const stageName = (id: string) => STAGES.find((s) => s.id === id)?.name ?? id;

/** Game events → toasts. Floats are shown by the screen that caused them. */
function useEventToasts() {
  useEffect(
    () =>
      onGameEvent((e) => {
        switch (e.type) {
          case 'toast':
            return toast(e.text);
          case 'levelUp':
            return toast(`Level up! Lv ${e.level}${e.unlocks.length ? ` · Unlocked: ${e.unlocks.join(', ')}` : ''}`, 'levelup');
          case 'careDay':
            return toast(`Care day ${e.day} complete!`, 'levelup');
          case 'stage':
            return toast(`{name} grew into a ${stageName(e.stage)}!`, 'levelup');
          case 'dozed':
            return toast('{name} dozed off. Shh…');
          case 'woke':
            return toast('{name} woke up, bright-eyed.');
          case 'poorly':
            return toast('Oh no, {name} has the sniffles. A Chamomile tonic will help.');
          case 'molly':
            return toast('Molly the mouse sent a Chamomile tonic!');
          case 'cropReady':
            return toast(`${gardenSeed(e.crop)?.name ?? 'Crop'} ready!`);
          case 'taskDone':
            return toast(`Task done: ${e.text} · +${e.seeds} seeds`);
        }
      }),
    [],
  );
}

export function App() {
  const loaded = useLoaded();
  return (
    <PhoneFrame>
      {loaded ? <Game /> : <div className="screen" style={{ display: 'grid', placeItems: 'center' }}><span className="h2">Pocket Pip</span></div>}
      <Toasts />
    </PhoneFrame>
  );
}

function Game() {
  const s = useGame();
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [, setHistory] = useState<Route[]>([]);
  const [devOpen, setDevOpen] = useState(false);
  useEventToasts();

  const nav = {
    route,
    go: (r: Route) => {
      setHistory((h) => [...h.slice(-10), route]);
      setRoute(r);
    },
    back: () => {
      setHistory((h) => {
        const prev = h[h.length - 1];
        setRoute(prev ?? { name: 'home' });
        return h.slice(0, -1);
      });
    },
  };

  let screen;
  if (s.firstRun.stage === 'seed' || s.firstRun.stage === 'naming') screen = <FirstRun />;
  else {
    switch (route.name) {
      case 'home':
        screen = <Home />;
        break;
      case 'garden':
        screen = <GardenScreen />;
        break;
      case 'map':
        screen = <MapScreen />;
        break;
      case 'place':
        screen = <PlaceScreen id={route.id} />;
        break;
      case 'game':
        screen = <MiniGame id={route.id} />;
        break;
      case 'shop':
        screen = <Shop initialTab={route.tab} initialSection={route.section} />;
        break;
      case 'journal':
        screen = <Journal initialTab={route.tab} />;
        break;
      case 'bath':
        screen = <BathScreen />;
        break;
    }
  }

  return (
    <NavCtx.Provider value={nav}>
      <DevCtx.Provider value={() => setDevOpen(true)}>
        {screen}
        {s.ui.pendingEvolution && <Evolution />}
        {s.firstRun.stage === 'done' && route.name === 'home' && <InstallHint />}
        {devOpen && <DevPanel onClose={() => setDevOpen(false)} />}
      </DevCtx.Provider>
    </NavCtx.Provider>
  );
}
