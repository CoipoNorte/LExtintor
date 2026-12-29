/**
 * Acceso a IndexedDB compartido por los guardados. Safari puede cerrar la
 * conexión en segundo plano sin avisar: si una operación falla, se abre otra
 * y se repite una vez antes de darla por perdida.
 */
export class Store {
  private connection: Promise<IDBDatabase> | null = null;
  private writes: Promise<unknown> = Promise.resolve();
  /** Tras borrar los datos nadie vuelve a guardar: la página está a punto de recargarse. */
  private sealed = false;
  constructor(private name: string, private store: string, private options?: IDBObjectStoreParameters) {}

  private open(): Promise<IDBDatabase> {
    if (this.connection) return this.connection;
    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB no está disponible en este navegador.")); return; }
      const request = indexedDB.open(this.name, 1);
      let expired = false;
      const timeout = setTimeout(() => {
        expired = true;
        reject(new Error("El guardado no responde. Cierra otras pestañas del juego y reintenta."));
      }, 8000);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(this.store)) request.result.createObjectStore(this.store, this.options);
      };
      request.onerror = () => { clearTimeout(timeout); reject(request.error ?? new Error("No se pudo abrir el guardado local.")); };
      request.onsuccess = () => {
        clearTimeout(timeout);
        const db = request.result;
        if (expired) { db.close(); return; }
        const forget = () => { if (this.connection === opening) this.connection = null; };
        db.onversionchange = () => { db.close(); forget(); };
        db.onclose = forget;
        resolve(db);
      };
    });
    this.connection = opening;
    opening.catch(() => { if (this.connection === opening) this.connection = null; });
    return opening;
  }

  private async once<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(this.store, mode, mode === "readwrite" ? { durability: "strict" } : undefined);
      const request = run(tx.objectStore(this.store));
      // Que la petición vaya bien no basta: solo vale cuando se confirma la transacción.
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error ?? new Error("El guardado se interrumpió."));
      tx.onerror = () => reject(tx.error ?? new Error("No se pudo usar el guardado local."));
    });
  }
  private async attempt<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    // Si ni siquiera se abre, repetir no ayuda.
    const used = this.open();
    await used;
    try { return await this.once(mode, run); }
    catch {
      if (this.connection === used) { this.connection = null; void used.then((db) => db.close()); }
      return this.once(mode, run);
    }
  }
  /** Espera a lo que se esté guardando y lee. */
  async read<T>(run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    await this.writes;
    return this.attempt("readonly", run);
  }
  /** Las escrituras y los borrados van en fila: uno viejo no pisa a uno nuevo. */
  write(run: (store: IDBObjectStore) => IDBRequest): Promise<void> {
    if (this.sealed) return Promise.resolve();
    return this.enqueue(run);
  }
  private enqueue(run: (store: IDBObjectStore) => IDBRequest): Promise<void> {
    const operation = async () => { await this.attempt("readwrite", run); };
    const next = this.writes.then(operation, operation);
    this.writes = next.catch(() => undefined);
    return next;
  }
  /** Lo borra todo y deja de guardar. Si no se puede, se sigue guardando como antes. */
  async wipe(): Promise<void> {
    this.sealed = true;
    try { await this.enqueue((store) => store.clear()); }
    catch (error) { this.sealed = false; throw error; }
  }
  unseal() { this.sealed = false; }
}
