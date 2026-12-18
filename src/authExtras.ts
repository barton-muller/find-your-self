import { authApi as auth } from './auth';

// GitHub only: several files in one commit, the commits of a file, a file at a commit.
const gh = () => auth.client('github')!;
export const writeMany = (repo: string, files: Record<string, string | null>, opts: { branch?: string; message?: string }) => gh().writeMany(repo, files, opts);
export const history = (repo: string, path: string, branch?: string) => gh().history(repo, path, { branch, limit: 20 });
export async function readAt(repo: string, path: string, sha: string): Promise<string | null> {
  const f = await gh().read(repo, path, sha);
  return f && 'text' in f ? f.text : null;
}
