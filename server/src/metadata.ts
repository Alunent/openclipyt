import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export interface ClipMeta {
  id: string;
  title: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  createdAt: string;
  expiresAt: string;
  /** Opaque token returned once at upload; required to delete. */
  deleteToken: string;
}

export interface MetadataStore {
  save(meta: ClipMeta): Promise<void>;
  get(id: string): Promise<ClipMeta | null>;
  delete(id: string): Promise<void>;
  listExpired(now?: Date): Promise<ClipMeta[]>;
}

export class FileMetadataStore implements MetadataStore {
  constructor(private readonly rootDir: string) {}

  private fileFor(id: string): string {
    const safe = id.replace(/[^a-zA-Z0-9_-]/g, "");
    if (!safe || safe !== id) {
      throw new Error("Invalid clip id");
    }
    return path.join(this.rootDir, `${safe}.json`);
  }

  async save(meta: ClipMeta): Promise<void> {
    await mkdir(this.rootDir, { recursive: true });
    await writeFile(this.fileFor(meta.id), JSON.stringify(meta, null, 2), "utf8");
  }

  async get(id: string): Promise<ClipMeta | null> {
    try {
      const raw = await readFile(this.fileFor(id), "utf8");
      return JSON.parse(raw) as ClipMeta;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT") return null;
      throw err;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await unlink(this.fileFor(id));
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== "ENOENT") throw err;
    }
  }

  async listExpired(now: Date = new Date()): Promise<ClipMeta[]> {
    try {
      await mkdir(this.rootDir, { recursive: true });
      const files = await readdir(this.rootDir);
      const expired: ClipMeta[] = [];
      for (const file of files) {
        if (!file.endsWith(".json")) continue;
        const raw = await readFile(path.join(this.rootDir, file), "utf8");
        const meta = JSON.parse(raw) as ClipMeta;
        if (new Date(meta.expiresAt).getTime() <= now.getTime()) {
          expired.push(meta);
        }
      }
      return expired;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT") return [];
      throw err;
    }
  }
}
