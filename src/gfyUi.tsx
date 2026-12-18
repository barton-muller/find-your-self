import { useEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { chosenOption, legOvernight } from './model';
import { Ico } from './ui';
import type { IconName } from './glyphs';
import type { Leg } from './types';

// The names this app uses for icons, and the Material Symbols they are drawn with (see icons.ts).
const SYMBOL: Record<IconName, string> = {
  plane: 'flight', train: 'train', bus: 'directions_bus', boat: 'directions_boat', car: 'directions_car', bike: 'directions_bike', walk: 'directions_walk',
  arrow: 'arrow_forward', moon: 'bedtime', list: 'format_list_bulleted', map: 'map', timeline: 'timeline', settings: 'settings', check: 'check', sync: 'sync',
  alert: 'warning', fork: 'call_split', plus: 'add', x: 'close', cloud: 'cloud', minus: 'remove', up: 'keyboard_arrow_up', down: 'keyboard_arrow_down',
  reorder: 'swap_vert', undo: 'undo', redo: 'redo', locate: 'my_location', todo: 'checklist', bed: 'bed', download: 'download', bolt: 'bolt', fit: 'fit_screen',
  sun: 'wb_sunny', rain: 'rainy', flag: 'flag', pin: 'location_on', branch: 'call_split', help: 'help', book: 'menu_book', calendar: 'calendar_month',
  upload: 'upload', copy: 'content_copy', trash: 'delete', lock: 'lock', repo: 'folder', archive: 'archive', link: 'link', sparkle: 'stars',
  bookopen: 'menu_book', right: 'chevron_right', signout: 'logout', send: 'send',
};

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return <span className={`ic ${className ?? ''}`} style={{ width: size, height: size }}><Ico n={SYMBOL[name]} /></span>;
}

export const modeIcon = (mode: string): IconName => {
  const m = mode.toLowerCase();
  if (/(fly|flight|plane|air)/.test(m)) return 'plane';
  if (/(train|rail|metro)/.test(m)) return 'train';
  if (/(boat|ferry|ship|cruise)/.test(m)) return 'boat';
  if (/(bus|coach|minivan|van)/.test(m)) return 'bus';
  if (/(bike|scooter|moto)/.test(m)) return 'bike';
  if (/(car|taxi|grab|drive|cab)/.test(m)) return 'car';
  if (/(walk|hike|trek)/.test(m)) return 'walk';
  return 'arrow';
};

export function LegSummary({ leg }: { leg: Leg }) {
  const o = chosenOption(leg);
  if (!o) return <span className="ls">No transport yet</span>;
  return (
    <span className="ls">
      <Icon name={modeIcon(o.mode)} size={15} /> {o.mode || 'Transport'}
      {o.duration && ` · ${o.duration}`}
      {legOvernight(leg) && <><Icon name="moon" size={14} className="moon" /> overnight</>}
    </span>
  );
}

export function Stepper({ value, onChange, min = 0, label }: { value: number; onChange: (n: number) => void; min?: number; label?: string }) {
  return (
    <div className="stepper" role="group" aria-label={label ?? 'nights'}>
      <button type="button" aria-label="fewer nights" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}><Icon name="minus" size={18} /></button>
      <span><b>{value}</b> <small>{value === 1 ? 'night' : 'nights'}</small></span>
      <button type="button" aria-label="more nights" onClick={() => onChange(value + 1)}><Icon name="plus" size={18} /></button>
    </div>
  );
}

export function AutoTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [props.value]);
  return <textarea rows={1} {...props} ref={ref} />;
}
