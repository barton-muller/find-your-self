import { useEffect, useRef } from 'react';
import { createSignIn } from 'git-as-backend/signin-ui';
import { providers, signInWith } from '../auth';
import { BRAND } from '../brand';

// The shared sign-in block from git-as-backend: a button per host, and "Sign in with access token" that opens the token form.
export function SignIn({ error, onToken }: { error?: string; onToken: (v: { url: string; token: string; branch: string }) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const ui = useRef<ReturnType<typeof createSignIn> | null>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  useEffect(() => {
    const s = createSignIn({
      providers,
      onProvider: (id) => { signInWith(id).catch((e: Error) => s.setError(e.message)); },
      onToken: (v) => cb.current(v),
      tokenHelpUrl: BRAND.tokenGuide,
    });
    ui.current = s;
    host.current!.append(s.el);
    return () => { s.destroy(); s.el.remove(); };
  }, []);
  useEffect(() => { if (error) ui.current?.setError(error); }, [error]);
  return <div ref={host} />;
}
