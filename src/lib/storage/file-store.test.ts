import { mkdtemp, readFile, rm } from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, describe, expect, it } from "vitest";
import { submissionToVLiver } from "@/lib/submission/approve";
import { FileSubmissionStore } from "./file-store";
import { MemorySubmissionStore } from "./memory-store";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

async function makeFileStore() {
  const dir = await mkdtemp(path.join(os.tmpdir(), "vliver-store-"));
  tempDirs.push(dir);
  return new FileSubmissionStore(dir);
}

const sampleInput = {
  name: "承認テスト",
  xHandle: "approve_me_now",
  xUrl: "https://x.com/approve_me_now",
  industryId: "education",
  collaborators: ["公開プロジェクト"],
  summary: "テスト用の説明",
  sourceUrl: "https://example.com/press",
  platformUrl: "https://www.youtube.com/@approve_me_now",
  stances: ["self"] as const,
};

describe("FileSubmissionStore", () => {
  it("persists create/list/update/approve to JSONL", async () => {
    const store = await makeFileStore();
    const created = await store.create(sampleInput);
    expect(created.status).toBe("pending");

    const listed = await store.list("pending");
    expect(listed).toHaveLength(1);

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
    expect(await store.listApprovedVLivers()).toHaveLength(1);

    const raw = await readFile(
      path.join(tempDirs[0]!, "submissions.jsonl"),
      "utf8",
    );
    expect(raw.trim().split("\n")).toHaveLength(1);
    expect(raw).toContain("approve_me_now");
  });
});

describe("MemorySubmissionStore", () => {
  it("tracks known handles excluding rejected", async () => {
    const store = new MemorySubmissionStore();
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
