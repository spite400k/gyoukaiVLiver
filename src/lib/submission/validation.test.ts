import { describe, expect, it } from "vitest";
import { FIELD_LIMITS } from "./limits";
import {
  extractXHandle,
  isHttpUrl,
  parseCollaborators,
  validateSubmissionInput,
  validateSubmissionUpdate,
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
    stances: ["self"],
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
      stances: [],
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
        "stances",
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

  it("accepts both official and self stances", () => {
    const result = validateSubmissionInput(
      { ...base, stances: ["official", "self"] },
      { existingHandles: new Set() },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.stances).toEqual(["self", "official"]);
  });

  it("rejects fields that exceed length limits", () => {
    const result = validateSubmissionInput(
      {
        ...base,
        name: "あ".repeat(FIELD_LIMITS.name + 1),
        summary: "い".repeat(FIELD_LIMITS.summary + 1),
      },
      { existingHandles: new Set() },
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const fields = result.issues.map((item) => item.field);
    expect(fields).toEqual(expect.arrayContaining(["name", "summary"]));
  });
});

describe("validateSubmissionUpdate", () => {
  it("rejects non-http(s) source and platform URLs", () => {
    const result = validateSubmissionUpdate({
      sourceUrl: "javascript:alert(1)",
      platformUrl: "data:text/html,hi",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const fields = result.issues.map((item) => item.field);
    expect(fields).toEqual(
      expect.arrayContaining(["sourceUrl", "platformUrl"]),
    );
  });

  it("accepts http(s) patch fields within limits", () => {
    const result = validateSubmissionUpdate({
      name: "更新名",
      sourceUrl: "https://example.com/press",
      platformUrl: "https://youtube.com/@example",
    });
    expect(result.ok).toBe(true);
  });
});

describe("helpers", () => {
  it("checks http(s) URLs and parses collaborators", () => {
    expect(isHttpUrl("https://example.com")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(parseCollaborators("A、B\nC")).toEqual(["A", "B", "C"]);
  });
});
