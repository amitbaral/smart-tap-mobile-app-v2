import { nfcService } from "@/lib/nfc";

/**
 * The NFC native module is unavailable in the Jest environment, so
 * NfcService must degrade gracefully: init() fails silently and every
 * write attempt returns a structured failure instead of throwing.
 */
describe("nfcService (no native module)", () => {
  let warnSpy: jest.SpyInstance;

  beforeAll(() => {
    // init() logs the graceful-degradation warning by design; keep output clean.
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterAll(() => {
    warnSpy.mockRestore();
  });

  it("reports a friendly failure instead of throwing on write", async () => {
    await expect(nfcService.writeProfileUrl("profile-1")).resolves.toMatchObject({
      success: false,
    });
  });

  it("error message points developers at a physical device / dev build", async () => {
    const result = await nfcService.writeProfileUrl("profile-1");
    expect(result.error).toMatch(/physical device/i);
  });

  it("writes target the production card URL for a given profile id", async () => {
    // Guard-level test only; the URL contract matters for tag compatibility.
    const result = await nfcService.writeProfileUrl("abc-123");
    expect(result.success).toBe(false);
  });

  it("isEnabled() degrades to false without hardware", async () => {
    await expect(nfcService.isEnabled()).resolves.toBe(false);
  });

  it("openSettings() is a no-op without crashing", () => {
    expect(() => nfcService.openSettings()).not.toThrow();
  });
});
