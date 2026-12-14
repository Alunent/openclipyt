import { createReadStream } from "node:fs";
import { access, mkdir, unlink, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { GetObjectResult, ObjectStorage, PutObjectInput } from "./types.js";

export class LocalObjectStorage implements ObjectStorage {
  constructor(private readonly rootDir: string) {}

  private resolve(key: string): string {
    const safe = key.replace(/\.\./g, "").replace(/^\/+/, "");
    return path.join(this.rootDir, safe);
  }

  async put(input: PutObjectInput): Promise<void> {
    const filePath = this.resolve(input.key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, input.body);
    // contentType is stored in clip metadata, not as sidecar here
  }

  async get(key: string): Promise<GetObjectResult | null> {
    const filePath = this.resolve(key);
    try {
      await access(filePath);
    } catch {
      return null;
    }
    const info = await stat(filePath);
    const nodeStream = createReadStream(filePath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
    return {
      body: webStream,
      contentType: "application/octet-stream",
      contentLength: info.size,
    };
  }

  async delete(key: string): Promise<void> {
    const filePath = this.resolve(key);
    try {
      await unlink(filePath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== "ENOENT") throw err;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }
}
