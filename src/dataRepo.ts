import { BRAND } from './brand';
import { writeMany } from './authExtras';

// The starter files for a new data repo are the ones in data-template/, bundled at build time: the rules and scripts an AI agent needs.
const raw = import.meta.glob(['../data-template/*.md', '../data-template/scripts/*.py'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const FOLDER_NOTE = `> This folder holds the trips of ${BRAND.name} inside a repo that may hold other apps' data too. Work inside it (\`cd ${BRAND.folder}\`). Paths below are relative to this folder.\n\n`;

export function templateFiles(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const name = k.replace('../data-template/', '');
    if (name === 'CLAUDE.md') continue;
    out[`${BRAND.folder}/${name}`] = name === 'AGENTS.md'
      ? FOLDER_NOTE + v.replace('`CLAUDE.md` is a symlink to this file.', '`CLAUDE.md` imports this file.')
      : v;
  }
  out[`${BRAND.folder}/CLAUDE.md`] = '@AGENTS.md\n';
  out['CLAUDE.md'] = `@${BRAND.folder}/AGENTS.md\n`;
  return out;
}

const rootReadme = (name: string) => `# ${name}

Data kept by web apps that use GitHub as their storage. Each app keeps its files in its own folder.

- \`${BRAND.folder}/\`: trips for ${BRAND.name} (${BRAND.repo}). AI agents: read \`${BRAND.folder}/AGENTS.md\` first.
`;

// Adds the starter files in one commit (the app's folder only when the repo is shared with other apps).
export const pushStarterFiles = (repo: string, branch: string, existing = false) =>
  writeMany(repo, { ...(existing ? {} : { 'README.md': rootReadme(repo.split('/')[1]) }), ...(existing ? Object.fromEntries(Object.entries(templateFiles()).filter(([k]) => k.startsWith(`${BRAND.folder}/`))) : templateFiles()) }, { branch, message: `Add starter files for ${BRAND.name}` }).then(() => undefined);
