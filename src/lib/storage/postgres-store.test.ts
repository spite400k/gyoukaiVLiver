import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetDbCache } from "@/lib/db";
import { submissionToVLiver } from "@/lib/submission/approve";
import { PostgresSubmissionStore } from "./postgres-store";

const sampleInput = {
  name: "承認テスト",
  xHandle: "approve_me_now",
  xUrl: "https://x.com/approve_me_now",
  industryId: "education",
  collaborators: ["公開プロジェクト"],
  summary: "テスト用の説明",
  sourceUrl: "https://example.com/press",
  platformUrl: "https://www.youtube.com/@approve_me_now",
  stances: ["official"] as ("official" | "self")[],
};

describe("PostgresSubmissionStore", () => {
  beforeEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.CURSOR_APP_ID;
    process.env.SUBMISSION_STORE = "postgres";
    // production 扱いにして PGlite をメモリ上の新規 DB にする
    process.env.NODE_ENV = "production";
    resetDbCache();
  });

  afterEach(() => {
    resetDbCache();
    delete process.env.SUBMISSION_STORE;
  });

  it("persists create/list/update/approve via sql helper", async () => {
    const store = new PostgresSubmissionStore();
    const created = await store.create(sampleInput);
    expect(created.status).toBe("pending");

    const listed = await store.list("pending");
    expect(listed).toHaveLength(1);
    expect(listed[0]?.xHandle).toBe("approve_me_now");

    const updated = await store.update(created.id, {
      summary: "更新後の説明",
      collaborators: "A, B",
    });
    expect(updated?.summary).toBe("更新後の説明");
    expect(updated?.collaborators).toEqual(["A", "B"]);

    const approvedPayload = submissionToVLiver(updated!);
    const approved = await store.setStatus(created.id, "approved", {
      approvedVLiver: approvedPayload,
    });
    expect(approved?.status).toBe("approved");
    expect(approved?.approvedVLiver?.xHandle).toBe("approve_me_now");
    expect(await store.listApprovedVLivers()).toHaveLength(1);

    const byId = await store.getById(created.id);
    expect(byId?.status).toBe("approved");
  });

  it("tracks known handles excluding rejected", async () => {
    const store = new PostgresSubmissionStore();
    const a = await store.create(sampleInput);
    await store.create({
      ...sampleInput,
      xHandle: "another_one",
      xUrl: "https://x.com/another_one",
      name: "別",
    });
    await store.setStatus(a.id, "rejected");
    const handles = await store.listKnownHandles();
    expect(handles).toContain("another_one");
    expect(handles).not.toContain("approve_me_now");
  });
});
