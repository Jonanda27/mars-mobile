import * as SQLite from 'expo-sqlite';
import { api } from './api';
import { OfflineSyncItem } from '../types';
import { appendFileToFormData } from '../utils/formDataHelper';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let activeFlushPromise: Promise<{ synced: number; failed: number }> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('mars_petugas_offline.db');
  }
  const db = await dbPromise;
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_uuid TEXT UNIQUE NOT NULL,
      endpoint TEXT NOT NULL,
      method TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      photo_uri TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      created_at TEXT NOT NULL
    );
  `);
  return db;
}

export async function enqueueOfflineAction(
  clientUuid: string,
  endpoint: string,
  method: 'POST' | 'PUT',
  payload: Record<string, unknown>,
  photoUri?: string | null
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR IGNORE INTO sync_queue (client_uuid, endpoint, method, payload_json, photo_uri, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'PENDING', ?)`,
    [clientUuid, endpoint, method, JSON.stringify(payload), photoUri ?? null, new Date().toISOString()]
  );
}

export async function getPendingQueueCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM sync_queue WHERE status = 'PENDING'`
  );
  return row?.cnt ?? 0;
}

export async function flushOfflineQueue(): Promise<{ synced: number; failed: number }> {
  if (activeFlushPromise) {
    return activeFlushPromise;
  }

  activeFlushPromise = (async () => {
    const db = await getDb();
    const pending = await db.getAllAsync<OfflineSyncItem>(
      `SELECT * FROM sync_queue WHERE status = 'PENDING' ORDER BY id ASC`
    );
    let synced = 0;
    let failed = 0;

    for (const item of pending) {
      try {
        const payload = JSON.parse(item.payload_json) as Record<string, unknown>;
        if (item.photo_uri) {
          const fd = new FormData();
          Object.entries(payload).forEach(([k, v]) => {
            if (v !== undefined && v !== null) fd.append(k, String(v));
          });
          fd.append('client_uuid', item.client_uuid);
          appendFileToFormData(fd, 'log_evidence', {
            uri: item.photo_uri,
            name: `offline_${item.id}.jpg`,
            type: 'image/jpeg',
          });
          await api.request({
            url: item.endpoint,
            method: item.method,
            data: fd,
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        } else {
          await api.request({
            url: item.endpoint,
            method: item.method,
            data: { ...payload, client_uuid: item.client_uuid },
          });
        }
        await db.runAsync(`UPDATE sync_queue SET status = 'SYNCED' WHERE id = ?`, [item.id]);
        synced += 1;
      } catch {
        failed += 1;
      }
    }
    return { synced, failed };
  })();

  try {
    return await activeFlushPromise;
  } finally {
    activeFlushPromise = null;
  }
}
