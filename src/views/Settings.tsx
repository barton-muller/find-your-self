import { useEffect, useMemo, useRef, useState } from 'react';
import { diffDays } from '../dates';
import { overviewCount, planPts, prefetchOverview } from '../tiles';
import { FOLDER, listRemoteTrips, type RemoteTrip } from '../tripSync';
import { prettyName, slug, uniquePath } from '../trips';
import { inviteCode, makeInviteLink, parseInvite } from '../invite';
import { aiBrief } from '../aiBrief';
import { pushStarterFiles } from '../dataRepo';
import { history, readAt } from '../authExtras';
import { restorePlan } from '../model';
import { useStore } from '../store';
import { configured, type DirectConfig } from '../sync';
import { icon } from '../icons';
import { Icon } from '../gfyUi';
import { Section } from '../ui';
import { useConnect } from './connect/useConnect';
import { ConnectSteps } from './connect/ConnectSteps';
import { About } from './settings/About';
import { Appearance } from './settings/Appearance';
import { copyText, weatherReport } from '../weather';
import { BRAND } from '../brand';
import type { Plan } from '../types';

const GITHUB = 'https://github.com';

export function Settings() {
  const { setMeta, cfg, status, lastSynced, sync, plan, replacePlan, resetSeed, trips, activeTrip, switchTrip, newTrip, renameTrip, archiveTrip, importTrip, effCfg } = useStore();
  const c = useConnect();
  const file = useRef<HTMLInputElement>(null);
  const [tiles, setTiles] = useState<string>('');
  const [wx, setWx] = useState('');
  const [wxText, setWxText] = useState('');
  const pts = useMemo(() => planPts(plan), [plan]);
  const [remote, setRemote] = useState<RemoteTrip[]>([]);
  const [remoteMsg, setRemoteMsg] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [aiMsg, setAiMsg] = useState('');
  const [pasted, setPasted] = useState('');
  const [pasteErr, setPasteErr] = useState('');
  const conn: DirectConfig | null = configured(cfg) && cfg.kind !== 'gacb' ? cfg : null;
  const viaToken = !!conn && !conn.provider;
  const onGitHub = !!conn && conn.server === GITHUB;
  const makeInvite = () => {
    if (!conn) return;
    const branch = `u/${slug(inviteName || 'friend')}`;
    setInviteLink(makeInviteLink({ repo: conn.repo, token: conn.token ?? '', branch, name: inviteName.trim() || undefined }));
  };
  const say = (m: string, ms = 4000) => { setAiMsg(m); window.setTimeout(() => setAiMsg(''), ms); };
  const copyBrief = async (b: Parameters<typeof aiBrief>[0]) => say((await copyText(aiBrief(b))) ? 'Copied. Paste it into your AI agent.' : 'Could not copy.');
  const copyLink = async (link: string, ok: string) => say((await copyText(link)) ? ok : 'Could not copy.', 5000);
  const joinFromPaste = (v: string) => {
    setPasted(v);
    const code = inviteCode(v);
    if (code && parseInvite(v)) { setPasteErr(''); location.hash = `#/join/${code}`; }
    else setPasteErr(v.trim() ? 'This is not a valid invite link.' : '');
  };
  const refreshRemote = () => {
    if (!conn) { setRemote([]); setRemoteMsg(''); return; }
    setRemoteMsg('Checking the repo...');
    effCfg().then((x) => (x ? listRemoteTrips(x) : [])).then((r) => { setRemote(r); setRemoteMsg(''); }).catch((e) => setRemoteMsg(String(e.message ?? e)));
  };
  const [versions, setVersions] = useState<{ sha: string; date: string; author: string }[] | null>(null);
  const [histMsg, setHistMsg] = useState('');
  const fmtWhen = (d: string) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
  const tripPath = activeTrip.path ?? uniquePath(activeTrip.name, trips.list);
  const loadHistory = async () => {
    if (!conn || conn.provider !== 'github') return;
    setHistMsg('Loading...');
    try {
      setVersions(await history(conn.repo, `${FOLDER}${tripPath}`, conn.branch));
      setHistMsg('');
    } catch (e) {
      setHistMsg(String((e as Error).message ?? e));
    }
  };
  const restore = async (v: { sha: string; date: string }) => {
    if (!conn || !confirm(`Go back to the version from ${fmtWhen(v.date)}? Your current plan is replaced, and your other devices follow.`)) return;
    setHistMsg('Restoring...');
    try {
      const text = await readAt(conn.repo, `${FOLDER}${tripPath}`, v.sha);
      const old = text ? (JSON.parse(text) as Plan) : null;
      if (!old || old.v !== 1 || !old.stops || !old.legs) throw new Error('That version could not be read.');
      replacePlan(restorePlan(plan, old));
      setHistMsg('Restored. It syncs now.');
    } catch (e) {
      setHistMsg(String((e as Error).message ?? e));
    }
  };
  const addStarterFiles = () => {
    if (!conn) return;
    say('Adding the starter files for your AI agent...', 8000);
    pushStarterFiles(conn.repo, conn.branch, true)
      .then(() => say('Starter files added.'))
      .catch((e: Error) => say(`Could not add the starter files: ${e.message}`, 8000));
  };
  useEffect(refreshRemote, [cfg, lastSynced]); // eslint-disable-line react-hooks/exhaustive-deps
  const visible = trips.list.filter((t) => !t.archived);
  const known = new Set(trips.list.map((t) => t.path));
  const remoteOnly = remote.filter((r) => !known.has(r.path));
  const copyWeather = async () => {
    setWx('Fetching...');
    setWxText('');
    try {
      const t = await weatherReport(plan);
      if (await copyText(t)) setWx(`Copied (${t.split('\n').length} lines).`);
      else {
        setWx('Could not copy. Select the text below.');
        setWxText(t);
      }
    } catch (e) {
      setWx(`Failed: ${(e as Error).message}`);
    }
  };
  const refreshTiles = () =>
    overviewCount(pts).then((n) => setTiles(`${n.saved} of ${n.total} map tiles saved`)).catch(() => setTiles('Offline cache unavailable'));
  useEffect(() => { refreshTiles(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(plan, null, 1)], { type: 'application/json' }));
    a.download = `${slug(activeTrip.name)}.json`;
    a.click();
  };
  const importJson = async (f: File) => {
    try {
      const p = JSON.parse(await f.text()) as Plan;
      if (p.v !== 1 || !p.stops || !p.legs) throw new Error();
      if (confirm('Replace the current plan with this file?')) replacePlan({ ...p, metaUpdatedAt: Date.now() });
    } catch {
      alert('Not a valid plan file');
    }
  };
  const nights = Math.max(diffDays(plan.start, plan.end), 0);

  return (
    <div className="page set">
      <Section title="Your trip">
        <p className="line">Each trip is saved on this device. With sync on, each is also saved in your repo as <code>trips/&lt;name&gt;/plan.json</code>, and trips from your other devices show up here.</p>
        <m-textfield label="Name" variant="outlined" placeholder="Name your trip" value={activeTrip.name} onInput={(e: any) => renameTrip(activeTrip.id, e.target.value)} />
        <ul className="triplist">
          {visible.map((t) => (
            <li key={t.id} className={t.id === trips.active ? 'on' : ''}>
              <button className="tripbtn" onClick={() => switchTrip(t.id)}>
                <Icon name={t.id === trips.active ? 'check' : 'pin'} size={20} /> <span>{t.name || 'Untitled trip'}</span>
              </button>
              {t.id !== trips.active && (
                <m-icon-button aria-label={`Archive ${t.name}`} title="Archive (hide on this device)" icon={icon('archive')} onClick={() => confirm(`Hide "${t.name}" on this device? Its file in the repo stays.`) && archiveTrip(t.id)} />
              )}
            </li>
          ))}
          {remoteOnly.map((r) => (
            <li key={r.path} className="remote">
              <button className="tripbtn" onClick={async () => { const err = await importTrip(prettyName(r.name), r.path); if (err) alert(err); }}>
                <Icon name="cloud" size={20} /> <span>{prettyName(r.name)}</span> <small>in your repo</small>
              </button>
            </li>
          ))}
        </ul>
        {adding ? (
          <form className="newtrip" onSubmit={(e) => { e.preventDefault(); void newTrip(newName); setNewName(''); setAdding(false); }}>
            <m-textfield label="Name of the new trip" variant="outlined" value={newName} onInput={(e: any) => setNewName(e.target.value)} />
            <m-icon-button type="submit" variant="filled" aria-label="Create trip" icon={icon('check')} />
            <m-icon-button type="button" aria-label="Cancel" icon={icon('close')} onClick={() => setAdding(false)} />
          </form>
        ) : (
          <m-button variant="outlined" icon={icon('add')} onClick={() => setAdding(true)}>New trip</m-button>
        )}
        {remoteMsg && <p className="line">{remoteMsg}</p>}
        {!conn && <p className="line">Trips saved in your repo appear here once sync is set up.</p>}
      </Section>

      <Section title="Trip dates">
        <p className="line">When this trip starts and ends. The date of each stop follows from its nights. You can change these any time, for example to add days at the end.</p>
        <div className="grid2">
          <m-textfield label="Start" type="date" variant="outlined" value={plan.start} onInput={(e: any) => e.target.value && setMeta({ start: e.target.value })} />
          <m-textfield label="End" type="date" variant="outlined" value={plan.end} onInput={(e: any) => e.target.value && setMeta({ end: e.target.value })} />
        </div>
        <p className="line">{nights} nights.</p>
      </Section>

      <Section title="Sync">
        <p className="line">Your trips are saved to a private git repo that you own, so every device stays in step, and an AI agent such as Claude Code can edit the same repo. {BRAND.syncGuide && <a href={BRAND.syncGuide} target="_blank" rel="noreferrer">How it works</a>}</p>
        <ConnectSteps c={c} />
        {!conn && (
          <>
            <m-textfield label="Got an invite link? Paste it here" variant="outlined" placeholder="https://...#/j/..." value={pasted} onInput={(e: any) => joinFromPaste(e.target.value)} />
            {pasteErr && <p className="line err">{pasteErr}</p>}
          </>
        )}
        {conn && (
          <div className="actgrid">
            <m-button variant="outlined" icon={icon('content_copy')} onClick={() => copyBrief({ repo: conn.repo, token: conn.provider ? undefined : conn.token, branch: conn.branch, trip: activeTrip.name, path: tripPath, server: onGitHub ? undefined : conn.server })}>Copy for AI</m-button>
            {viaToken && onGitHub && (
              <m-button variant="outlined" icon={icon('link')} onClick={() => copyLink(makeInviteLink({ repo: conn.repo, token: conn.token ?? '', branch: conn.branch }), 'Link copied. Open it on your other device and press Join.')}>Link for another device</m-button>
            )}
            {conn.provider === 'github' && <m-button variant="outlined" icon={icon('folder')} onClick={addStarterFiles}>Add AI starter files</m-button>}
          </div>
        )}
        {aiMsg && <p className="line">{aiMsg}</p>}
        {status === 'error' && !conn && <p className="line err">Sync is not set up.</p>}
        {conn?.provider === 'github' && (
          <details className="adv" onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) void loadHistory(); }}>
            <summary>Version history</summary>
            {histMsg && <p className="line">{histMsg}</p>}
            {versions && versions.length > 0 && (
              <ul className="triplist">
                {versions.map((v, i) => (
                  <li key={v.sha}>
                    <button className="tripbtn" disabled={i === 0} onClick={() => restore(v)}>
                      <Icon name={i === 0 ? 'check' : 'undo'} size={20} /> <span>{fmtWhen(v.date)}</span> <small>{i === 0 ? 'current' : v.author}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {versions && versions.length === 0 && !histMsg && <p className="line">No versions yet. Sync first.</p>}
          </details>
        )}
        {conn && <p className="line"><button className="linkbtn" onClick={() => void sync()}>Sync now</button></p>}
      </Section>

      <Appearance />

      {conn && viaToken && onGitHub && (
        <Section title="Invite someone">
          <p className="line">Makes a link that sets up sync on another person's device, using this repo. They get their own branch, so their trips are saved separately, and they need no GitHub account. Anyone with the link can read and change everything in the repo.</p>
          <div className="newtrip">
            <m-textfield label="Their name" variant="outlined" value={inviteName} onInput={(e: any) => { setInviteName(e.target.value); setInviteLink(''); }} />
            <m-icon-button variant="filled" aria-label="Create invite link" icon={icon('link')} onClick={makeInvite} />
          </div>
          {inviteLink && (
            <>
              <m-textfield label="Invite link" variant="outlined" readonly value={inviteLink} />
              <div className="actgrid">
                <m-button variant="outlined" icon={icon('content_copy')} onClick={() => copyText(inviteLink)}>Copy</m-button>
                {typeof navigator.share === 'function' && <m-button variant="outlined" icon={icon('upload')} onClick={() => navigator.share({ title: 'Join my trips', url: inviteLink }).catch(() => {})}>Share</m-button>}
                <m-button variant="outlined" icon={icon('stars')} onClick={() => copyBrief({ repo: conn.repo, token: conn.token, branch: `u/${slug(inviteName || 'friend')}` })}>Copy for their AI agent</m-button>
              </div>
              <p className="line">Send both privately. They contain the token.</p>
            </>
          )}
        </Section>
      )}

      <Section title="Forecast for AI">
        <p className="line">Copies the Open-Meteo forecast for every upcoming stop, at its planned dates, as text you can paste into an AI chat. You can also add a weather connector (MCP) to your AI tool.</p>
        <m-button variant="outlined" icon={icon('content_copy')} onClick={copyWeather}>Copy forecast</m-button>
        {wx && <p className="line">{wx}</p>}
        {wxText && <textarea readOnly value={wxText} rows={8} onFocus={(e) => e.currentTarget.select()} />}
      </Section>

      <Section title="Offline map">
        <p className="line">Saves the whole world at low detail and the area around your stops in more detail, so the map still works without a connection. Other areas are saved as you browse them.</p>
        <m-button variant="outlined" icon={icon('download')} onClick={() => { setTiles('Downloading...'); prefetchOverview(pts, true).then(refreshTiles); }}>Download map</m-button>
        <p className="line">{tiles}</p>
      </Section>

      <Section title="Backup">
        <p className="line">Browsers can delete stored data, and iOS does so for sites you have not used for a while. Export a file now and then, or turn on sync.</p>
        <div className="actgrid">
          <m-button variant="outlined" icon={icon('download')} onClick={exportJson}>Export</m-button>
          <m-button variant="outlined" icon={icon('upload')} onClick={() => file.current?.click()}>Import</m-button>
        </div>
        <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        <div className="sub">
          <m-button variant="text" icon={icon('delete')} onClick={() => confirm('Replace everything with the example trip?') && resetSeed()}>Reset to example trip</m-button>
        </div>
      </Section>

      <About />

      <footer className="foot">
        <p>
          Built with AI (Claude), so expect rough edges. Free and open source: copy it and change it as you like.
          {' '}<a href={BRAND.guide} target="_blank" rel="noreferrer">Make your own copy</a>.
        </p>
        <p>
          Credits: weather and place search by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>;
          map data (c) <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors;
          rail lines from Natural Earth; road routes by OSRM.
        </p>
      </footer>
    </div>
  );
}
