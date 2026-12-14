import type { Config } from "./config.js";
import { createClipId, createDeleteToken, extensionForMime } from "./ids.js";
import type { ClipMeta, MetadataStore } from "./metadata.js";
import type { ObjectStorage } from "./storage/index.js";

export class ClipExpiredError extends Error {
  constructor(id: string) {
    super(`Clip expired: ${id}`);
    this.name = "ClipExpiredError";
  }
}

export class ClipNotFoundError extends Error {
  constructor(id: string) {
    super(`Clip not found: ${id}`);
    this.name = "ClipNotFoundError";
  }
}

export interface CreateClipInput {
  title: string;
  contentType: string;
  body: Buffer;
}

export class ClipService {
  constructor(
    private readonly config: Config,
    private readonly storage: ObjectStorage,
    private readonly meta: MetadataStore,
  ) {}

  async create(input: CreateClipInput): Promise<ClipMeta> {
    if (input.body.byteLength > this.config.maxUploadBytes) {
      throw new Error(
        `File too large: ${input.body.byteLength} > ${this.config.maxUploadBytes}`,
      );
    }
    if (!this.config.allowedMimeTypes.includes(input.contentType)) {
      throw new Error(`Unsupported content type: ${input.contentType}`);
    }

    const id = createClipId();
    const ext = extensionForMime(input.contentType);
    const storageKey = `clips/${id}.${ext}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.config.clipTtlSeconds * 1000);

    await this.storage.put({
      key: storageKey,
      body: input.body,
      contentType: input.contentType,
    });

    const meta: ClipMeta = {
      id,
      title: input.title.slice(0, 200) || "Untitled clip",
      contentType: input.contentType,
      sizeBytes: input.body.byteLength,
      storageKey,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      deleteToken: createDeleteToken(),
    };

    await this.meta.save(meta);
    return meta;
  }

  async get(id: string): Promise<ClipMeta> {
    const meta = await this.meta.get(id);
    if (!meta) throw new ClipNotFoundError(id);
    if (new Date(meta.expiresAt).getTime() <= Date.now()) {
      await this.purge(meta);
      throw new ClipExpiredError(id);
    }
    return meta;
  }

  async getMedia(id: string) {
    const meta = await this.get(id);
    const object = await this.storage.get(meta.storageKey);
    if (!object) {
      throw new ClipNotFoundError(id);
    }
    return { meta, object };
  }

  async delete(id: string, deleteToken: string): Promise<void> {
    const meta = await this.meta.get(id);
    if (!meta) throw new ClipNotFoundError(id);
    if (meta.deleteToken !== deleteToken) {
      throw new Error("Invalid delete token");
    }
    await this.purge(meta);
  }

  async purgeExpired(): Promise<number> {
    const expired = await this.meta.listExpired();
    for (const meta of expired) {
      await this.purge(meta);
    }
    return expired.length;
  }

  private async purge(meta: ClipMeta): Promise<void> {
    await this.storage.delete(meta.storageKey);
    await this.meta.delete(meta.id);
  }

  shareUrl(id: string): string {
    return `${this.config.publicBaseUrl}/c/${id}`;
  }

  mediaUrl(id: string): string {
    return `${this.config.publicBaseUrl}/api/clips/${id}/media`;
  }
}
