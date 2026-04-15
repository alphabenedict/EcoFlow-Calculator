import { AppDatabase } from '../ecoflowTypes';

const DATABASE_NAME = 'nafas-ecoflow-app';
const DATABASE_VERSION = 1;
const STORE_NAME = 'workspace';
const RECORD_KEY = 'app-database';

const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export const loadWorkspaceDatabase = async (
  fallback: AppDatabase,
  legacyLocalStorageKey?: string,
): Promise<AppDatabase> => {
  const db = await openDatabase();

  try {
    const stored = await new Promise<AppDatabase | undefined>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(RECORD_KEY);
      request.onsuccess = () => resolve(request.result as AppDatabase | undefined);
      request.onerror = () => reject(request.error);
    });

    if (stored) {
      return stored;
    }

    if (legacyLocalStorageKey) {
      const legacy = window.localStorage.getItem(legacyLocalStorageKey);
      if (legacy) {
        const parsed = JSON.parse(legacy) as AppDatabase;
        await saveWorkspaceDatabase(parsed);
        return parsed;
      }
    }

    await saveWorkspaceDatabase(fallback);
    return fallback;
  } finally {
    db.close();
  }
};

export const saveWorkspaceDatabase = async (database: AppDatabase): Promise<void> => {
  const db = await openDatabase();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(database, RECORD_KEY);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
};

export const resetWorkspaceDatabase = async (database: AppDatabase): Promise<void> => {
  const db = await openDatabase();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const clearRequest = store.clear();
      clearRequest.onsuccess = () => {
        const putRequest = store.put(database, RECORD_KEY);
        putRequest.onsuccess = () => resolve();
        putRequest.onerror = () => reject(putRequest.error);
      };
      clearRequest.onerror = () => reject(clearRequest.error);
    });
  } finally {
    db.close();
  }
};
