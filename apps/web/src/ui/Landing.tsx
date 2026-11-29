import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { micPermission, primeVoice } from '../voice/prime';
import { AvatarCustomizer } from './AvatarCustomizer';
import { RoomPicker } from './RoomPicker';

export function Landing() {
  const name = useGameStore((s) => s.name);
  const setName = useGameStore((s) => s.setName);
  const enter = useGameStore((s) => s.enterWorld);
  const online = useGameStore((s) => s.online);
  const micOn = useGameStore((s) => s.micOnJoin);
  const setMicOn = useGameStore((s) => s.setMicOnJoin);
  // only reads the permission state (no prompt): the hint is shown when the browser will ask
  const [perm, setPerm] = useState('unknown');
  useEffect(() => {
    void micPermission().then(setPerm);
  }, []);
  const willAsk = online && micOn && perm !== 'granted' && perm !== 'denied';
  return (
    <div className="landing-bg relative h-full w-full overflow-y-auto">
      <div className="relative flex min-h-full items-center justify-center p-3 sm:p-5">
        <form
          className="my-auto w-full max-w-4xl rounded-3xl border border-white/30 bg-white/[0.93] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.55)] backdrop-blur-2xl sm:p-7"
          onSubmit={(e) => {
            e.preventDefault();
            // inside the click: start audio and ask for the microphone now (the world loads meanwhile)
            primeVoice({ online, micOn });
            enter();
          }}
        >
          <header className="mb-5 flex items-center gap-3.5">
            <img src="/logo.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl shadow-md ring-1 ring-black/10" />
            <div>
              <h1 className="text-2xl font-semibold leading-tight tracking-tight text-neutral-900 sm:text-3xl">Speaker&apos;s Garage</h1>
              <p className="text-sm text-neutral-500">A shared world with spatial voice. Walk up to someone and talk.</p>
            </div>
          </header>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 flex min-h-7 items-center text-xs font-semibold uppercase tracking-wider text-neutral-500">Your name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                maxLength={18}
                autoFocus
                className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-base text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/10"
              />
            </label>
            <RoomPicker />
          </div>
          <AvatarCustomizer />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {online ? (
              <label className="flex items-center gap-2 text-sm font-medium text-neutral-800">
                <input type="checkbox" checked={micOn} onChange={(e) => setMicOn(e.target.checked)} className="h-4 w-4 accent-neutral-900" />
                Join with microphone on
                <span className="hidden font-normal text-neutral-500 md:inline">(M to mute)</span>
              </label>
            ) : (
              <span />
            )}
            <button
              type="submit"
              aria-describedby={willAsk ? 'mic-hint' : undefined}
              className="rounded-xl bg-neutral-900 px-10 py-3 text-base font-semibold text-white shadow-lg transition hover:bg-neutral-800 active:scale-[0.99] sm:min-w-[16rem]"
            >
              Enter the garage
            </button>
          </div>
          {willAsk && (
            <p id="mic-hint" className="mt-2 text-right text-xs text-neutral-500">
              Your browser will ask to use your microphone. You can say no and still listen.
            </p>
          )}
          {online && micOn && perm === 'denied' && (
            <p className="mt-2 text-right text-xs text-neutral-500">The microphone is blocked for this site: you will join listen-only.</p>
          )}
        </form>
      </div>
    </div>
  );
}
