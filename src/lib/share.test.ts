import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SHARE_BASE_URL,
  ShareApiError,
  fetchShareConfig,
  isShareReady,
  normalizeShareBaseUrl,
  uploadClip,
  uploadClipWithSettings,
} from "./share";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("normalizeShareBaseUrl", () => {
  it("trims and strips trailing slashes", () => {
    expect(normalizeShareBaseUrl("  http://127.0.0.1:3847/  ")).toBe(
      "http://127.0.0.1:3847",
    );
  });

  it("defaults constant matches local server port", () => {
    expect(DEFAULT_SHARE_BASE_URL).toBe("http://127.0.0.1:3847");
  });
});

describe("isShareReady", () => {
  it("requires opt-in and a non-empty URL", () => {
    expect(
      isShareReady({ shareOptIn: false, shareServerUrl: DEFAULT_SHARE_BASE_URL }),
    ).toBe(false);
    expect(isShareReady({ shareOptIn: true, shareServerUrl: "" })).toBe(false);
    expect(
      isShareReady({ shareOptIn: true, shareServerUrl: DEFAULT_SHARE_BASE_URL }),
    ).toBe(true);
  });
});

describe("fetchShareConfig / uploadClip", () => {
  it("parses GET /api/config", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          maxUploadBytes: 1000,
          clipTtlSeconds: 60,
          allowedMimeTypes: ["video/webm"],
          publicBaseUrl: "http://127.0.0.1:3847",
        }),
      ),
    );

    const config = await fetchShareConfig("http://127.0.0.1:3847");
    expect(config.maxUploadBytes).toBe(1000);
    expect(config.allowedMimeTypes).toEqual(["video/webm"]);
  });

  it("uploads multipart and returns share URLs", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/config")) {
        return Response.json({
          maxUploadBytes: 10_000_000,
          clipTtlSeconds: 3600,
          allowedMimeTypes: ["video/webm"],
          publicBaseUrl: "http://127.0.0.1:3847",
        });
      }
      expect(url.endsWith("/api/clips")).toBe(true);
      expect(init?.method).toBe("POST");
      expect(init?.body).toBeInstanceOf(FormData);
      return Response.json(
        {
          id: "aB3dE9xY",
          url: "http://127.0.0.1:3847/c/aB3dE9xY",
          mediaUrl: "http://127.0.0.1:3847/api/clips/aB3dE9xY/media",
          expiresAt: "2026-05-08T12:00:00.000Z",
          deleteToken: "secret-token",
        },
        { status: 201 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadClip({
      baseUrl: "http://127.0.0.1:3847",
      file: new Blob(["media"], { type: "video/webm" }),
      title: "Moment",
    });

    expect(result.id).toBe("aB3dE9xY");
    expect(result.url).toContain("/c/");
    expect(result.deleteToken).toBe("secret-token");
  });

  it("maps 413 to file_too_large", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith("/api/config")) {
          return Response.json({
            maxUploadBytes: 10,
            clipTtlSeconds: 60,
            allowedMimeTypes: ["video/webm"],
            publicBaseUrl: "http://127.0.0.1:3847",
          });
        }
        return Response.json({ error: "file_too_large" }, { status: 413 });
      }),
    );

    await expect(
      uploadClip({
        baseUrl: "http://127.0.0.1:3847",
        file: new Blob(["tiny"], { type: "video/webm" }),
        skipConfigCheck: true,
      }),
    ).rejects.toMatchObject({ code: "file_too_large" } satisfies Partial<ShareApiError>);
  });
});

describe("uploadClipWithSettings", () => {
  it("refuses without opt-in", async () => {
    await expect(
      uploadClipWithSettings(
        { shareOptIn: false, shareServerUrl: DEFAULT_SHARE_BASE_URL },
        new Blob(["x"], { type: "video/webm" }),
      ),
    ).rejects.toMatchObject({ code: "opt_in_required" });
  });
});
