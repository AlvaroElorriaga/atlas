import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

export type Coll = 'trips' | 'sights' | 'marks' | 'challenges' | 'settings' | 'photos' | 'photosFull';
type Doc = { id: string } & Record<string, unknown>;

export interface Backend {
  subscribe(coll: Coll, cb: (docs: Doc[]) => void, onError?: (e: Error) => void): () => void;
  put(coll: Coll, d: Doc): Promise<void>;
  remove(coll: Coll, id: string): Promise<void>;
  get(coll: Coll, id: string): Promise<Doc | null>;
}

/** Quita los campos undefined, que Firestore no acepta. */
function clean<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

export function firestoreBackend(uid: string): Backend {
  const col = (c: Coll) => collection(db!, 'users', uid, c);
  return {
    subscribe(c, cb, onError) {
      return onSnapshot(col(c), (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Doc), id: d.id }))), (e) => onError?.(e));
    },
    async put(c, d) {
      await setDoc(doc(col(c), d.id), clean(d));
    },
    async remove(c, id) {
      await deleteDoc(doc(col(c), id));
    },
    async get(c, id) {
      const s = await getDoc(doc(col(c), id));
      return s.exists() ? ({ ...(s.data() as Doc), id: s.id }) : null;
    },
  };
}

/** Modo prueba: todo en este dispositivo (fotos en IndexedDB, resto en localStorage). */
export function localBackend(): Backend {
  const subs = new Map<Coll, Set<(docs: Doc[]) => void>>();
  const key = (c: Coll) => 'atlas:' + c;
  const big = (c: Coll) => c === 'photos' || c === 'photosFull';
  const read = (c: Coll): Doc[] => JSON.parse(localStorage.getItem(key(c)) || '[]');
  const emit = (c: Coll) => subs.get(c)?.forEach((cb) => cb(read(c)));

  const idb = new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open('atlas-demo', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('photos');
      r.result.createObjectStore('photosFull');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const tx = async <T,>(c: Coll, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
    const d = await idb;
    return new Promise<T>((res, rej) => {
      const r = fn(d.transaction(c, mode).objectStore(c));
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  };

  return {
    subscribe(c, cb) {
      if (!subs.has(c)) subs.set(c, new Set());
      subs.get(c)!.add(cb);
      if (big(c)) tx<Doc[]>(c, 'readonly', (s) => s.getAll() as IDBRequest<Doc[]>).then(cb);
      else setTimeout(() => cb(read(c)));
      return () => subs.get(c)!.delete(cb);
    },
    async put(c, d) {
      if (big(c)) { await tx(c, 'readwrite', (s) => s.put(clean(d), d.id)); return; }
      const all = read(c).filter((x) => x.id !== d.id);
      all.push(clean(d));
      localStorage.setItem(key(c), JSON.stringify(all));
      emit(c);
    },
    async remove(c, id) {
      if (big(c)) { await tx(c, 'readwrite', (s) => s.delete(id)); return; }
      localStorage.setItem(key(c), JSON.stringify(read(c).filter((x) => x.id !== id)));
      emit(c);
    },
    async get(c, id) {
      if (big(c)) return ((await tx(c, 'readonly', (s) => s.get(id))) as Doc) ?? null;
      return read(c).find((x) => x.id === id) ?? null;
    },
  };
}
