import { useEffect, useState } from 'react';
import { dismissInstallHint } from '../game/actions';
import { run, useGame } from '../store';
import { Icon, useLayout } from './kit';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

let deferred: BeforeInstallPromptEvent | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as BeforeInstallPromptEvent;
});

const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** A gentle, dismissible "Add Pip to your Home Screen" card. No notifications. */
export function InstallHint() {
  const s = useGame();
  const [ready, setReady] = useState(false);
  // Wait a little after the first visit so it doesn't greet the player.
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 20_000);
    return () => window.clearTimeout(id);
  }, []);
  const lay = useLayout();
  if (!ready || s.ui.installHintDismissed || standalone() || s.care.careDays < 0) return null;
  const ios = isIos();
  if (!ios && !deferred) return null;
  return (
    <div className="abs panel row" style={{ left: 16, right: 16, top: 170 + lay.top, padding: 10, zIndex: 730, gap: 10 }}>
      <Icon id="home" size={32} />
      <div className="grow small">
        <div className="display" style={{ fontSize: 16 }}>
          Add {s.pip.name} to your Home Screen
        </div>
        {ios ? (
          <>
            Tap <b>Share</b> <span aria-hidden>⎋</span>, then <b>Add to Home Screen</b>. {s.pip.name} works offline too.
          </>
        ) : (
          <>Play full-screen, even offline.</>
        )}
      </div>
      {!ios && deferred && (
        <button
          className="btn sm primary"
          onClick={async () => {
            await deferred?.prompt();
            deferred = null;
            run(dismissInstallHint);
          }}
        >
          Add
        </button>
      )}
      <button className="btn sm" onClick={() => run(dismissInstallHint)} aria-label="Not now">
        Not now
      </button>
    </div>
  );
}
