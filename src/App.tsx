import { lazy, Suspense, useEffect, useMemo } from 'react';
import { AppShell, type ShellView } from './AppShell';
import { BRAND } from './brand';
import { diffDays, todayStr } from './dates';
import { icon } from './icons';
import { checklist, schedule, totals } from './model';
import { go, useRoute } from './nav';
import { useStore } from './store';
import { configured } from './sync';
import { Ico } from './ui';
import { MapView } from './views/MapView';
import { Place } from './views/Place';
import { PlanView } from './views/PlanView';
import { Join } from './views/Join';
import { Timeline } from './views/Timeline';
import { Todo } from './views/Todo';

// Settings holds the sync steps and the trip tools and is not on the first screen: load it on idle instead of on the first tap.
const loadSettings = () => import('./views/Settings');
const Settings = lazy(() => loadSettings().then((m) => ({ default: m.Settings })));
if (typeof window !== 'undefined') (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 2000)))(() => void loadSettings());

const TITLES = { plan: 'Plan', map: 'Map', timeline: 'Timeline', todo: 'To-do', settings: 'Settings', join: 'Join' } as const;

export function App() {
  const { plan, status, sync: syncNow, undo, redo, canUndo, canRedo, cfg } = useStore();
  const route = useRoute();
  const sched = useMemo(() => schedule(plan), [plan]);
  const t = useMemo(() => totals(plan, sched), [plan, sched]);
  const tab = route.view === 'place' ? 'plan' : route.view === 'join' ? 'settings' : route.view;
  const total = diffDays(plan.start, plan.end);
  const urgent = useMemo(() => {
    const today = diffDays(plan.start, todayStr());
    return checklist(plan, sched, today).filter((i) => !i.done && i.due !== null && i.due - today <= 7).length;
  }, [plan, sched]);
  useEffect(() => {
    document.documentElement.classList.toggle('lock', route.view === 'map');
    return () => document.documentElement.classList.remove('lock');
  }, [route.view]);

  const budget = `${t.endDay}/${total} nights${t.over > 0 ? ` · ${t.over} over` : t.over < 0 ? ` · ${-t.over} free` : ''}`;
  const title = tab === 'settings' ? TITLES[route.view === 'join' ? 'join' : 'settings'] : budget;
  useEffect(() => { document.title = `${TITLES[tab]} - ${BRAND.name}`; }, [tab]);

  const views: ShellView[] = [
    { id: 'map', label: TITLES.map, icon: icon('map') },
    { id: 'timeline', label: TITLES.timeline, icon: icon('timeline') },
    { id: 'plan', label: TITLES.plan, icon: icon('format_list_bulleted') },
    { id: 'todo', label: TITLES.todo, icon: icon('checklist'), badge: urgent },
    { id: 'settings', label: TITLES.settings, icon: icon('settings'), badge: configured(cfg) ? 0 : 1 },
  ];
  const cloud = { off: ['cloud_off', configured(cfg) ? 'Not synced' : 'Set up sync'], idle: ['cloud_done', 'Synced'], syncing: ['sync', 'Syncing'], error: ['sync_problem', 'Sync failed'] }[status];
  const actions = (
    <>
      <button className={`sync ${status}`} onClick={() => (status === 'off' ? go({ view: 'settings' }) : void syncNow())} aria-label={`${cloud[1]}. ${status === 'off' ? 'Open settings' : 'Sync now'}`}>
        <Ico n={cloud[0]} /><span className="sync-text">{cloud[1]}</span>
      </button>
      <m-icon-button aria-label="Undo" icon={icon('undo')} disabled={canUndo ? undefined : true} onClick={undo} />
      <m-icon-button aria-label="Redo" icon={icon('redo')} disabled={canRedo ? undefined : true} onClick={redo} />
    </>
  );

  return (
    <AppShell views={views} active={tab} onChange={(v) => go({ view: v as 'plan' | 'map' | 'timeline' | 'todo' | 'settings' })} title={title} actions={actions}>
      {route.view === 'plan' && <PlanView />}
      {route.view === 'map' && <MapView />}
      {route.view === 'timeline' && <Timeline />}
      {route.view === 'place' && <Place id={route.id} />}
      {route.view === 'todo' && <Todo />}
      <Suspense fallback={null}>
        {route.view === 'settings' && <Settings />}
      </Suspense>
      {route.view === 'join' && <Join data={route.data} />}
    </AppShell>
  );
}
