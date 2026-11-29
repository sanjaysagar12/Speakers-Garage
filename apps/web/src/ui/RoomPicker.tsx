import { useEffect, useState } from 'react';
import { MAP_NAMES } from '@speakersgarage/shared';
import { useGameStore } from '../store/useGameStore';
import { serverHttp } from '../game/net/endpoints';

interface RoomInfo {
  id: string;
  map: string;
  players: number;
}

/**
 * Online / offline, and which room to join. Existing rooms come from the server's GET /rooms (polled while
 * the landing page is open); typing a new name creates that room on entry. Offline needs no server.
 */
export function RoomPicker() {
  const online = useGameStore((s) => s.online);
  const room = useGameStore((s) => s.roomId);
  const setOnline = useGameStore((s) => s.setOnline);
  const setRoom = useGameStore((s) => s.setRoom);
  const [rooms, setRooms] = useState<RoomInfo[] | null>(null);
  const [capacity, setCapacity] = useState(50);
  const [reachable, setReachable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!online) return;
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch(`${serverHttp()}/rooms`, { signal: AbortSignal.timeout(3000) });
        if (!r.ok) throw new Error(String(r.status));
        const j = (await r.json()) as { rooms: RoomInfo[]; capacity: number };
        if (!alive) return;
        setRooms(j.rooms);
        setCapacity(j.capacity);
        setReachable(true);
      } catch {
        if (alive) setReachable(false);
      }
    };
    void load();
    const t = window.setInterval(load, 5000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [online]);

  const chip = (on: boolean) => `rounded-full border px-3 py-0.5 text-xs font-medium transition ${on ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500'}`;
  const seg = (on: boolean) => `rounded-md px-2.5 py-1 text-xs font-medium transition ${on ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-800'}`;

  return (
    <div>
      <div className="mb-1.5 flex min-h-7 items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Room</span>
        <div className="flex rounded-lg bg-neutral-200/70 p-0.5" role="group" aria-label="Play">
          <button type="button" className={seg(online)} aria-pressed={online} onClick={() => setOnline(true)}>
            Online
          </button>
          <button type="button" className={seg(!online)} aria-pressed={!online} onClick={() => setOnline(false)}>
            Offline
          </button>
        </div>
      </div>
      {online ? (
        <>
          <input
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="speakers-garage"
            aria-label="Room name"
            title="Join a room where people are talking, or type a new name to start your own"
            className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-base text-neutral-900 outline-none transition focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/10"
          />
          {reachable === false && rooms === null && <p className="mt-1.5 text-xs text-red-700">The server is not reachable right now: you will play offline.</p>}
          {rooms && rooms.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5" role="list" aria-label="Open rooms">
              {rooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="listitem"
                  disabled={r.players >= capacity}
                  className={`${chip(r.id === room)} disabled:opacity-40`}
                  onClick={() => setRoom(r.id)}
                  title={MAP_NAMES[r.map] ?? r.map}
                >
                  {r.id} · {r.players}/{capacity}
                </button>
              ))}
            </div>
          )}
          {rooms && rooms.length === 0 && <p className="mt-1.5 text-xs text-neutral-500">Nobody here yet: “{room}” opens when you step in.</p>}
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-neutral-300 px-4 py-2.5 text-sm text-neutral-500">Explore alone, no server needed.</p>
      )}
    </div>
  );
}
