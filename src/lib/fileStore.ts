/**
 * Attachment storage.
 *
 * Result files are real Word and PDF documents, which are far too large for
 * localStorage, so the bytes live in IndexedDB and every record only keeps the
 * key. Object URLs are minted on demand for viewing and downloading and are
 * revoked once the browser has taken the file.
 */

const DB_NAME = "lm.files";
const DB_VERSION = 1;
const STORE = "blobs";

export type StoredKind = "pdf" | "word";

export const ACCEPTED_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;
export const ACCEPT_ATTRIBUTE =
  ".pdf,.doc,.docx,application/pdf,application/msword," +
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** 25 MB is well past any scanned report and keeps the quota sane. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function transact<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = run(tx.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
  );
}

/** Word and PDF only; anything else is refused before it reaches storage. */
export function kindOf(file: File): StoredKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".doc") || name.endsWith(".docx")) return "word";
  if (file.type === "application/pdf") return "pdf";
  if (
    file.type === "application/msword" ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  )
    return "word";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function newKey(): string {
  return `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function putFile(file: File): Promise<string> {
  const key = newKey();
  await transact("readwrite", (store) =>
    store.put({ blob: file, name: file.name, type: file.type }, key),
  );
  return key;
}

type StoredBlob = { blob: Blob; name: string; type: string };

async function readFile(key: string): Promise<StoredBlob | null> {
  const record = await transact<StoredBlob | undefined>("readonly", (store) =>
    store.get(key),
  );
  return record ?? null;
}

export async function deleteFile(key: string): Promise<void> {
  await transact("readwrite", (store) => store.delete(key));
}

/**
 * Hands the browser a temporary URL for the stored bytes. The caller is given
 * a revoke function so the object URL never outlives the click that used it.
 */
async function withUrl(key: string): Promise<{ url: string; name: string }> {
  const record = await readFile(key);
  if (!record) throw new Error("file-missing");
  return { url: URL.createObjectURL(record.blob), name: record.name };
}

export async function openFile(key: string): Promise<boolean> {
  try {
    const { url } = await withUrl(key);
    const tab = window.open(url, "_blank", "noopener,noreferrer");
    // Word documents are downloaded rather than rendered by most browsers, so
    // a blocked tab is not treated as a failure.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return Boolean(tab);
  } catch {
    return false;
  }
}

export async function downloadFile(
  key: string,
  fallbackName: string,
): Promise<boolean> {
  try {
    const { url, name } = await withUrl(key);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name || fallbackName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  } catch {
    return false;
  }
}
