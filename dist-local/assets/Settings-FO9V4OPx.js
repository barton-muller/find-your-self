const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./app-DwpIsGWW.js","./core-IUlRufS4.js"])))=>i.map(i=>d[i]);
import{A as e,C as t,D as n,E as r,L as i,M as a,N as o,O as s,P as c,Q as l,S as u,T as d,_ as f,a as p,b as ee,c as m,d as h,f as g,g as _,h as v,i as te,j as ne,k as y,l as b,m as re,n as ie,o as ae,p as oe,r as se,s as ce,t as le,u as x,v as S,w as C,x as ue,y as de}from"./index-QUqEvUlo.js";var w=l();function fe(e){let t=e.server?new URL(e.server).host:`github.com`;return`Help me edit my trip plans. They are stored in a ${e.server?`git repo on ${t}`:`GitHub repo`} and shown in the trip planner app "${o.name}" (${o.repo}).

Repo: ${e.repo}
Branch: ${e.branch}
${e.token?`Token: ${e.token}
Clone: git clone --branch ${e.branch} https://${e.token}@${t}/${e.repo}.git`:`Clone: git clone --branch ${e.branch} https://${t}/${e.repo}.git
Sign in to ${e.server?t:`GitHub`} on this computer first${e.server?``:` (for example with: gh auth login)`}, so git can push to this private repo.`}
This app's files are in the folder ${o.folder}/ of the repo (other apps may use other folders). Work inside it, and read ${o.folder}/AGENTS.md first.
${e.path?`Current trip: "${e.trip??``}" in ${o.folder}/${e.path}. Other trips are in ${o.folder}/trips/<name>/plan.json.`:`Trips are in ${o.folder}/trips/<name>/plan.json.`}

${e.token?`The token is an access token with write access to this one repo. Use it only for this repo. Do not print it back, and do not write it into any file or commit.`:`Use my own login for this repo. Do not write credentials into any file or commit.`}

How to work:
1. Clone the repo and stay on branch ${e.branch}. ${e.branch===`main`||e.branch===`master`?`Pull before you start and commit to it normally.`:`It is my own branch. Do not switch to, edit or push to main or to other branches (u/...).`}
2. Read AGENTS.md and the DECISIONS.md files first. They hold the rules and my preferences. If AGENTS.md is missing, use the notes below.
3. Run git pull before you start. The app also commits to this branch.
4. If the repo has scripts/plan.py, edit trips through it. It validates the plan and keeps updatedAt right. Run python3 scripts/plan.py summary trips/<name>/plan.json before you push.
5. Commit with a short message and push to ${e.branch}. The app picks the change up the next time it syncs.
6. Tell me what you changed.

Plan format (if AGENTS.md is missing):
- plan: v:1, start, end (YYYY-MM-DD), startId, stops{}, legs{}, todos{}, metaUpdatedAt.
- stop: id (same as its key), name, lat, lng, nights, notes, days[] (free text per day), activeOut (the chosen outgoing leg at a fork), updatedAt, deleted.
- leg: id, from, to, options[] (id, mode, duration, cost, notes, overnight, extraDays, booked), chosen (option id), updatedAt, deleted.
- Dates come from walking the active path from startId: next arrival = arrival + nights + the chosen option's extraDays, plus one more day when the chosen option is overnight (nights are hotel nights; the night on the train or bus is not counted in them). A stop with several outgoing legs is a fork.
- Never remove records. Set deleted: true. Set updatedAt to the current time in milliseconds on every record you change. The app merges per record and the newest updatedAt wins.

More: README ${o.repo}#readme
Sync and AI guide: ${o.syncGuide}
Sharing with friends: ${o.repo}/blob/main/docs/FRIENDS.md
`}var T="# AGENTS.md (trip data repo)\n\n`CLAUDE.md` is a symlink to this file.\n\nThis repo is the data for trips planned in the Go Find Yourself app (https://github.com/barton-muller/find-your-self). Each trip is `trips/<name>/plan.json` and is the single source of truth for that trip. The app reads and writes these files on `main` through the GitHub Contents API.\n\nRead `DECISIONS.md` (preferences for every trip) and the `DECISIONS.md` inside the trip's folder first. They hold the traveller's preferences, constraints, route decisions and verified transport facts. Update them when a decision changes. Ask which trip is meant if it is not clear.\n\n## Editing rules\n1. Run `git pull --ff-only` first. The app commits to the branch it syncs with (\"Update trip plan\"), so a local copy goes stale quickly. Never write `plan.json` from an old copy.\n2. Edit through `scripts/plan.py`, not by hand-editing JSON. Pass the trip's path to `load()` and `save()`. `save()` refuses invalid plans, hard deletes, and any changed record whose `updatedAt` was not bumped.\n3. Run `python3 scripts/plan.py summary trips/<name>/plan.json` and look at every branch before pushing.\n4. Commit normally and push to the branch you have checked out. The app picks the change up on its next sync from the branch set in its Settings. In a repo shared with other people, each person has their own branch (`u/<name>`): stay on yours and do not edit or push to anyone else's. Never force-push or rewrite history.\n5. Say in your reply what changed and which fork is active.\n\n```python\nimport sys; sys.path.insert(0, 'scripts')\nfrom plan import *\np, orig = load('trips/example-trip/plan.json')\nstop(p, 'hanoi', name='Hanoi', nights=4, lat=21.0285, lng=105.8542)   # create or update, bumps updatedAt\nleg(p, 'hanoi-nb', 'hanoi', 'nb', [opt('o1', 'Train', '2h', '~EUR 8', 'notes')], 'o1')\nkill_leg(p, 'old-leg'); kill_stop(p, 'old-stop')                      # tombstones\np['stops']['fork-stop']['activeOut'] = 'hanoi-nb'; p['stops']['fork-stop']['updatedAt'] = now()\nsave(p, orig, 'trips/example-trip/plan.json')\n```\n\n## Data model\n- A new trip is a new folder `trips/<name>/` with a `plan.json` (copy the structure of an existing one) and a `DECISIONS.md`. Use lowercase names with dashes.\n- `plan`: `v:1`, `start`/`end` (YYYY-MM-DD), `startId`, `stops{}`, `legs{}`, `todos{}`, `metaUpdatedAt`.\n- `stop`: `id` (same as its key), `name`, `lat`/`lng`, `nights`, `notes`, `days[]` (free text per day), `activeOut` (chosen outgoing leg at a fork), `country`, `accom`, `accomBooked`, `updatedAt`, `deleted`.\n- `leg`: `id`, `from`, `to`, `options[]`, `chosen` (option id), `updatedAt`, `deleted`. An option has `id`, `mode`, `duration`, `cost`, `notes`, `overnight`, `extraDays`, `booked`.\n- A stop with more than one live outgoing leg is a fork. `activeOut` picks one. A stop with more than one incoming leg is a merge. The same real place on two branches is two stops (own id, same name and coordinates). A stop cannot sit twice on one path.\n- Dates come from walking the active path: `arrive[next] = arrive + nights + chosen.extraDays`, plus one day when the chosen option is overnight. `nights` are hotel nights: the night on a train or bus belongs to the leg, not to the stop it leaves (3 hotel nights then an overnight train arrives on day 4).\n- Deletes are tombstones (`deleted: true`), never removals. The app merges per record and the newest `updatedAt` (epoch milliseconds) wins. Bump `updatedAt` to now on anything you change.\n- A live leg must not point at a deleted stop. The validator checks this.\n\n## Conventions\n- Keep prices rough, in one currency, and mark them \"est\" when you did not source them. Write durations as door-to-door text such as `~3.5-4.5h`. Note the time zone when a train crosses one.\n- Notes carry the practical detail: departure times, booking window, what to check. Keep it free text.\n- Use short readable ids (`hanoi`, `hanoi-nb`) that are unique across the file.\n- Only set `booked` or `accomBooked` when the user says so.\n",pe=`# Preferences and constraints (all trips)

Keep this current. Notes that belong to one trip go in \`trips/<name>/DECISIONS.md\`.

## Traveller and preferences
- (Who is going, passports and visa limits, how you like to travel, things to avoid.)

## Constraints
- (Budget, fixed dates, accessibility needs, anything that applies to every trip.)
`,E="# My trip data\n\nThis repo holds your trips for the [Go Find Yourself](https://github.com/barton-muller/find-your-self) planner app. Each trip is one folder with one file, `trips/<name>/plan.json`.\n\nThe app saves to this repo when you change something, and reads from it when you open the app. A trip you start in the app gets its own folder on the first sync. You can also edit trips here, or ask an AI agent to do it. The agent rules are in `AGENTS.md`.\n\n## Files\n- `trips/<name>/plan.json`: one trip. Stops, transport between them, to-dos. `trips/example-trip` is the example trip from the app.\n- `trips/<name>/DECISIONS.md`: reasons behind that trip's route, checked transport facts, open questions.\n- `DECISIONS.md`: your preferences and constraints that apply to every trip.\n- `AGENTS.md`: rules for AI agents that edit this repo. `CLAUDE.md` points to the same file.\n- `scripts/plan.py`: checks the plans and prints a dated summary of every route option.\n\n```\npython3 scripts/plan.py check                       # validate every trip\npython3 scripts/plan.py summary trips/japan/plan.json   # dates for every fork combination of one trip\n```\n\n## Sharing with others\nIf several people use this repo, keep a branch called `template` with just these files, inside a `find-your-self/` folder. The app starts each person's branch (`u/<name>`) from it. See the [friends guide](https://github.com/barton-muller/find-your-self/blob/main/docs/FRIENDS.md).\n\n## Keep this repo private\nThe plans hold your dates, places and booking notes. Do not make the repo public.\n\nSetup steps for the app side (token, sync settings) are in the [sync guide](https://github.com/barton-muller/find-your-self/blob/main/docs/SYNC-AND-AI.md).\n",D=`#!/usr/bin/env python3
"""Validate, summarise and safely edit trip plans.

A repo can hold several trips: trips/<name>/plan.json.
CLI:   python scripts/plan.py check [path]      # validate every plan, or one; exit 1 on errors
       python scripts/plan.py summary [path]    # check + dated walk of every branch
Edits: from plan import *  (see AGENTS.md). With several trips, pass the path to load() and save(),
       or set PLAN=trips/<name>/plan.json. save() refuses invalid plans and records that changed
       without a newer updatedAt.
"""
import copy
import datetime as dt
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def plan_files():
    return sorted((ROOT / 'trips').glob('*/plan.json'))


def resolve(path=None):
    if path is None:
        path = os.environ.get('PLAN')
    if path is None:
        files = plan_files()
        if len(files) != 1:
            raise SystemExit('Several trips here: pass the path, or set PLAN=trips/<name>/plan.json')
        return files[0]
    path = Path(path)
    return path if path.is_absolute() else ROOT / path


def now():
    return int(time.time() * 1000)


def load(path=None):
    p = json.loads(resolve(path).read_text())
    return p, copy.deepcopy(p)


def live_legs(p):
    return [l for l in p['legs'].values() if not l.get('deleted')]


def outs(p):
    o = {}
    for l in live_legs(p):
        o.setdefault(l['from'], []).append(l)
    return o


def validate(p):
    err, warn = [], []
    S, L = p['stops'], p['legs']
    if p.get('v') != 1:
        err.append('v must be 1')
    for k in ('start', 'end'):
        try:
            dt.date.fromisoformat(p[k])
        except Exception:
            err.append(f'{k} is not YYYY-MM-DD')
    if p.get('startId') not in S or S[p['startId']].get('deleted'):
        err.append('startId is missing or deleted')
    for k, s in S.items():
        if s.get('id') != k:
            err.append(f'stop {k}: id mismatch')
        if not isinstance(s.get('nights'), int) or s['nights'] < 0:
            err.append(f'stop {k}: nights must be an int >= 0')
        if not isinstance(s.get('updatedAt'), int):
            err.append(f'stop {k}: updatedAt missing')
        for c in ('lat', 'lng'):
            if s.get(c) is not None and not isinstance(s[c], (int, float)):
                err.append(f'stop {k}: {c} must be a number or null')
        if not s.get('deleted') and not s.get('name'):
            warn.append(f'stop {k}: no name')
        if not s.get('deleted') and s.get('lat') is None:
            warn.append(f'stop {k} ({s.get("name")}): no coordinates (not drawn on the map)')
    for k, l in L.items():
        if l.get('id') != k:
            err.append(f'leg {k}: id mismatch')
        if not isinstance(l.get('updatedAt'), int):
            err.append(f'leg {k}: updatedAt missing')
        if l.get('deleted'):
            continue
        for e in ('from', 'to'):
            if l[e] not in S:
                err.append(f'leg {k}: {e} {l[e]} does not exist')
            elif S[l[e]].get('deleted'):
                err.append(f'leg {k}: {e} {l[e]} ({S[l[e]]["name"]}) is deleted')
        ids = [o['id'] for o in l['options']]
        if len(ids) != len(set(ids)):
            err.append(f'leg {k}: duplicate option ids')
        if l['options'] and l.get('chosen') not in ids:
            err.append(f'leg {k}: chosen {l.get("chosen")} not in options')
        for o in l['options']:
            if not isinstance(o.get('extraDays'), int) or o['extraDays'] < 0:
                err.append(f'leg {k}/{o["id"]}: extraDays must be an int >= 0')
            if not isinstance(o.get('overnight'), bool):
                err.append(f'leg {k}/{o["id"]}: overnight must be a bool')
    O = outs(p)
    for k, ls in O.items():
        if len(ls) > 1 and not S[k].get('deleted'):
            a = S[k].get('activeOut')
            if a not in [l['id'] for l in ls]:
                warn.append(f'fork {S[k]["name"]} ({k}): activeOut {a} is not one of its legs (app picks the first)')
    # every route should end at the same stop
    ends = [k for k, s in S.items() if not s.get('deleted') and k not in O]
    if len(ends) > 1:
        for k in ends:
            warn.append(f'stop {k} ({S[k]["name"]}) is a dead end; {len(ends)} stops have no onward leg. Join every branch to the final stop')
    # cycles + reachability
    seen, stack, cyc = set(), set(), []

    def dfs(u):
        seen.add(u)
        stack.add(u)
        for l in O.get(u, []):
            v = l['to']
            if v in stack:
                cyc.append(f'{u} -> {v}')
            elif v not in seen:
                dfs(v)
        stack.discard(u)
    if p.get('startId') in S:
        dfs(p['startId'])
    for c in cyc:
        err.append(f'cycle: {c}')
    for k, s in S.items():
        if not s.get('deleted') and k not in seen:
            warn.append(f'stop {k} ({s["name"]}) is not reachable from startId')
    return err, warn


def walk(p, force=None):
    """Dated rows along the active path (force = {stop id: leg id} to override forks)."""
    S, force = p['stops'], force or {}
    O = outs(p)
    t = dt.date.fromisoformat(p['start'])
    cur, rows = p['startId'], []
    while cur:
        s = S[cur]
        rows.append((t, s['name'], s['nights']))
        ls = O.get(cur, [])
        if not ls:
            t += dt.timedelta(days=s['nights'])
            break
        a = force.get(cur) or s.get('activeOut')
        l = next((x for x in ls if x['id'] == a), ls[0])
        o = next((x for x in l['options'] if x['id'] == l.get('chosen')), None)
        t += dt.timedelta(days=s['nights'] + ((o['extraDays'] + (1 if o['overnight'] else 0)) if o else 0))
        cur = l['to']
    return rows, t


def branches(p):
    """Every combination of fork choices -> (label, rows, end)."""
    O = outs(p)
    forks = [(k, ls) for k, ls in O.items() if len(ls) > 1]
    combos = [{}]
    for k, ls in forks:
        combos = [dict(c, **{k: l['id']}) for c in combos for l in ls]
    out = []
    for c in combos:
        rows, end = walk(p, c)
        label = ', '.join(f'{p["stops"][k]["name"]}->{p["stops"][p["legs"][v]["to"]]["name"]}' for k, v in c.items()) or 'single path'
        out.append((label, rows, end))
    return out


def summary(p):
    for label, rows, end in branches(p):
        print(f'\\n[{label}] ends {end} (plan end {p["end"]})')
        for d, n, nights in rows:
            print(f'  {d:%a %d %b}  {n} ({nights}n)')


def save(p, orig, path=None):
    """Write plan.json only if valid and every changed record has a newer updatedAt."""
    err, warn = validate(p)
    for kind in ('stops', 'legs'):
        for k, rec in p[kind].items():
            before = orig[kind].get(k)
            if before is None or rec == before:
                continue
            if rec['updatedAt'] <= before['updatedAt']:
                err.append(f'{kind[:-1]} {k} changed without a newer updatedAt')
        for k in orig[kind]:
            if k not in p[kind]:
                err.append(f'{kind[:-1]} {k} was removed; use tombstones (deleted: true)')
    for w in warn:
        print('warn:', w)
    if err:
        for e in err:
            print('ERROR:', e)
        raise SystemExit('refusing to save')
    p['metaUpdatedAt'] = max(p.get('metaUpdatedAt', 0), now())
    resolve(path).write_text(json.dumps(p, indent=1, ensure_ascii=False) + '\\n')


# helpers: every one bumps updatedAt
def opt(id, mode, duration='', cost='', notes='', overnight=False, extra=0):
    return dict(id=id, mode=mode, duration=duration, cost=cost, notes=notes, overnight=overnight, extraDays=extra)


def stop(p, id, **kw):
    s = p['stops'].get(id) or dict(id=id, name='', lat=None, lng=None, nights=1, notes='', days=[], activeOut=None)
    s.update(kw)
    s['updatedAt'] = now()
    p['stops'][id] = s


def leg(p, id, frm, to, options, chosen):
    l = p['legs'].get(id) or dict(id=id)
    l.update({'from': frm, 'to': to, 'options': options, 'chosen': chosen, 'updatedAt': now()})
    l.pop('deleted', None)
    p['legs'][id] = l


def kill_stop(p, id):
    p['stops'][id].update(deleted=True, updatedAt=now())


def kill_leg(p, id):
    p['legs'][id].update(deleted=True, updatedAt=now())


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'check'
    targets = [resolve(sys.argv[2])] if len(sys.argv) > 2 else plan_files()
    if not targets:
        raise SystemExit('No plan.json found in trips/*/.')
    failed = False
    for target in targets:
        print(f'== {target.relative_to(ROOT) if target.is_relative_to(ROOT) else target}')
        plan, _ = load(target)
        e, w = validate(plan)
        for x in w:
            print('warn:', x)
        for x in e:
            print('ERROR:', x)
        if cmd == 'summary':
            summary(plan)
        print(f'\\n{len(e)} errors, {len(w)} warnings\\n')
        failed = failed or bool(e)
    sys.exit(1 if failed else 0)
`,O=()=>S.client(`github`),k=(e,t,n)=>O().writeMany(e,t,n),me=(e,t,n)=>O().history(e,t,{branch:n,limit:20});async function he(e,t,n){let r=await O().read(e,t,n);return r&&`text`in r?r.text:null}var ge=Object.assign({"../data-template/AGENTS.md":T,"../data-template/CLAUDE.md":T,"../data-template/DECISIONS.md":pe,"../data-template/README.md":E,"../data-template/scripts/plan.py":D}),_e=`> This folder holds the trips of ${o.name} inside a repo that may hold other apps' data too. Work inside it (\`cd ${o.folder}\`). Paths below are relative to this folder.\n\n`;function A(){let e={};for(let[t,n]of Object.entries(ge)){let r=t.replace(`../data-template/`,``);r!==`CLAUDE.md`&&(e[`${o.folder}/${r}`]=r===`AGENTS.md`?_e+n.replace("`CLAUDE.md` is a symlink to this file.","`CLAUDE.md` imports this file."):n)}return e[`${o.folder}/CLAUDE.md`]=`@AGENTS.md
`,e[`CLAUDE.md`]=`@${o.folder}/AGENTS.md\n`,e}var j=e=>`# ${e}

Data kept by web apps that use GitHub as their storage. Each app keeps its files in its own folder.

- \`${o.folder}/\`: trips for ${o.name} (${o.repo}). AI agents: read \`${o.folder}/AGENTS.md\` first.
`,ve=(e,t,n=!1)=>k(e,{...n?{}:{"README.md":j(e.split(`/`)[1])},...n?Object.fromEntries(Object.entries(A()).filter(([e])=>e.startsWith(`${o.folder}/`))):A()},{branch:t,message:`Add starter files for ${o.name}`}).then(()=>void 0),M=/^[A-Za-z0-9._-]+$/,N=e=>M.test(e);function ye({auth:e,repoDescription:t=`Data for apps built on git-as-backend`,onInstall:n}={}){let r={phase:`loading`,providers:e.providers??[],provider:null,login:``,repos:[],busy:``,error:``,installUrl:e.installUrl?.()??null},i=new Set,a=0,o=e=>{r={...r,...e};for(let e of[...i])e()},s=e=>e?e.message??String(e):``,c={get state(){return r},subscribe(e){return i.add(e),()=>i.delete(e)},setError:e=>o({error:s(e)}),async refresh(){let t=++a;o({phase:`loading`,error:``,busy:``});let n=null;try{n=await e.active()}catch(e){o({error:s(e)})}if(t!==a)return;if(!n)return o({phase:`signed-out`,provider:null,login:``,repos:[]});let r=await e.login().catch(()=>``);t===a&&(o({phase:`signed-in`,provider:n,login:r,repos:[]}),await c.loadRepos())},async loadRepos(){let t=++a,n=r.provider;o({busy:`repos`,error:``});try{let r=(await e.repos()).map(e=>({...e,provider:n}));return t===a&&o({repos:r,busy:``}),r}catch(e){return t===a&&o({busy:``,error:s(e)}),[]}},async signIn(t){o({error:``,busy:`signin`});try{await e.signIn(t)}catch(e){o({busy:``,error:s(e)})}},async signOut(){a++;try{await e.signOut()}catch(e){return o({error:s(e)})}o({phase:`signed-out`,provider:null,login:``,repos:[],busy:``,error:``})},install(){return n?.(),r.installUrl},async create(n){if(n=String(n??``).trim(),!N(n))return o({error:`Use letters, numbers, dots, dashes or underscores in the repo name.`}),null;let i=r.provider;o({busy:`create`,error:``});try{let r=(await e.repos()).find(e=>e.full.split(`/`).pop()===n),a=r??await e.createRepo(n,{description:t}),s=(r?await e.repos():await e.repos().catch(()=>[])).map(e=>({...e,provider:i})),c=s.find(e=>e.id===a.id)??(i===`github`?null:{...a,provider:i});if(c)return o({repos:s.some(e=>e.id===c.id)?s:[...s,c],busy:``}),{repo:c,created:!r,existing:!!r};o({busy:``,error:`Created ${a.full}, but the app cannot reach it yet. Use Add existing and select it.`})}catch(e){o({busy:``,error:/already exists/.test(e?.message??``)?`You already have a repo called ${n}, but this app cannot reach it yet.${r.installUrl?` Use Add existing.`:``}`:s(e)})}return null}};return c}function be(){let e=(0,w.useMemo)(()=>ye({auth:S,onInstall:de,repoDescription:`Data for ${o.name}`}),[]),t=(0,w.useSyncExternalStore)(e.subscribe,()=>e.state);return(0,w.useEffect)(()=>{e.refresh()},[e]),{model:e,state:t}}var P=c();function F({open:e,title:t,onClose:n,children:r,actions:i}){let a=(0,w.useRef)(null);return(0,w.useEffect)(()=>{let t=a.current;t&&(e&&!t.open&&t.show(),!e&&t.open&&t.close())},[e]),(0,w.useEffect)(()=>{let e=a.current;return e?.addEventListener(`close`,n),()=>e?.removeEventListener(`close`,n)},[n]),(0,P.jsxs)(`m-dialog`,{ref:a,headline:t,children:[(0,P.jsx)(`div`,{className:`dialog-body`,children:r}),(0,P.jsx)(`div`,{slot:`actions`,children:i})]})}var I={github:`M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12`,gitlab:`m23.6004 9.5927-.0337-.0862L20.3.9814a.851.851 0 0 0-.3362-.405.8748.8748 0 0 0-.9997.0539.8748.8748 0 0 0-.29.4399l-2.2055 6.748H7.5375l-2.2057-6.748a.8573.8573 0 0 0-.29-.4412.8748.8748 0 0 0-.9997-.0537.8585.8585 0 0 0-.3362.4049L.4332 9.5015l-.0325.0862a6.0657 6.0657 0 0 0 2.0119 7.0105l.0113.0087.03.0213 4.976 3.7264 2.462 1.8633 1.4995 1.1321a1.0085 1.0085 0 0 0 1.2197 0l1.4995-1.1321 2.4619-1.8633 5.006-3.7489.0125-.01a6.0682 6.0682 0 0 0 2.0094-7.003z`,git:`M13.09 23.549a1.54 1.54 0 0 1-2.18 0L.451 13.089a1.54 1.54 0 0 1 0-2.179l7.191-7.19 2.733 2.733a1.85 1.85 0 0 0 .964 2.326v6.66a1.849 1.849 0 1 0 1.54 0V8.957l2.508 2.508a1.85 1.85 0 1 0 1.09-1.09l-2.634-2.634a1.85 1.85 0 0 0-2.378-2.377L8.73 2.63 10.91.451a1.54 1.54 0 0 1 2.179 0l10.459 10.46a1.54 1.54 0 0 1 0 2.179z`,codeberg:`M11.999.747A11.974 11.974 0 0 0 0 12.75c0 2.254.635 4.465 1.833 6.376L11.837 6.19c.072-.092.251-.092.323 0l4.178 5.402h-2.992l.065.239h3.113l.882 1.138h-3.674l.103.374h3.86l.777 1.003h-4.358l.135.483h4.593l.695.894h-5.038l.165.589h5.326l.609.785h-5.717l.182.65h6.038l.562.727h-6.397l.183.65h6.717A12.003 12.003 0 0 0 24 12.75 11.977 11.977 0 0 0 11.999.747zm3.654 19.104.182.65h5.326c.173-.204.353-.433.513-.65zm.385 1.377.18.65h3.563c.233-.198.485-.428.712-.65zm.383 1.377.182.648h1.203c.356-.204.685-.412 1.042-.648z`},L=e=>I[e]?`<svg viewBox="0 0 24 24" fill="currentColor"><path d="${I[e]}"/></svg>`:``,R={github:`GitHub`,gitlab:`GitLab`,codeberg:`Codeberg`},xe=e=>e?new Date(e).toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`}):`never`;function z(e,t,n){let r=(0,w.useRef)(n);r.current=n,(0,w.useEffect)(()=>{let n=e.current;if(!n)return;let i=e=>r.current(e);return n.addEventListener(t,i),()=>n.removeEventListener(t,i)})}function B(e){let{setCfg:t}=g();return e=>t({repo:e.full,branch:e.branch,provider:e.provider,server:e.provider===`github`?`https://github.com`:new URL(e.id).origin})}function V(){let{cfg:e,status:t,message:n,lastSynced:r}=g();return v(e)?t===`syncing`?{text:`Syncing...`,error:!1}:t===`error`?{text:`Sync failed: ${n}`,error:!0}:{text:`Synced ${xe(r)}`,error:!1}:{text:`Choose a repo to start syncing`,error:!1}}function H(){let{cfg:e,status:t,sync:n}=g(),[r,i]=v(e)?{off:[`cloud_off`,`Not synced`],idle:[`cloud_done`,`Synced`],syncing:[`sync`,`Syncing`],error:[`sync_problem`,`Sync failed`]}[t]:[`cloud_off`,`Choose a repo first`];return(0,P.jsx)(`m-icon-button`,{class:`syncbtn ${t}`,variant:`tonal`,"aria-label":`${i}. Sync now`,icon:y(r),disabled:!v(e)||void 0,onClick:()=>void n()})}function Se({c:e}){let{setCfg:t}=g(),{provider:n,login:r}=e.state;return(0,P.jsxs)(`div`,{className:`acct`,children:[(0,P.jsx)(`span`,{className:`avatar`,"aria-hidden":`true`,dangerouslySetInnerHTML:{__html:L(n??``)}}),(0,P.jsxs)(`span`,{className:`item-text`,children:[(0,P.jsx)(`span`,{className:`item-name`,children:r||`Signed in`}),(0,P.jsx)(`span`,{className:`item-note`,children:R[n??``]??n})]}),(0,P.jsx)(`m-icon-button`,{"aria-label":`Sign out`,icon:y(`logout`),onClick:()=>{t(null),e.model.signOut()}})]})}function Ce({c:e}){let{cfg:t,setCfg:n}=g(),[r,i]=(0,w.useState)(!1),[a,s]=(0,w.useState)({url:``,token:``,branch:``}),[c,l]=(0,w.useState)(``),[u,d]=(0,w.useState)(!1),f=async()=>{d(!0),l(``);try{n(await _(a.url,a.token,a.branch)),i(!1)}catch(e){l(e.message)}d(!1)};return v(t)&&t.kind!==`gacb`&&!t.provider?(0,P.jsxs)(`div`,{className:`acct`,children:[(0,P.jsx)(`span`,{className:`avatar`,children:(0,P.jsx)(x,{n:`key`})}),(0,P.jsxs)(`span`,{className:`item-text`,children:[(0,P.jsx)(`span`,{className:`item-name`,children:t.repo}),(0,P.jsx)(`span`,{className:`item-note`,children:`Access token`})]}),(0,P.jsx)(`m-icon-button`,{"aria-label":`Disconnect`,icon:y(`logout`),onClick:()=>n(null)})]}):(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)(`p`,{className:`line`,children:`Sign in to keep your data in your own git repo.`}),(0,P.jsxs)(`div`,{className:`actgrid`,children:[e.state.providers.map(t=>(0,P.jsx)(`m-button`,{variant:`filled`,icon:L(t),disabled:e.state.busy===`signin`||void 0,onClick:()=>void e.model.signIn(t),children:R[t]??t},t)),(0,P.jsx)(`m-button`,{variant:`filled`,icon:y(`key`),onClick:()=>i(!0),children:`Access token`})]}),e.state.error&&(0,P.jsx)(`p`,{className:`line err`,children:e.state.error}),(0,P.jsxs)(F,{open:r,title:`Connect with an access token`,onClose:()=>i(!1),actions:(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)(`m-button`,{variant:`text`,onClick:()=>i(!1),children:`Cancel`}),(0,P.jsx)(`m-button`,{variant:`filled`,disabled:!a.url.trim()||u||void 0,onClick:()=>void f(),children:u?`Checking...`:`Connect`})]}),children:[(0,P.jsx)(`m-textfield`,{label:`Repo address`,variant:`outlined`,placeholder:`https://github.com/you/data.git`,value:a.url,onInput:e=>s({...a,url:e.target.value})}),(0,P.jsx)(`m-textfield`,{label:`Access token`,variant:`outlined`,type:`password`,value:a.token,onInput:e=>s({...a,token:e.target.value})}),(0,P.jsx)(`m-textfield`,{label:`Branch (optional)`,variant:`outlined`,value:a.branch,onInput:e=>s({...a,branch:e.target.value})}),c&&(0,P.jsx)(`p`,{className:`line err`,children:c}),(0,P.jsx)(`p`,{className:`line`,children:(0,P.jsx)(`a`,{href:o.tokenGuide,target:`_blank`,rel:`noreferrer`,children:`How to make a token`})})]})]})}function we({c:e,open:t,onClose:n}){let[r,i]=(0,w.useState)(`app-data`),a=B(e),o=async()=>{let t=await e.model.create(r);t&&(a(t.repo),n())},s=e.state.busy===`create`;return(0,P.jsxs)(F,{open:t,title:`New repo`,onClose:n,actions:(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)(`m-button`,{variant:`text`,onClick:n,children:`Cancel`}),(0,P.jsx)(`m-button`,{variant:`filled`,disabled:!r.trim()||s||void 0,onClick:()=>void o(),children:s?`Creating...`:`Create`})]}),children:[(0,P.jsx)(`m-textfield`,{label:`Repo name`,variant:`outlined`,"supporting-text":`A private repo in your account`,value:r,onInput:e=>i(e.target.value)}),e.state.error&&(0,P.jsx)(`p`,{className:`line err`,children:e.state.error})]})}var U=e=>{let t=e.model.install();t&&(location.href=t)};function W(){let{cfg:e,setCfg:t,status:n,message:r}=g(),i=e?.kind===`gacb`?e.callerId:void 0,a=e?.kind===`gacb`?e.shares.map(e=>f[e.grant.kind].label).join(`, `):``;return(0,P.jsxs)(`ol`,{className:`steps`,children:[(0,P.jsx)(G,{n:1,title:`Shared list`,done:!0,body:(0,P.jsxs)(`p`,{className:`line`,children:[`You're syncing someone else's `,a||`data`,i?` as ${i}`:``,`. You can only do what they allowed — nothing else about their data can change from here.`]})}),n===`error`&&(0,P.jsx)(G,{n:2,title:`Sync`,done:!1,body:(0,P.jsxs)(`p`,{className:`line err`,children:[`Sync failed: `,r]})}),(0,P.jsx)(G,{n:n===`error`?3:2,title:`Leave`,done:!1,body:(0,P.jsx)(`m-button`,{variant:`outlined`,onClick:()=>t(null),children:`Stop following this list`})})]})}function G({n:e,title:t,done:n,body:r,trailing:i}){return(0,P.jsxs)(`li`,{className:`step`,children:[(0,P.jsx)(`span`,{className:`stepno${n?` done`:``}`,children:n?(0,P.jsx)(x,{n:`check`}):e}),(0,P.jsxs)(`div`,{className:`stepbody`,children:[(0,P.jsxs)(`div`,{className:`steptitle`,children:[(0,P.jsx)(`span`,{children:t}),i]}),r]})]})}function Te({c:e}){let{cfg:t}=g(),n=B(e),r=V(),[i,a]=(0,w.useState)(!1),o=(0,w.useRef)(null);if(z(o,`change`,t=>{let r=e.state.repos.find(e=>e.full===t.target.value);r&&n(r)}),t?.kind===`gacb`)return(0,P.jsx)(W,{});let s=e.state.phase===`signed-in`,c=v(t),l=v(t)?t.repo:``,u=e.state.repos.map(e=>e.full).filter(e=>e!==l);l&&u.unshift(l);let d=e.state.phase===`loading`||e.state.busy===`repos`;return(0,P.jsxs)(`ol`,{className:`steps`,children:[(0,P.jsx)(G,{n:1,title:`Account`,done:s||c&&!t?.provider,body:e.state.phase===`loading`?(0,P.jsx)(`p`,{className:`line`,children:`Checking sign-in...`}):s?(0,P.jsx)(Se,{c:e}):(0,P.jsx)(Ce,{c:e})}),(0,P.jsx)(G,{n:2,title:`Repository`,done:c,body:s||l?(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)(`m-radios`,{ref:o,value:l,children:u.map(e=>(0,P.jsx)(`m-radio`,{value:e,children:e},e))},u.join()),d&&(0,P.jsx)(`p`,{className:`line`,children:l?`Loading your other repos...`:`Loading repos...`}),s&&(0,P.jsxs)(`div`,{className:`actgrid`,children:[(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`add`),onClick:()=>a(!0),children:`New repo`}),e.state.installUrl&&(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`folder_open`),onClick:()=>U(e),children:`Add existing`})]}),e.state.error&&!i&&s&&(0,P.jsx)(`p`,{className:`line err`,children:e.state.error})]}):(0,P.jsx)(`p`,{className:`line`,children:d?`Checking sign-in...`:`Sign in first.`})}),(0,P.jsx)(G,{n:3,title:`Sync`,done:c,body:(0,P.jsx)(`p`,{className:`line${r.error?` err`:``}`,children:r.text}),trailing:(0,P.jsx)(H,{})}),(0,P.jsx)(we,{c:e,open:i,onClose:()=>a(!1)})]})}var K=`v1.0.0 (build 4208d3e)`;async function Ee(e=`none (running in a browser)`){if(typeof window>`u`||!(`__TAURI_INTERNALS__`in window))return e;try{let{getVersion:e,getTauriVersion:t}=await i(async()=>{let{getVersion:e,getTauriVersion:t}=await import(`./app-DwpIsGWW.js`);return{getVersion:e,getTauriVersion:t}},__vite__mapDeps([0,1]),import.meta.url);return`v${await e()} (Tauri ${await t()})`}catch{return`unknown`}}var q={title:`About`,source:`Source on GitHub`,web:`Web content`,shell:`App shell`,browser:`none (running in a browser)`};function De({labels:e}){let t={...q,...e},[n,r]=(0,w.useState)(`...`);return(0,w.useEffect)(()=>{Ee(t.browser).then(r)},[t.browser]),(0,P.jsxs)(h,{title:t.title,children:[(0,P.jsxs)(`p`,{className:`line`,children:[o.name,`: `,o.tagline]}),(0,P.jsx)(`p`,{className:`line`,children:(0,P.jsx)(`a`,{href:o.repo,target:`_blank`,rel:`noreferrer`,children:t.source})}),(0,P.jsxs)(`p`,{className:`line`,children:[t.web,`: `,K]}),(0,P.jsxs)(`p`,{className:`line`,children:[t.shell,`: `,n]})]})}var J=e=>e[0].toUpperCase()+e.slice(1),Oe={title:`Appearance`,theme:`Theme`,mode:`Light or dark`,contrast:`Contrast`,words:{}};function ke({labels:e}){let t={...Oe,...e},n=e=>t.words[e]??J(e),[r,i]=(0,w.useState)(p),a=(0,w.useRef)(null),o=(0,w.useRef)(null),s=(0,w.useRef)(null),c=e=>{let t={...r,...e};i(t),te(t,!0)};return z(a,`change`,e=>c({theme:e.target.value})),z(o,`change`,e=>c({mode:e.target.value})),z(s,`change`,e=>c({contrast:e.target.value})),(0,P.jsxs)(h,{title:t.title,children:[(0,P.jsx)(`m-select`,{ref:a,label:t.theme,value:r.theme,children:Object.keys(se).map(e=>(0,P.jsx)(`m-select-option`,{value:e,children:n(e)},e))}),(0,P.jsx)(`p`,{className:`line sub`,children:t.mode}),(0,P.jsx)(`m-radios`,{ref:o,value:r.mode,children:ie.map(e=>(0,P.jsx)(`m-radio`,{value:e,children:n(e)},e))}),(0,P.jsx)(`p`,{className:`line sub`,children:t.contrast}),(0,P.jsx)(`m-radios`,{ref:s,value:r.contrast,children:le.map(e=>(0,P.jsx)(`m-radio`,{value:e,children:n(e)},e))})]})}var Ae=[[0,`clear`],[1,`mostly clear`],[2,`partly cloudy`],[3,`overcast`],[45,`fog`],[48,`fog`],[51,`drizzle`],[53,`drizzle`],[55,`drizzle`],[56,`freezing drizzle`],[57,`freezing drizzle`],[61,`light rain`],[63,`rain`],[65,`heavy rain`],[66,`freezing rain`],[67,`freezing rain`],[71,`light snow`],[73,`snow`],[75,`heavy snow`],[77,`snow grains`],[80,`showers`],[81,`showers`],[82,`heavy showers`],[85,`snow showers`],[86,`snow showers`],[95,`thunderstorm`],[96,`thunderstorm, hail`],[99,`thunderstorm, hail`]],je=e=>e===null?`?`:Ae.find(([t])=>t===e)?.[1]??`code ${e}`,Y=e=>new Date(`${e}T12:00:00`).toLocaleDateString(`en-GB`,{weekday:`short`,day:`numeric`,month:`short`}),X=(e,t)=>`${e.toFixed(2)},${t.toFixed(2)}`;async function Me(t){let n=s(t),i=r(t).filter(e=>e.lat!==null&&e.lng!==null&&n.arrive[e.id]!==void 0).map(r=>({x:r,from:e(t.start,n.arrive[r.id]),to:e(t.start,n.arrive[r.id]+r.nights),on:n.path.includes(r.id)})).sort((e,t)=>e.from<t.from?-1:+(e.from>t.from)),o=a(),c=i.filter(e=>e.to>=o),l=[...new Map(c.map(e=>[X(e.x.lat,e.x.lng),e.x])).values()];if(!l.length)return`No upcoming stops with coordinates.`;let u=`https://api.open-meteo.com/v1/forecast?latitude=`+l.map(e=>e.lat.toFixed(3)).join(`,`)+`&longitude=`+l.map(e=>e.lng.toFixed(3)).join(`,`)+`&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto&forecast_days=16`,d=await fetch(u);if(!d.ok)throw Error(`Open-Meteo HTTP ${d.status}`);let f=await d.json(),p=Array.isArray(f)?f:[f],ee=new Map(l.map((e,t)=>[X(e.lat,e.lng),p[t].daily])),m=[`Weather forecast from Open-Meteo, fetched ${new Date().toLocaleString(`en-GB`)}. Units: C, mm. Row: day, high/low, rain mm, rain chance, conditions.`,`Plan ${t.start} to ${t.end}. "alt" marks stops on an inactive branch (dates are their earliest possible arrival).`,``];for(let e of c){let t=ee.get(X(e.x.lat,e.x.lng));m.push(`${e.x.name||`Unnamed`}${e.on?``:` (alt)`}, ${e.x.nights}n, ${Y(e.from)} to ${Y(e.to)}`);let n=t.time.map((e,t)=>[e,t]).filter(([n,r])=>n>=e.from&&n<=e.to&&t.temperature_2m_max[r]!==null&&t.temperature_2m_min[r]!==null);if(!n.length)m.push(`  no forecast available yet (beyond the ~15-day window)`);else for(let[e,r]of n){let n=t.precipitation_probability_max[r];m.push(`  ${Y(e)}: ${Math.round(t.temperature_2m_max[r])}/${Math.round(t.temperature_2m_min[r])}, ${t.precipitation_sum[r]??`?`}mm, ${n==null?`?`:n+`%`}, ${je(t.weather_code[r])}`)}}return m.join(`
`)}async function Z(e){try{return await navigator.clipboard.writeText(e),!0}catch{let t=document.createElement(`textarea`);t.value=e,t.style.position=`fixed`,t.style.opacity=`0`,document.body.appendChild(t),t.select();let n=document.execCommand(`copy`);return t.remove(),n}}var Ne=`https://github.com`;function Q(){let{setMeta:e,cfg:r,status:i,lastSynced:a,sync:s,plan:c,replacePlan:l,resetSeed:f,trips:p,activeTrip:_,switchTrip:te,newTrip:ie,renameTrip:se,archiveTrip:le,importTrip:x,effCfg:S}=g(),de=be(),T=(0,w.useRef)(null),[pe,E]=(0,w.useState)(``),[D,O]=(0,w.useState)(``),[k,ge]=(0,w.useState)(``),_e=(0,w.useMemo)(()=>ue(c),[c]),[A,j]=(0,w.useState)([]),[M,N]=(0,w.useState)(``),[ye,F]=(0,w.useState)(!1),[I,L]=(0,w.useState)(``),[R,xe]=(0,w.useState)(``),[z,B]=(0,w.useState)(``),[V,H]=(0,w.useState)(``),[Se,Ce]=(0,w.useState)(``),[we,U]=(0,w.useState)(``),W=v(r)&&r.kind!==`gacb`?r:null,G=!!W&&!W.provider,K=!!W&&W.server===Ne,Ee=()=>{if(!W)return;let e=`u/${C(R||`friend`)}`;B(ce({repo:W.repo,token:W.token??``,branch:e,name:R.trim()||void 0}))},q=(e,t=4e3)=>{H(e),window.setTimeout(()=>H(``),t)},J=async e=>q(await Z(fe(e))?`Copied. Paste it into your AI agent.`:`Could not copy.`),Oe=async(e,t)=>q(await Z(e)?t:`Could not copy.`,5e3),Ae=e=>{Ce(e);let t=ae(e);t&&m(e)?(U(``),location.hash=`#/join/${t}`):U(e.trim()?`This is not a valid invite link.`:``)},je=()=>{W?(N(`Checking the repo...`),S().then(e=>e?re(e):[]).then(e=>{j(e),N(``)}).catch(e=>N(String(e.message??e)))):(j([]),N(``))},[Y,X]=(0,w.useState)(null),[Q,$]=(0,w.useState)(``),Pe=e=>e?new Date(e).toLocaleString([],{dateStyle:`medium`,timeStyle:`short`}):``,Fe=_.path??d(_.name,p.list),Ie=async()=>{if(W&&W.provider===`github`){$(`Loading...`);try{X(await me(W.repo,`${oe}${Fe}`,W.branch)),$(``)}catch(e){$(String(e.message??e))}}},Le=async e=>{if(W&&confirm(`Go back to the version from ${Pe(e.date)}? Your current plan is replaced, and your other devices follow.`)){$(`Restoring...`);try{let t=await he(W.repo,`${oe}${Fe}`,e.sha),r=t?JSON.parse(t):null;if(!r||r.v!==1||!r.stops||!r.legs)throw Error(`That version could not be read.`);l(n(c,r)),$(`Restored. It syncs now.`)}catch(e){$(String(e.message??e))}}},Re=()=>{W&&(q(`Adding the starter files for your AI agent...`,8e3),ve(W.repo,W.branch,!0).then(()=>q(`Starter files added.`)).catch(e=>q(`Could not add the starter files: ${e.message}`,8e3)))};(0,w.useEffect)(je,[r,a]);let ze=p.list.filter(e=>!e.archived),Be=new Set(p.list.map(e=>e.path)),Ve=A.filter(e=>!Be.has(e.path)),He=async()=>{O(`Fetching...`),ge(``);try{let e=await Me(c);await Z(e)?O(`Copied (${e.split(`
`).length} lines).`):(O(`Could not copy. Select the text below.`),ge(e))}catch(e){O(`Failed: ${e.message}`)}},Ue=()=>ee(_e).then(e=>E(`${e.saved} of ${e.total} map tiles saved`)).catch(()=>E(`Offline cache unavailable`));(0,w.useEffect)(()=>{Ue()},[]);let We=()=>{let e=document.createElement(`a`);e.href=URL.createObjectURL(new Blob([JSON.stringify(c,null,1)],{type:`application/json`})),e.download=`${C(_.name)}.json`,e.click()},Ge=async e=>{try{let t=JSON.parse(await e.text());if(t.v!==1||!t.stops||!t.legs)throw Error();confirm(`Replace the current plan with this file?`)&&l({...t,metaUpdatedAt:Date.now()})}catch{alert(`Not a valid plan file`)}},Ke=Math.max(ne(c.start,c.end),0);return(0,P.jsxs)(`div`,{className:`page set`,children:[(0,P.jsxs)(h,{title:`Your trip`,children:[(0,P.jsxs)(`p`,{className:`line`,children:[`Each trip is saved on this device. With sync on, each is also saved in your repo as `,(0,P.jsx)(`code`,{children:`trips/<name>/plan.json`}),`, and trips from your other devices show up here.`]}),(0,P.jsx)(`m-textfield`,{label:`Name`,variant:`outlined`,placeholder:`Name your trip`,value:_.name,onInput:e=>se(_.id,e.target.value)}),(0,P.jsxs)(`ul`,{className:`triplist`,children:[ze.map(e=>(0,P.jsxs)(`li`,{className:e.id===p.active?`on`:``,children:[(0,P.jsxs)(`button`,{className:`tripbtn`,onClick:()=>te(e.id),children:[(0,P.jsx)(b,{name:e.id===p.active?`check`:`pin`,size:20}),` `,(0,P.jsx)(`span`,{children:e.name||`Untitled trip`})]}),e.id!==p.active&&(0,P.jsx)(`m-icon-button`,{"aria-label":`Archive ${e.name}`,title:`Archive (hide on this device)`,icon:y(`archive`),onClick:()=>confirm(`Hide "${e.name}" on this device? Its file in the repo stays.`)&&le(e.id)})]},e.id)),Ve.map(e=>(0,P.jsx)(`li`,{className:`remote`,children:(0,P.jsxs)(`button`,{className:`tripbtn`,onClick:async()=>{let n=await x(t(e.name),e.path);n&&alert(n)},children:[(0,P.jsx)(b,{name:`cloud`,size:20}),` `,(0,P.jsx)(`span`,{children:t(e.name)}),` `,(0,P.jsx)(`small`,{children:`in your repo`})]})},e.path))]}),ye?(0,P.jsxs)(`form`,{className:`newtrip`,onSubmit:e=>{e.preventDefault(),ie(I),L(``),F(!1)},children:[(0,P.jsx)(`m-textfield`,{label:`Name of the new trip`,variant:`outlined`,value:I,onInput:e=>L(e.target.value)}),(0,P.jsx)(`m-icon-button`,{type:`submit`,variant:`filled`,"aria-label":`Create trip`,icon:y(`check`)}),(0,P.jsx)(`m-icon-button`,{type:`button`,"aria-label":`Cancel`,icon:y(`close`),onClick:()=>F(!1)})]}):(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`add`),onClick:()=>F(!0),children:`New trip`}),M&&(0,P.jsx)(`p`,{className:`line`,children:M}),!W&&(0,P.jsx)(`p`,{className:`line`,children:`Trips saved in your repo appear here once sync is set up.`})]}),(0,P.jsxs)(h,{title:`Trip dates`,children:[(0,P.jsx)(`p`,{className:`line`,children:`When this trip starts and ends. The date of each stop follows from its nights. You can change these any time, for example to add days at the end.`}),(0,P.jsxs)(`div`,{className:`grid2`,children:[(0,P.jsx)(`m-textfield`,{label:`Start`,type:`date`,variant:`outlined`,value:c.start,onInput:t=>t.target.value&&e({start:t.target.value})}),(0,P.jsx)(`m-textfield`,{label:`End`,type:`date`,variant:`outlined`,value:c.end,onInput:t=>t.target.value&&e({end:t.target.value})})]}),(0,P.jsxs)(`p`,{className:`line`,children:[Ke,` nights.`]})]}),(0,P.jsxs)(h,{title:`Sync`,children:[(0,P.jsxs)(`p`,{className:`line`,children:[`Your trips are saved to a private git repo that you own, so every device stays in step, and an AI agent such as Claude Code can edit the same repo. `,o.syncGuide&&(0,P.jsx)(`a`,{href:o.syncGuide,target:`_blank`,rel:`noreferrer`,children:`How it works`})]}),(0,P.jsx)(Te,{c:de}),!W&&(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)(`m-textfield`,{label:`Got an invite link? Paste it here`,variant:`outlined`,placeholder:`https://...#/j/...`,value:Se,onInput:e=>Ae(e.target.value)}),we&&(0,P.jsx)(`p`,{className:`line err`,children:we})]}),W&&(0,P.jsxs)(`div`,{className:`actgrid`,children:[(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`content_copy`),onClick:()=>J({repo:W.repo,token:W.provider?void 0:W.token,branch:W.branch,trip:_.name,path:Fe,server:K?void 0:W.server}),children:`Copy for AI`}),G&&K&&(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`link`),onClick:()=>Oe(ce({repo:W.repo,token:W.token??``,branch:W.branch}),`Link copied. Open it on your other device and press Join.`),children:`Link for another device`}),W.provider===`github`&&(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`folder`),onClick:Re,children:`Add AI starter files`})]}),V&&(0,P.jsx)(`p`,{className:`line`,children:V}),i===`error`&&!W&&(0,P.jsx)(`p`,{className:`line err`,children:`Sync is not set up.`}),W?.provider===`github`&&(0,P.jsxs)(`details`,{className:`adv`,onToggle:e=>{e.currentTarget.open&&Ie()},children:[(0,P.jsx)(`summary`,{children:`Version history`}),Q&&(0,P.jsx)(`p`,{className:`line`,children:Q}),Y&&Y.length>0&&(0,P.jsx)(`ul`,{className:`triplist`,children:Y.map((e,t)=>(0,P.jsx)(`li`,{children:(0,P.jsxs)(`button`,{className:`tripbtn`,disabled:t===0,onClick:()=>Le(e),children:[(0,P.jsx)(b,{name:t===0?`check`:`undo`,size:20}),` `,(0,P.jsx)(`span`,{children:Pe(e.date)}),` `,(0,P.jsx)(`small`,{children:t===0?`current`:e.author})]})},e.sha))}),Y&&Y.length===0&&!Q&&(0,P.jsx)(`p`,{className:`line`,children:`No versions yet. Sync first.`})]}),W&&(0,P.jsx)(`p`,{className:`line`,children:(0,P.jsx)(`button`,{className:`linkbtn`,onClick:()=>void s(),children:`Sync now`})})]}),(0,P.jsx)(ke,{}),W&&G&&K&&(0,P.jsxs)(h,{title:`Invite someone`,children:[(0,P.jsx)(`p`,{className:`line`,children:`Makes a link that sets up sync on another person's device, using this repo. They get their own branch, so their trips are saved separately, and they need no GitHub account. Anyone with the link can read and change everything in the repo.`}),(0,P.jsxs)(`div`,{className:`newtrip`,children:[(0,P.jsx)(`m-textfield`,{label:`Their name`,variant:`outlined`,value:R,onInput:e=>{xe(e.target.value),B(``)}}),(0,P.jsx)(`m-icon-button`,{variant:`filled`,"aria-label":`Create invite link`,icon:y(`link`),onClick:Ee})]}),z&&(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)(`m-textfield`,{label:`Invite link`,variant:`outlined`,readonly:!0,value:z}),(0,P.jsxs)(`div`,{className:`actgrid`,children:[(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`content_copy`),onClick:()=>Z(z),children:`Copy`}),typeof navigator.share==`function`&&(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`upload`),onClick:()=>navigator.share({title:`Join my trips`,url:z}).catch(()=>{}),children:`Share`}),(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`stars`),onClick:()=>J({repo:W.repo,token:W.token,branch:`u/${C(R||`friend`)}`}),children:`Copy for their AI agent`})]}),(0,P.jsx)(`p`,{className:`line`,children:`Send both privately. They contain the token.`})]})]}),(0,P.jsxs)(h,{title:`Forecast for AI`,children:[(0,P.jsx)(`p`,{className:`line`,children:`Copies the Open-Meteo forecast for every upcoming stop, at its planned dates, as text you can paste into an AI chat. You can also add a weather connector (MCP) to your AI tool.`}),(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`content_copy`),onClick:He,children:`Copy forecast`}),D&&(0,P.jsx)(`p`,{className:`line`,children:D}),k&&(0,P.jsx)(`textarea`,{readOnly:!0,value:k,rows:8,onFocus:e=>e.currentTarget.select()})]}),(0,P.jsxs)(h,{title:`Offline map`,children:[(0,P.jsx)(`p`,{className:`line`,children:`Saves the whole world at low detail and the area around your stops in more detail, so the map still works without a connection. Other areas are saved as you browse them.`}),(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`download`),onClick:()=>{E(`Downloading...`),u(_e,!0).then(Ue)},children:`Download map`}),(0,P.jsx)(`p`,{className:`line`,children:pe})]}),(0,P.jsxs)(h,{title:`Backup`,children:[(0,P.jsx)(`p`,{className:`line`,children:`Browsers can delete stored data, and iOS does so for sites you have not used for a while. Export a file now and then, or turn on sync.`}),(0,P.jsxs)(`div`,{className:`actgrid`,children:[(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`download`),onClick:We,children:`Export`}),(0,P.jsx)(`m-button`,{variant:`outlined`,icon:y(`upload`),onClick:()=>T.current?.click(),children:`Import`})]}),(0,P.jsx)(`input`,{ref:T,type:`file`,accept:`application/json`,hidden:!0,onChange:e=>e.target.files?.[0]&&Ge(e.target.files[0])}),(0,P.jsx)(`div`,{className:`sub`,children:(0,P.jsx)(`m-button`,{variant:`text`,icon:y(`delete`),onClick:()=>confirm(`Replace everything with the example trip?`)&&f(),children:`Reset to example trip`})})]}),(0,P.jsx)(De,{}),(0,P.jsxs)(`footer`,{className:`foot`,children:[(0,P.jsxs)(`p`,{children:[`Built with AI (Claude), so expect rough edges. Free and open source: copy it and change it as you like.`,` `,(0,P.jsx)(`a`,{href:o.guide,target:`_blank`,rel:`noreferrer`,children:`Make your own copy`}),`.`]}),(0,P.jsxs)(`p`,{children:[`Credits: weather and place search by `,(0,P.jsx)(`a`,{href:`https://open-meteo.com/`,target:`_blank`,rel:`noreferrer`,children:`Open-Meteo.com`}),`; map data (c) `,(0,P.jsx)(`a`,{href:`https://www.openstreetmap.org/copyright`,target:`_blank`,rel:`noreferrer`,children:`OpenStreetMap`}),` contributors; rail lines from Natural Earth; road routes by OSRM.`]})]})]})}export{Q as Settings};