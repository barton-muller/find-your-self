import { useEffect, useRef } from 'react';
import { createConnect, type ConnectUi, type RepoChoice } from 'git-as-backend/connect-ui';
import { authApi, rememberReturn } from '../auth';
import { BRAND } from '../brand';

interface Props {
  onChoose: (repo: RepoChoice, info: { created: boolean; existing: boolean; via: 'select' | 'new' }) => void;
  onToken: (v: { url: string; token: string; branch: string }) => Promise<void>;
  onSignOut: () => void;
  /** Change it when the sign-in may have changed, so the panel reads it again. */
  refreshKey?: unknown;
}

// The shared connect step from git-as-backend: checking sign-in, the buttons, the repo choice and the spinners. Same file in every app.
export function ConnectPanel({ onChoose, onToken, onSignOut, refreshKey }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const ui = useRef<ConnectUi | null>(null);
  const cb = useRef({ onChoose, onToken, onSignOut });
  cb.current = { onChoose, onToken, onSignOut };
  useEffect(() => {
    const c = createConnect({
      auth: authApi,
      onChoose: (r, i) => cb.current.onChoose(r, i),
      onSignOut: () => cb.current.onSignOut(),
      onInstall: rememberReturn,
      onToken: (v) => { c.signIn.setError(''); cb.current.onToken(v).catch((e: Error) => c.signIn.setError(e.message)); },
      tokenHelpUrl: BRAND.tokenGuide,
    });
    ui.current = c;
    host.current!.append(c.el);
    void c.refresh();
    return () => c.destroy();
  }, []);
  useEffect(() => { void ui.current?.refresh(); }, [refreshKey]);
  return <div ref={host} />;
}
