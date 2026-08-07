import { DEFAULT_PINS, DEFAULT_SYSTEM_PASSWORD, USERS } from "./roles";

const STORE_KEY = "lm.credentials.v1";

type CredentialStore = {
  salt: string;
  systemPasswordHash: string;
  pinHashes: Record<string, string>;
};

function randomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Credentials are only ever persisted as salted digests. Neither the system
 * password nor any PIN is written to storage in readable form.
 */
async function digest(salt: string, secret: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}::${secret}`);
  if (crypto.subtle) {
    const buffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buffer), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  }
  // Non-secure-context fallback (e.g. plain-HTTP LAN access during setup).
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (const byte of data) {
    h1 = Math.imul(h1 ^ byte, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + byte, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}

function read(): CredentialStore | null {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CredentialStore;
    if (!parsed.salt || !parsed.systemPasswordHash || !parsed.pinHashes)
      return null;
    return parsed;
  } catch {
    return null;
  }
}

function write(store: CredentialStore): void {
  window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

let cache: CredentialStore | null = null;

async function ensureStore(): Promise<CredentialStore> {
  if (cache) return cache;
  const existing = read();
  if (existing) {
    cache = existing;
    return existing;
  }
  const salt = randomSalt();
  const pinHashes: Record<string, string> = {};
  for (const user of USERS) {
    pinHashes[user.id] = await digest(salt, DEFAULT_PINS[user.id] ?? "0000");
  }
  const fresh: CredentialStore = {
    salt,
    systemPasswordHash: await digest(salt, DEFAULT_SYSTEM_PASSWORD),
    pinHashes,
  };
  write(fresh);
  cache = fresh;
  return fresh;
}

export async function verifySystemPassword(password: string): Promise<boolean> {
  const store = await ensureStore();
  return (await digest(store.salt, password)) === store.systemPasswordHash;
}

export async function verifyPin(userId: string, pin: string): Promise<boolean> {
  const store = await ensureStore();
  const expected = store.pinHashes[userId];
  if (!expected) return false;
  return (await digest(store.salt, pin)) === expected;
}

export async function updateSystemPassword(
  current: string,
  next: string,
): Promise<boolean> {
  const store = await ensureStore();
  if ((await digest(store.salt, current)) !== store.systemPasswordHash)
    return false;
  const updated: CredentialStore = {
    ...store,
    systemPasswordHash: await digest(store.salt, next),
  };
  write(updated);
  cache = updated;
  return true;
}

export async function updatePin(
  userId: string,
  nextPin: string,
): Promise<void> {
  const store = await ensureStore();
  const updated: CredentialStore = {
    ...store,
    pinHashes: {
      ...store.pinHashes,
      [userId]: await digest(store.salt, nextPin),
    },
  };
  write(updated);
  cache = updated;
}

/**
 * A short, non-reversible reference to the PIN that signed an action.
 *
 * Audit lines have to show that an edit was made under someone's PIN, but a
 * PIN itself is never held in readable form anywhere in this system, so the
 * log carries this stamp instead. It is taken from the stored digest, so it
 * identifies the PIN in force at the time and changes the moment that PIN is
 * reset, while revealing nothing that could be typed at the prompt.
 */
export async function pinReference(userId: string): Promise<string> {
  const store = await ensureStore();
  const hash = store.pinHashes[userId];
  if (!hash) return "----";
  return hash.slice(0, 4).toUpperCase();
}
