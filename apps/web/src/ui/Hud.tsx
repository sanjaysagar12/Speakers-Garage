import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { gameBridge } from '../store/bridge';
import { Minimap } from './Minimap';
import { Joystick } from './Joystick';
import { Dialog } from './Dialog';
import { Wardrobe } from './Wardrobe';
import { QualitySettings } from './QualitySettings';
import { Suspense, lazy } from 'react';
import { ChatPanel, NetBadge } from './Social';
import { PlayerMenu, VoiceDock } from './Voice';
import { Icon } from './icons';

const clockLabel = (t: number): string => {
  const hours = (t * 24 + 6) % 24; // phase 0 is midnight-ish; shift so 0.3 reads as late morning
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/** F2 stats overlay: dev builds only */
const StatsOverlay = import.meta.env.DEV ? lazy(() => import('./StatsOverlay').then((m) => ({ default: m.StatsOverlay }))) : null;
/** F3 panel: dev builds only */
const DebugPanel = import.meta.env.DEV ? lazy(() => import('./DebugPanel').then((m) => ({ default: m.DebugPanel }))) : null;

export function Hud() {
  const name = useGameStore((s) => s.name);
  // only the fields the HUD shows (shallow compare): no re-render for unrelated ui changes
  const ui = useGameStore(
    useShallow((s) => ({
      muted: s.ui.muted,
      dayNight: s.ui.dayNight,
      timeOfDay: s.ui.dayNight ? s.ui.timeOfDay : 0,
      hintOpen: s.ui.hintOpen,
      isTouch: s.ui.isTouch,
      settingsOpen: s.ui.settingsOpen,
      debug: s.ui.debug,
    })),
  );
  const setUi = useGameStore((s) => s.setUi);
  const nearby = useGameStore((s) => s.nearby);
  const leave = useGameStore((s) => s.leaveWorld);
  const phase = ui.dayNight ? (ui.timeOfDay > 0.84 || ui.timeOfDay < 0.17 ? 'moon' : 'sun') : 'sun';
  const touchBtn = 'hud flex h-11 w-11 items-center justify-center rounded-full text-xl text-white transition active:scale-95';

  return (
    <div className="pointer-events-none absolute inset-0 z-10 font-sans">
      {/* top left: who you are, where, and who is here */}
      <div className="pointer-events-auto absolute left-3 top-3 flex items-center gap-1 rounded-full hud py-1 pl-1.5 pr-1">
        <img src="/logo.png" alt="Speaker's Garage" width={26} height={26} className="h-[26px] w-[26px] rounded-lg" />
        <span className="max-w-[9rem] truncate px-1.5 text-sm font-semibold">{name}</span>
        <span className="hud-sep" />
        <NetBadge />
      </div>

      {/* top right: a single toolbar, the minimap beneath it */}
      <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-end gap-3">
        <div className="pointer-events-auto hud flex items-center gap-0.5 rounded-full p-1">
          <button className="hud-btn" aria-label="Wardrobe" title="Wardrobe" onClick={() => setUi({ wardrobeOpen: true })}>
            <Icon name="shirt" />
          </button>
          <button className="hud-btn" aria-label={ui.muted ? 'Unmute' : 'Mute'} title={ui.muted ? 'Sound off' : 'Sound on'} aria-pressed={ui.muted} onClick={() => setUi({ muted: !ui.muted })}>
            <Icon name={ui.muted ? 'volumeOff' : 'volume'} />
          </button>
          <button
            className="hud-btn"
            aria-label="Toggle day and night"
            aria-pressed={ui.dayNight}
            title={ui.dayNight ? `Day/night on · ${clockLabel(ui.timeOfDay)}` : 'Day/night off'}
            onClick={() => setUi({ dayNight: !ui.dayNight })}
          >
            <Icon name={phase} />
          </button>
          <button className="hud-btn" aria-label="Settings" title="Quality and frame rate" aria-pressed={ui.settingsOpen} onClick={() => setUi({ settingsOpen: !ui.settingsOpen })}>
            <Icon name="sliders" />
          </button>
          <span className="hud-sep" />
          <button className="hud-btn hover:!bg-red-500/30" aria-label="Leave world" title="Leave" onClick={leave}>
            <Icon name="logout" />
          </button>
        </div>
        <div className="pointer-events-auto rounded-full bg-black/25 p-1 shadow-xl ring-1 ring-white/20 backdrop-blur">
          <Minimap />
        </div>
      </div>

      {/* bottom right: controls help, collapsed to a small button once dismissed */}
      {!ui.isTouch &&
        (ui.hintOpen ? (
          <div className="pointer-events-auto hud absolute bottom-3 right-3 w-64 rounded-2xl p-3.5 text-[13px]">
            <div className="mb-2 flex items-center justify-between">
              <span className="hud-label">Controls</span>
              <button className="text-white/50 transition hover:text-white" aria-label="Dismiss hint" onClick={() => setUi({ hintOpen: false })}>
                <Icon name="x" size={14} />
              </button>
            </div>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-white/80">
              <dt className="space-x-1"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt>
              <dd>Move · <kbd>Shift</kbd> run</dd>
              <dt><kbd>Click</kbd></dt>
              <dd>Walk there</dd>
              <dt><kbd>E</kbd></dt>
              <dd>Look closer at a ✦</dd>
              <dt><kbd>T</kbd></dt>
              <dd>Chat</dd>
              <dt className="space-x-1"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd></dt>
              <dd>Wave · dance · sit</dd>
              <dt><kbd>M</kbd> <kbd>V</kbd></dt>
              <dd>Mute · push-to-talk</dd>
            </dl>
          </div>
        ) : (
          <button className="hud hud-btn pointer-events-auto absolute bottom-3 right-3" aria-label="Show controls" title="Controls" onClick={() => setUi({ hintOpen: true })}>
            <Icon name="help" />
          </button>
        ))}
      {ui.hintOpen && ui.isTouch && (
        <div className="hud pointer-events-auto absolute right-3 top-[11.5rem] max-w-[11rem] rounded-2xl p-2.5 pr-7 text-xs text-white/85">
          <button className="absolute right-2 top-2 text-white/50" aria-label="Dismiss hint" onClick={() => setUi({ hintOpen: false })}>
            <Icon name="x" size={12} />
          </button>
          Drag the stick, tap the ground to walk, pinch to zoom.
        </div>
      )}

      {/* bottom centre: voice + emotes in one dock (on touch: under the top-left pill, clear of the stick) */}
      <div className={`pointer-events-none absolute flex flex-col gap-2 ${ui.isTouch ? 'left-3 top-16 items-start' : 'inset-x-0 bottom-4 items-center'}`}>
        <VoiceDock />
      </div>
      <div className={`absolute left-3 flex flex-col gap-2 ${ui.isTouch ? 'top-28' : 'bottom-4'}`}>
        <ChatPanel />
      </div>
      <PlayerMenu />

      {nearby && (
        <div className="pointer-events-auto absolute bottom-20 left-1/2 -translate-x-1/2">
          <button
            onClick={() => gameBridge.requestInteract()}
            className="hud flex items-center gap-2.5 rounded-full py-2 pl-3 pr-5 text-sm font-semibold transition hover:bg-black/60 active:scale-95"
          >
            {!ui.isTouch && <kbd className="!bg-amber-300 !px-1.5 !py-0.5 !text-xs !text-black">E</kbd>}
            {nearby.title}
          </button>
        </div>
      )}

      {ui.isTouch && (
        <div className="pointer-events-auto">
          <Joystick />
          <button
            aria-label="Interact"
            onClick={() => gameBridge.requestInteract()}
            className={`hud absolute bottom-10 right-8 flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold text-white transition ${
              nearby ? 'scale-100 opacity-100' : 'scale-90 opacity-40'
            }`}
          >
            E
          </button>
          <div className="absolute bottom-40 right-4 flex flex-col gap-2">
            <button className={touchBtn} aria-label="Zoom in" onClick={() => gameBridge.requestZoom(1.2)}>＋</button>
            <button className={touchBtn} aria-label="Zoom out" onClick={() => gameBridge.requestZoom(1 / 1.2)}>－</button>
          </div>
        </div>
      )}
      {DebugPanel && ui.debug && (
        <Suspense fallback={null}>
          <DebugPanel />
        </Suspense>
      )}
      <QualitySettings />
      {StatsOverlay && (
        <Suspense fallback={null}>
          <StatsOverlay />
        </Suspense>
      )}
      <div className="pointer-events-auto">
        <Dialog />
        <Wardrobe />
      </div>
    </div>
  );
}
