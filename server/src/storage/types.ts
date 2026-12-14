export interface PutObjectInput {
  key: string;
  body: Uint8Array | Buffer;
  contentType: string;
}

export interface GetObjectResult {
  body: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array> | Buffer;
  contentType: string;
  contentLength?: number;
}

/**
 * Object storage behind the share server.
 * Local disk and S3/R2/MinIO implement this contract.
 */
export interface ObjectStorage {
  put(input: PutObjectInput): Promise<void>;
  get(key: string): Promise<GetObjectResult | null>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
