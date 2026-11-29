import { memo, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { gameStore } from '../store/gameStore';
import { voice } from '../voice/voice';
import { remotes } from '../game/net/entities';
import { EmoteBar } from './Social';
import { Icon } from './icons';

const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
};

/**
 * Voice controls. Voice joins on its own when entering an online room (see voice.ts). A microphone
 * indicator is always shown (live / muted / unavailable), with mute (M), deafen, push-to-talk (hold V),
 * device choice and connection quality. Without a microphone: a non-blocking banner and "Retry microphone".
 */
export const VoiceDock = memo(function VoiceDock() {
  const online = useGameStore((s) => s.net.status === 'online');
  const v = useGameStore(
    useShallow((s) => ({
      joined: s.voice.joined,
      joining: s.voice.joining,
      muted: s.voice.muted,
      deafened: s.voice.deafened,
      ptt: s.voice.ptt,
      micLive: s.voice.micLive,
      mic: s.voice.mic,
      micError: s.voice.micError,
      soundBlocked: s.voice.soundBlocked,
      speaking: s.voice.speaking,
      error: s.voice.error,
      peers: s.voice.peers,
      inputs: s.voice.inputs,
      outputs: s.voice.outputs,
      canPickOutput: s.voice.canPickOutput,
    })),
  );
  const [open, setOpen] = useState(false);

  // M: mute, hold V: push-to-talk
  useEffect(() => {
    if (!v.joined) return;
    const down = (e: KeyboardEvent) => {
      if (isTyping(e) || e.repeat) return;
      if (e.key === 'm' || e.key === 'M') voice.toggleMute();
      if (e.key === 'v' || e.key === 'V') voice.setPttHeld(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'v' || e.key === 'V') voice.setPttHeld(false);
    };
    const blur = () => voice.setPttHeld(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [v.joined]);

  const touch = useGameStore((s) => s.ui.isTouch);
  // popovers open away from the screen edge the dock sits on
  const pop = touch ? 'top-full mt-2 left-0' : 'bottom-full mb-3 left-1/2 -translate-x-1/2';
  const poor = v.peers.some((p) => p.quality === 'poor');
  const live = v.mic === 'live';
  const unavailable = v.mic === 'unavailable';

  return (
    <div className="pointer-events-auto relative">
      {online && v.joined && unavailable && (
        <div className={`hud absolute ${pop} flex w-max max-w-[min(22rem,90vw)] items-center gap-3 rounded-2xl py-2 pl-3.5 pr-2 text-xs text-white/85`} role="alert" data-testid="mic-banner">
          <span className="flex-1">{v.micError ?? 'No microphone.'}</span>
          <button className="shrink-0 rounded-full bg-white px-3 py-1.5 font-semibold text-neutral-900 transition hover:bg-white/90" onClick={() => void voice.retryMic()}>
            Retry microphone
          </button>
        </div>
      )}
      {online && v.joined && v.soundBlocked && (
        <button className={`hud absolute ${pop} w-max rounded-full px-4 py-2 text-sm font-semibold`} onClick={() => void voice.unlockSound()} data-testid="enable-sound">
          Click to enable sound
        </button>
      )}
      {online && v.joined && open && (
        <div className={`hud absolute ${pop} w-72 space-y-3 rounded-2xl p-4 text-sm text-white/85`}>
          <div className="hud-label">Voice</div>
          <label className="flex items-center justify-between gap-3">
            <span>Push to talk <kbd>V</kbd></span>
            <input type="checkbox" className="h-4 w-4 accent-emerald-400" checked={v.ptt} onChange={(e) => voice.setPushToTalk(e.target.checked)} />
          </label>
          {v.inputs.length > 0 && (
            <label className="block">
              <span className="text-xs text-white/55">Microphone</span>
              <select className="mt-1 w-full rounded-lg border border-white/15 bg-black/30 px-2 py-1.5 text-white" onChange={(e) => void voice.setInput(e.target.value)}>
                {v.inputs.map((d) => (
                  <option key={d.id} value={d.id} className="text-black">
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {v.canPickOutput && v.outputs.length > 0 && (
            <label className="block">
              <span className="text-xs text-white/55">Speaker</span>
              <select className="mt-1 w-full rounded-lg border border-white/15 bg-black/30 px-2 py-1.5 text-white" onChange={(e) => void voice.setOutput(e.target.value)}>
                {v.outputs.map((d) => (
                  <option key={d.id} value={d.id} className="text-black">
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {v.peers.length > 0 && (
            <ul className="space-y-1 text-xs">
              {v.peers.map((p) => (
                <li key={p.id} className="flex justify-between">
                  <span>{remotes.roster.get(p.id)?.name ?? `#${p.id}`}</span>
                  <span className={p.quality === 'poor' ? 'text-red-300' : p.quality === 'good' ? 'text-emerald-300' : 'text-white/40'}>{p.quality}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-white/45">Audio goes directly between players near you. Nothing is recorded or sent to the server.</p>
          <button className="w-full rounded-xl bg-white/10 py-1.5 font-semibold transition hover:bg-white/15" onClick={() => voice.leave()}>
            Leave voice
          </button>
          {v.error && <p className="text-xs text-red-300">{v.error}</p>}
        </div>
      )}

      <div className="hud flex items-center gap-0.5 rounded-full p-1">
        {online && !v.joined && (
          <>
            <button className="hud-btn !w-auto gap-2 px-3.5 text-sm font-semibold" disabled={v.joining} onClick={() => void voice.join()} title="Talk to people near you">
              <Icon name="mic" />
              {v.joining ? 'Connecting…' : 'Join voice'}
            </button>
            <span className="hud-sep" />
          </>
        )}
        {online && v.joined && (
          <>
            {/* the microphone: red while it sends, struck through when muted, amber when there is none */}
            <button
              className={`hud-btn ${live ? '!bg-red-500 !text-white hover:!bg-red-400' : unavailable ? '!text-amber-300' : ''}`}
              onClick={() => (unavailable ? void voice.retryMic() : voice.toggleMute())}
              aria-pressed={v.muted}
              aria-label={unavailable ? 'No microphone' : v.muted ? 'Unmute' : 'Mute'}
              title={unavailable ? 'No microphone: click to retry' : v.ptt ? 'Hold V to talk' : v.muted ? 'Unmute (M)' : 'Mute (M)'}
              data-mic={v.mic}
              role="status"
              aria-live="polite"
            >
              <Icon name={live ? 'mic' : 'micOff'} />
              {live && v.speaking && <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-red-300/70" />}
            </button>
            <button className="hud-btn" onClick={() => voice.toggleDeafen()} aria-pressed={v.deafened} aria-label={v.deafened ? 'Undeafen' : 'Deafen'} title={v.deafened ? 'Hear people again' : 'Deafen: hear nobody (also mutes you)'}>
              <Icon name={v.deafened ? 'headphonesOff' : 'headphones'} />
            </button>
            <button className="hud-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Voice settings" title="Voice settings">
              <Icon name="more" />
            </button>
            <span className={`px-2 text-xs font-medium ${poor ? 'text-red-300' : 'text-white/60'}`} title="People within earshot">
              {v.peers.length} nearby{poor ? ' · poor' : ''}
            </span>
            <span className="hud-sep" />
          </>
        )}
        <EmoteBar />
      </div>
      {online && !v.joined && v.error && (
        <p className={`hud absolute ${pop} w-max max-w-xs rounded-xl px-3 py-2 text-xs text-red-200`} role="alert">
          {v.error}
        </p>
      )}
    </div>
  );
});

/** Right-click (or click in the player list) on a player: volume, mute, block. */
export const PlayerMenu = memo(function PlayerMenu() {
  const menu = useGameStore((s) => s.voice.menu);
  const pv = useGameStore((s) => (menu ? s.voice.peerVolume[menu.id] : undefined));
  const blocked = useGameStore((s) => (menu ? s.voice.blocked.includes(menu.id) : false));
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && gameStore.getState().setVoice({ menu: null });
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menu]);
  if (!menu) return null;
  const info = remotes.roster.get(menu.id);
  if (!info) return null;
  const volume = pv?.volume ?? 1;
  const muted = pv?.muted ?? false;
  return (
    <div className="pointer-events-auto fixed inset-0 z-30" onClick={() => gameStore.getState().setVoice({ menu: null })} onContextMenu={(e) => e.preventDefault()}>
      <div
        className="hud absolute w-56 rounded-2xl p-3.5 text-sm text-white/85"
        style={{ left: Math.min(menu.x, window.innerWidth - 240), top: Math.min(menu.y, window.innerHeight - 200) }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`Player ${info.name}`}
      >
        <div className="mb-2 font-semibold text-white">{info.name}</div>
        <label className="mb-2 block">
          <span className="text-xs text-white/55">Volume {Math.round(volume * 100)}%</span>
          <input type="range" min={0} max={2} step={0.05} value={volume} onChange={(e) => voice.setPeerVolume(menu.id, Number(e.target.value), muted)} className="w-full accent-emerald-400" />
        </label>
        <div className="flex gap-2">
          <button className="flex-1 rounded-xl bg-white/10 py-1.5 font-semibold transition hover:bg-white/15" onClick={() => voice.setPeerVolume(menu.id, volume, !muted)}>
            {muted ? 'Unmute' : 'Mute'}
          </button>
          <button className={`flex-1 rounded-xl py-1.5 font-semibold transition ${blocked ? 'bg-white/10 hover:bg-white/15' : 'bg-red-500/80 text-white hover:bg-red-500'}`} onClick={() => voice.setBlocked(menu.id, !blocked)}>
            {blocked ? 'Unblock' : 'Block'}
          </button>
        </div>
        <p className="mt-2 text-xs text-white/45">Block hides their chat and voice for this session.</p>
      </div>
    </div>
  );
});
