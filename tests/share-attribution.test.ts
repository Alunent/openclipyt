import { describe, expect, it } from "vitest";
import { buildShareAttributionText } from "../src/lib/youtube";

describe("buildShareAttributionText", () => {
  it("includes channel, title and watch URL", () => {
    const text = buildShareAttributionText({
      title: "Mi live",
      channelName: "Canal Demo",
      channelUrl: "https://www.youtube.com/@CanalDemo",
      watchUrl: "https://www.youtube.com/watch?v=abc&t=10s",
    });
    expect(text).toContain("Canal Demo");
    expect(text).toContain("https://www.youtube.com/@CanalDemo");
    expect(text).toContain("https://www.youtube.com/watch?v=abc&t=10s");
    expect(text).toContain("no reclama la autoría");
  });

  it("works without optional URLs", () => {
    const text = buildShareAttributionText({
      title: "Clip",
      channelName: "Solo Nombre",
      channelUrl: null,
      watchUrl: null,
    });
    expect(text).toContain("Solo Nombre");
    expect(text).not.toContain("Canal URL:");
    expect(text).not.toContain("Momento:");
  });
});
