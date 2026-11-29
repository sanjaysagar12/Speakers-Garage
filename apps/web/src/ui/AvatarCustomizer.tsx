import { Suspense, lazy, useEffect, useMemo, useState } from 'react';

// three.js-backed parts load on demand so the landing page's first download stays small
const AvatarPreview = lazy(() => import('./AvatarPreview').then((m) => ({ default: m.AvatarPreview })));
const renderThumb: typeof import('../game/models/character/thumbs').renderThumb = (...a) => import('../game/models/character/thumbs').then((m) => m.renderThumb(...a));
import { useGameStore } from '../store/useGameStore';
import { AVATAR_SLOTS, CLOTH_COLOURS, HAIR_COLOURS, SKIN_TONES, SLOT_FIELDS } from '@speakersgarage/shared';
import { enforceConflicts, resolveFit } from '../game/models/character/fitRules';
import type { AvatarConfig, Slot } from '../types';

const SLOTS: Array<{ id: Slot; label: string }> = [
  { id: 'hair', label: 'Hair' },
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Legs' },
  { id: 'shoes', label: 'Feet' },
  { id: 'hat', label: 'Hat' },
  { id: 'accessory', label: 'Extra' },
];

function OptionThumb({ cfg, slot, optionId, selected, onPick, label }: {
  cfg: AvatarConfig;
  slot: Slot;
  optionId: string;
  selected: boolean;
  onPick: () => void;
  label: string;
}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let dead = false;
    // debounce so dragging the colour picker does not queue dozens of renders
    const t = window.setTimeout(() => {
      void renderThumb(cfg, slot, optionId)
        .then((u) => !dead && setSrc(u))
        .catch(() => undefined);
    }, 120);
    return () => {
      dead = true;
      window.clearTimeout(t);
    };
  }, [cfg, slot, optionId]);
  return (
    <button
      type="button"
      onClick={onPick}
      title={label}
      aria-label={label}
      aria-pressed={selected}
      className={`relative aspect-[4/5] w-full overflow-hidden rounded-xl border transition ${
        selected ? 'border-neutral-900 bg-white ring-2 ring-neutral-900' : 'border-neutral-200 bg-white hover:border-neutral-400'
      }`}
    >
      {src ? <img src={src} alt="" className="absolute inset-0 h-full w-full object-contain" draggable={false} /> : <span className="absolute inset-0 grid place-items-center text-xs text-neutral-300">…</span>}
    </button>
  );
}

function Swatches({ colours, value, onPick }: { colours: string[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {colours.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`Colour ${c}`}
          onClick={() => onPick(c)}
          className={`h-7 w-7 rounded-full border border-black/10 transition ${
            value.toLowerCase() === c.toLowerCase() ? 'ring-2 ring-neutral-900 ring-offset-2' : 'hover:scale-110'
          }`}
          style={{ background: c }}
        />
      ))}
      <label className="relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-dashed border-neutral-400 text-xs font-semibold text-neutral-500 hover:border-neutral-700">
        <span aria-hidden>+</span>
        <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Custom colour" />
      </label>
    </div>
  );
}

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function AvatarCustomizer({ compact = false }: { compact?: boolean }) {
  const avatar = useGameStore((s) => s.avatar);
  const setAvatar = useGameStore((s) => s.setAvatar);
  const replaceAvatar = useGameStore((s) => s.replaceAvatar);
  const [slot, setSlot] = useState<Slot>('hair');
  const [yaw, setYaw] = useState(0.5);

  const field = SLOT_FIELDS[slot];
  const options = AVATAR_SLOTS[slot];
  const currentId = String(avatar[field.id]);
  const currentColour = String(avatar[field.colour]);
  const palette = slot === 'hair' ? HAIR_COLOURS : CLOTH_COLOURS;
  // layer rules: what the current outfit hides or adapts (the preview draws exactly this)
  const notes = useMemo(() => resolveFit(avatar).notes, [avatar]);

  const randomize = () => {
    replaceAvatar({
      skin: pick(SKIN_TONES),
      hairStyle: pick(AVATAR_SLOTS.hair).id,
      hairColor: pick(HAIR_COLOURS),
      topId: pick(AVATAR_SLOTS.top).id,
      topColor: pick(CLOTH_COLOURS),
      bottomId: pick(AVATAR_SLOTS.bottom).id,
      bottomColor: pick(CLOTH_COLOURS),
      shoesId: pick(AVATAR_SLOTS.shoes).id,
      shoesColor: pick(CLOTH_COLOURS),
      hatId: Math.random() < 0.6 ? 'none' : pick(AVATAR_SLOTS.hat).id,
      hatColor: pick(CLOTH_COLOURS),
      accessoryId: Math.random() < 0.5 ? 'none' : pick(AVATAR_SLOTS.accessory).id,
      accessoryColor: pick(CLOTH_COLOURS),
    });
  };

  const label = 'text-xs font-semibold uppercase tracking-wider text-neutral-500';
  const ghost = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-200/70';
  return (
    <div className={`grid gap-4 ${compact ? 'md:grid-cols-[220px_1fr]' : 'md:grid-cols-[240px_1fr]'}`}>
      {/* the stage: a big, calm preview with its two actions underneath */}
      <div className="flex flex-col">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-neutral-100 to-neutral-200 ring-1 ring-black/5">
          <Suspense fallback={<div className={`flex items-center justify-center text-sm text-neutral-400 ${compact ? 'h-[300px]' : 'h-[clamp(230px,36vh,340px)]'}`}>Loading preview…</div>}>
            <AvatarPreview avatar={avatar} yaw={yaw} className={`w-full ${compact ? 'h-[300px]' : 'h-[clamp(230px,36vh,340px)]'}`} />
          </Suspense>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2" title="Drag the preview to rotate">
          <button type="button" onClick={() => setYaw((y) => y + Math.PI / 2)} className={`${ghost} justify-center bg-neutral-100`}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" /></svg>
            Turn
          </button>
          <button type="button" onClick={randomize} className={`${ghost} justify-center bg-neutral-100`}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>
            Shuffle
          </button>
        </div>
              </div>

      {/* the editor: skin, then one category at a time */}
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className={label}>Skin</span>
          <Swatches colours={SKIN_TONES} value={avatar.skin} onPick={(c) => setAvatar({ skin: c })} />
        </div>

        <div role="tablist" aria-label="Customize" className="flex gap-1 border-b border-neutral-200">
          {SLOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={slot === s.id}
              onClick={() => setSlot(s.id)}
              className={`-mb-px flex-1 border-b-2 px-1 py-2 text-sm font-medium transition ${slot === s.id ? 'border-neutral-900 text-neutral-900' : 'border-transparent text-neutral-500 hover:text-neutral-800'}`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="grid max-h-[clamp(110px,25vh,210px)] p-1 grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-2 overflow-y-auto">
          {options.map((o) => (
            <OptionThumb
              key={o.id}
              cfg={avatar}
              slot={slot}
              optionId={o.id}
              label={o.label}
              selected={currentId === o.id}
              onPick={() => replaceAvatar(enforceConflicts({ ...avatar, [field.id]: o.id }, slot))}
            />
          ))}
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <span className={label}>Colour</span>
            <span className="text-sm font-medium text-neutral-700">{options.find((o) => o.id === currentId)?.label ?? ''}</span>
          </div>
          <Swatches colours={palette} value={currentColour} onPick={(c) => setAvatar({ [field.colour]: c } as Partial<AvatarConfig>)} />
        </div>
        {notes.length > 0 && (
          <ul className="text-xs leading-snug text-neutral-500" aria-label="How these items fit together">
            {notes.map((n) => (
              <li key={n}>· {n}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
