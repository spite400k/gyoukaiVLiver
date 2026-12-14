import { describe, expect, it } from "vitest";
import {
  extractXHandle,
  isHttpUrl,
  parseCollaborators,
  validateSubmissionInput,
} from "./validation";

describe("extractXHandle", () => {
  it("parses x.com and twitter.com profile URLs", () => {
    expect(extractXHandle("https://x.com/clearusui")).toBe("clearusui");
    expect(extractXHandle("https://twitter.com/clearusui")).toBe("clearusui");
    expect(extractXHandle("https://www.x.com/@Sample_Handle")).toBe(
      "Sample_Handle",
    );
  });

  it("rejects non-profile URLs", () => {
    expect(extractXHandle("https://x.com/")).toBeNull();
    expect(extractXHandle("https://example.com/clearusui")).toBeNull();
    expect(extractXHandle("not-a-url")).toBeNull();
  });
});

describe("validateSubmissionInput", () => {
  const base = {
    name: "テストちゃん",
    xUrl: "https://x.com/uniq_test_hndl",
    industryId: "game",
    collaborators: "サンプル社, 別チーム",
    summary: "公開情報に基づく説明です。",
    sourceUrl: "https://example.com/source",
    platformUrl: "https://youtube.com/@uniq_test_hndl",
  };

  it("accepts a valid payload", () => {
    const result = validateSubmissionInput(base, {
      existingHandles: new Set(["clearusui"]),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.xHandle).toBe("uniq_test_hndl");
    expect(result.value.collaborators).toEqual(["サンプル社", "別チーム"]);
  });

  it("requires core fields and URL shapes", () => {
    const result = validateSubmissionInput({
      name: "",
      xUrl: "ftp://x.com/bad",
      industryId: "",
      collaborators: "",
      summary: "",
      sourceUrl: "not-url",
      platformUrl: "also-bad",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const fields = result.issues.map((item) => item.field);
    expect(fields).toEqual(
      expect.arrayContaining([
        "name",
        "xUrl",
        "industryId",
        "summary",
        "sourceUrl",
        "platformUrl",
      ]),
    );
  });

  it("detects duplicate handles", () => {
    const result = validateSubmissionInput(
      { ...base, xUrl: "https://x.com/clearusui" },
      { existingHandles: new Set(["clearusui"]) },
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.some((item) => item.field === "xUrl")).toBe(true);
  });

  it("requires industryOther when industry is other", () => {
    const result = validateSubmissionInput(
      { ...base, industryId: "other", industryOther: "" },
      { existingHandles: new Set() },
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.some((item) => item.field === "industryOther")).toBe(
      true,
    );
  });
});

describe("helpers", () => {
  it("checks http(s) URLs and parses collaborators", () => {
    expect(isHttpUrl("https://example.com")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(parseCollaborators("A、B\nC")).toEqual(["A", "B", "C"]);
  });
});
