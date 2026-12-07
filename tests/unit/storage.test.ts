import { describe, expect, it } from "vitest";
import { blobPathname, isRemoteUrl, localUrl, pathnameFromUrl, resolveStorageMode } from "../../lib/storage";

describe("resolveStorageMode", () => {
  it("selects blob when BLOB_READ_WRITE_TOKEN is present", () => {
    expect(resolveStorageMode({ BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_fake" })).toBe("blob");
  });
  it("selects local when the token is absent", () => {
    expect(resolveStorageMode({})).toBe("local");
    expect(resolveStorageMode({ BLOB_READ_WRITE_TOKEN: undefined })).toBe("local");
  });
  it("selects local when the token is empty or whitespace", () => {
    expect(resolveStorageMode({ BLOB_READ_WRITE_TOKEN: "" })).toBe("local");
    expect(resolveStorageMode({ BLOB_READ_WRITE_TOKEN: "   " })).toBe("local");
  });
});

describe("isRemoteUrl", () => {
  it("treats absolute http(s) URLs (blob) as remote", () => {
    expect(isRemoteUrl("https://abc123.public.blob.vercel-storage.com/uploads/style/x.png")).toBe(true);
    expect(isRemoteUrl("http://example.com/x.png")).toBe(true);
  });
  it("treats local /uploads paths as local", () => {
    expect(isRemoteUrl("/uploads/style/123-photo.png")).toBe(false);
    expect(isRemoteUrl("uploads/style/x.png")).toBe(false);
  });
});

describe("path building", () => {
  it("builds the blob pathname under uploads/<entity>/", () => {
    expect(blobPathname("style", "123-abc-photo.png")).toBe("uploads/style/123-abc-photo.png");
    expect(blobPathname("org", "logo.svg")).toBe("uploads/org/logo.svg");
  });
  it("builds the persisted local url", () => {
    expect(localUrl("sample", "123-notes.pdf")).toBe("/uploads/sample/123-notes.pdf");
  });
  it("derives the blob pathname from a persisted local url (round-trip)", () => {
    expect(pathnameFromUrl(localUrl("style", "123-abc-photo.png"))).toBe(
      blobPathname("style", "123-abc-photo.png")
    );
    expect(pathnameFromUrl("/uploads/org/logo.svg")).toBe("uploads/org/logo.svg");
  });
});
