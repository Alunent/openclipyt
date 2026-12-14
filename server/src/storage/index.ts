import type { Config } from "../config.js";
import { LocalObjectStorage } from "./local.js";
import { S3ObjectStorage } from "./s3.js";
import type { ObjectStorage } from "./types.js";

export type { ObjectStorage, PutObjectInput, GetObjectResult } from "./types.js";
export { LocalObjectStorage } from "./local.js";
export { S3ObjectStorage } from "./s3.js";

export function createStorage(config: Config): ObjectStorage {
  if (config.storageBackend === "s3") {
    return new S3ObjectStorage(config.s3);
  }
  return new LocalObjectStorage(config.localStoragePath);
}
