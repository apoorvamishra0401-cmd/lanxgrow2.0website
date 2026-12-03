import { getAccessTokenForCareer, getAuthConfig } from './auth';

export function placementPreviewEnabled() {
  return import.meta.env['VITE_PLACEMENT_PREVIEW'] === 'true';
}

type Procedure = 'placement_preferences_v1' | 'placement_save_preferences_v1' | 'placement_access_v1';

export async function placementPreviewRpc(accountId: string, procedure: Procedure, values: Record<string, string> = {}): Promise<unknown> {
  const config = getAuthConfig();
  const ref = import.meta.env['VITE_PLACEMENT_PREVIEW_REF'];
  if (!placementPreviewEnabled() || !config || !/^[a-z0-9]{20}$/.test(ref ?? '') ||
      ref === 'pgmlxzwicabgbctxyqvb' || new URL(config.url).origin !== `https://${ref}.supabase.co` ||
      ['lanxgrow.com', 'www.lanxgrow.com', 'app.lanxgrow.com'].includes(window.location.hostname)) {
    throw new Error('Isolated placement preview is unavailable.');
  }
  const token = await getAccessTokenForCareer();
  if (!token) throw new Error('Sign in before accessing placement preferences.');
  // Pin requests to the account displayed on screen across login changes.
  // Supabase still verifies the token signature and resolves auth.uid().
  const payload = token.split('.')[1];
  if (!payload) throw new Error('Invalid preview session.');
  const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  if (claims.sub !== accountId) throw new Error('The preview account changed. Refresh and try again.');
  const result = await fetch(new URL('/rest/v1/rpc/' + procedure, config.url), {
    method: 'POST',
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token, apikey: config.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(values),
  });
  if (!result.ok) throw new Error('Placement data is unavailable.');
  return result.json();
}
