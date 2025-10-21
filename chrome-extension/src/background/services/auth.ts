import 'webextension-polyfill';

const STORAGE_KEYS = {
  serverUrl: 'auth_server_url',
  token: 'auth_token',
  provider: 'auth_provider', // 'oauth2' | 'password'
} as const;

export type AuthStatus = {
  isAuthenticated: boolean;
  serverUrl?: string;
  provider?: string;
};

export async function getAuthStatus(): Promise<AuthStatus> {
  const { [STORAGE_KEYS.token]: token, [STORAGE_KEYS.serverUrl]: serverUrl, [STORAGE_KEYS.provider]: provider } =
    await chrome.storage.local.get([STORAGE_KEYS.token, STORAGE_KEYS.serverUrl, STORAGE_KEYS.provider]);
  return {
    isAuthenticated: Boolean(token),
    serverUrl,
    provider,
  };
}

export async function setServerUrl(url: string): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.serverUrl]: url });
}

export async function logout(): Promise<void> {
  await chrome.storage.local.remove([STORAGE_KEYS.token, STORAGE_KEYS.provider]);
}

/**
 * Placeholder password login. In production, POST to `${serverUrl}/auth/login` and store JWT.
 */
export async function loginWithPassword(serverUrl: string, username: string, password: string): Promise<void> {
  if (!serverUrl) throw new Error('Missing server URL');
  // TODO: Replace with real request to your server
  // const res = await fetch(`${serverUrl.replace(/\/$/, '')}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  // if (!res.ok) throw new Error('Login failed');
  // const { token } = await res.json();
  const token = `dev-token-${Date.now()}`; // stub
  await chrome.storage.local.set({ [STORAGE_KEYS.token]: token, [STORAGE_KEYS.provider]: 'password', [STORAGE_KEYS.serverUrl]: serverUrl });
}

/**
 * Placeholder OAuth2. In production, initiate OAuth2 flow (server-hosted) and receive token via redirect or device code.
 */
export async function loginWithOAuth2(serverUrl: string): Promise<void> {
  if (!serverUrl) throw new Error('Missing server URL');
  // TODO: Implement real OAuth2 flow.
  const token = `dev-oauth2-token-${Date.now()}`; // stub
  await chrome.storage.local.set({ [STORAGE_KEYS.token]: token, [STORAGE_KEYS.provider]: 'oauth2', [STORAGE_KEYS.serverUrl]: serverUrl });
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const { [STORAGE_KEYS.token]: token } = await chrome.storage.local.get([STORAGE_KEYS.token]);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const AuthStorageKeys = STORAGE_KEYS;
