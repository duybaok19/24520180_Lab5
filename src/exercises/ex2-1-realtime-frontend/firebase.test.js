import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  fakeApp,
  fakeAuth,
  initializeApp,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} = vi.hoisted(() => {
  const app = { name: 'fake-app' };
  const auth = { name: 'fake-auth', currentUser: null };
  return {
    fakeApp: app,
    fakeAuth: auth,
    initializeApp: vi.fn(() => app),
    getAuth: vi.fn(() => auth),
    GoogleAuthProvider: class GoogleAuthProvider {},
    signInWithPopup: vi.fn(),
    signOut: vi.fn(),
  };
});

vi.mock('firebase/app', () => ({ initializeApp }));

vi.mock('firebase/auth', () => ({
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
}));

const loadModule = async () => {
  vi.resetModules();
  vi.stubEnv('VITE_FIREBASE_API_KEY', 'k');
  vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'd.example.com');
  vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'p');
  vi.stubEnv('VITE_FIREBASE_APP_ID', 'a');
  const mod = await import('./firebase.js');
  return mod;
};

describe('firebase', () => {
  beforeEach(() => {
    fakeAuth.currentUser = null;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('initializes the app and auth exactly once from the environment', async () => {
    const mod = await loadModule();

    expect(initializeApp).toHaveBeenCalledTimes(1);
    expect(initializeApp.mock.calls[0][0]).toStrictEqual({
      apiKey: 'k',
      authDomain: 'd.example.com',
      projectId: 'p',
      appId: 'a',
    });
    expect(getAuth).toHaveBeenCalledTimes(1);
    expect(getAuth.mock.calls[0][0]).toBe(fakeApp);
    expect(mod.auth).toBe(fakeAuth);
  });

  it('signs in with a Google popup and resolves with the user', async () => {
    const user = { uid: 'u1' };
    signInWithPopup.mockResolvedValue({ user });
    const mod = await loadModule();
    expect(signInWithPopup).toHaveBeenCalledTimes(0);

    await expect(mod.signInWithGoogle()).resolves.toBe(user);

    expect(signInWithPopup).toHaveBeenCalledTimes(1);
    const [authArg, providerArg] = signInWithPopup.mock.calls[0];
    expect(authArg).toBe(fakeAuth);
    expect(providerArg).toBeInstanceOf(GoogleAuthProvider);
  });

  it('rejects with the same error when the popup sign-in fails', async () => {
    const error = Object.assign(new Error('Popup closed'), {
      code: 'auth/popup-closed-by-user',
    });
    signInWithPopup.mockRejectedValue(error);
    const mod = await loadModule();

    await expect(mod.signInWithGoogle()).rejects.toBe(error);

    expect(signInWithPopup).toHaveBeenCalledTimes(1);
  });

  it('signs out of the current auth instance once', async () => {
    signOut.mockResolvedValue(undefined);
    const mod = await loadModule();
    expect(signOut).toHaveBeenCalledTimes(0);

    await mod.signOutUser();

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut.mock.calls[0][0]).toBe(fakeAuth);
  });

  it('resolves null without requesting a token when no user is signed in', async () => {
    const getIdToken = vi.fn().mockResolvedValue('stale-token');
    fakeAuth.currentUser = { uid: 'u1', getIdToken };
    const mod = await loadModule();
    fakeAuth.currentUser = null;

    await expect(mod.getCurrentIdToken()).resolves.toBe(null);

    expect(getIdToken).toHaveBeenCalledTimes(0);
  });

  it('resolves the ID token of the signed-in user', async () => {
    const getIdToken = vi.fn().mockResolvedValue('token-123');
    const mod = await loadModule();
    fakeAuth.currentUser = { uid: 'u1', getIdToken };

    await expect(mod.getCurrentIdToken()).resolves.toBe('token-123');

    expect(getIdToken).toHaveBeenCalledTimes(1);
  });

  it('uses the modular SDK and reads every config value from the environment', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/exercises/ex2-1-realtime-frontend/firebase.js'),
      'utf8',
    );

    expect(source.trim().length).toBeGreaterThan(0);
    expect(source).toContain("from 'firebase/app'");
    expect(source).toContain("from 'firebase/auth'");
    expect(source).not.toContain('firebase/compat');
    expect(source).not.toContain('firebase.auth(');
    expect(source).not.toMatch(/AIza/);
    expect(source).toContain('import.meta.env.VITE_FIREBASE_API_KEY');
    expect(source).toContain('import.meta.env.VITE_FIREBASE_AUTH_DOMAIN');
    expect(source).toContain('import.meta.env.VITE_FIREBASE_PROJECT_ID');
    expect(source).toContain('import.meta.env.VITE_FIREBASE_APP_ID');
  });
});