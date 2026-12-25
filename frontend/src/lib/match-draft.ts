const DATABASE_NAME = "matchwise-drafts";
const DATABASE_VERSION = 1;
const STORE_NAME = "drafts";
const DRAFT_KEY = "current";

export type MatchDraft<T> = {
  resume: File | null;
  jobDescription: string;
  result: T | null;
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open browser storage."));
  });
}

export async function loadMatchDraft<T>(): Promise<MatchDraft<T> | null> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(DRAFT_KEY);
    let draft: MatchDraft<T> | null = null;
    let settled = false;

    const fail = () => {
      if (settled) return;
      settled = true;
      database.close();
      reject(
        transaction.error ??
          request.error ??
          new Error("Could not read the saved draft."),
      );
    };

    request.onsuccess = () => {
      draft = (request.result as MatchDraft<T> | undefined) ?? null;
    };
    request.onerror = fail;
    transaction.oncomplete = () => {
      if (settled) return;
      settled = true;
      database.close();
      resolve(draft);
    };
    transaction.onerror = fail;
    transaction.onabort = fail;
  });
}

export async function saveMatchDraft<T>(draft: MatchDraft<T>): Promise<void> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(draft, DRAFT_KEY);
    let settled = false;

    const fail = () => {
      if (settled) return;
      settled = true;
      database.close();
      reject(transaction.error ?? new Error("Could not save the draft."));
    };

    transaction.oncomplete = () => {
      if (settled) return;
      settled = true;
      database.close();
      resolve();
    };
    transaction.onerror = fail;
    transaction.onabort = fail;
  });
}

export async function clearMatchDraft(): Promise<void> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(DRAFT_KEY);
    let settled = false;

    const fail = () => {
      if (settled) return;
      settled = true;
      database.close();
      reject(transaction.error ?? new Error("Could not clear the saved draft."));
    };

    transaction.oncomplete = () => {
      if (settled) return;
      settled = true;
      database.close();
      resolve();
    };
    transaction.onerror = fail;
    transaction.onabort = fail;
  });
}
