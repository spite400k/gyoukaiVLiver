import { randomUUID } from "crypto";
import type { VLiver } from "@/lib/types";
import { normalizeStances } from "@/lib/catalog";
import {
  extractXHandle,
  parseCollaborators,
  parseStances,
} from "@/lib/submission/validation";
import type {
  SubmissionRecord,
  SubmissionStatus,
  SubmissionUpdateInput,
} from "@/lib/submission/types";
import type { CreateSubmissionInput, SubmissionStore } from "./types";

function normalizeXUrl(handle: string): string {
  return `https://x.com/${handle}`;
}

/** テスト用インメモリ実装 */
export class MemorySubmissionStore implements SubmissionStore {
  private records: SubmissionRecord[] = [];

  async create(input: CreateSubmissionInput): Promise<SubmissionRecord> {
    const now = new Date().toISOString();
    const record: SubmissionRecord = {
      ...input,
      stances: normalizeStances(input.stances),
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      status: "pending",
    };
    this.records.push(record);
    return record;
  }

  async list(status?: SubmissionStatus): Promise<SubmissionRecord[]> {
    const filtered = status
      ? this.records.filter((item) => item.status === status)
      : [...this.records];
    return filtered
      .map((item) => ({ ...item, stances: normalizeStances(item.stances) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getById(id: string): Promise<SubmissionRecord | null> {
    const found = this.records.find((item) => item.id === id) ?? null;
    return found
      ? { ...found, stances: normalizeStances(found.stances) }
      : null;
  }

  async update(
    id: string,
    patch: SubmissionUpdateInput,
  ): Promise<SubmissionRecord | null> {
    const index = this.records.findIndex((item) => item.id === id);
    if (index < 0) {
      return null;
    }
    const current = this.records[index];
    if (!current) {
      return null;
    }

    let nextXUrl = current.xUrl;
    let nextHandle = current.xHandle;
    if (patch.xUrl !== undefined) {
      const handle = extractXHandle(patch.xUrl);
      if (!handle) {
        throw new Error("X URL の形式が不正です。");
      }
      nextHandle = handle;
      nextXUrl = normalizeXUrl(handle);
    }

    const collaborators =
      patch.collaborators === undefined
        ? current.collaborators
        : Array.isArray(patch.collaborators)
          ? patch.collaborators
          : parseCollaborators(patch.collaborators);

    const updated: SubmissionRecord = {
      ...current,
      name: patch.name?.trim() ?? current.name,
      xUrl: nextXUrl,
      xHandle: nextHandle,
      industryId: patch.industryId?.trim() ?? current.industryId,
      industryOther:
        patch.industryOther !== undefined
          ? patch.industryOther.trim() || undefined
          : current.industryOther,
      collaborators,
      summary: patch.summary?.trim() ?? current.summary,
      sourceUrl: patch.sourceUrl?.trim() ?? current.sourceUrl,
      platformUrl:
        patch.platformUrl === null
          ? undefined
          : patch.platformUrl !== undefined
            ? patch.platformUrl.trim() || undefined
            : current.platformUrl,
      stances:
        patch.stances !== undefined
          ? parseStances(patch.stances)
          : normalizeStances(current.stances),
      adminNote:
        patch.adminNote === null
          ? undefined
          : patch.adminNote !== undefined
            ? patch.adminNote
            : current.adminNote,
      updatedAt: new Date().toISOString(),
    };
    this.records[index] = updated;
    return updated;
  }

  async setStatus(
    id: string,
    status: SubmissionStatus,
    extras?: {
      approvedVLiver?: VLiver;
      adminNote?: string;
    },
  ): Promise<SubmissionRecord | null> {
    const index = this.records.findIndex((item) => item.id === id);
    if (index < 0) {
      return null;
    }
    const current = this.records[index];
    if (!current) {
      return null;
    }
    const updated: SubmissionRecord = {
      ...current,
      status,
      approvedVLiver:
        status === "approved"
          ? extras?.approvedVLiver
          : status === "rejected"
            ? undefined
            : current.approvedVLiver,
      adminNote: extras?.adminNote ?? current.adminNote,
      updatedAt: new Date().toISOString(),
    };
    this.records[index] = updated;
    return updated;
  }

  async listApprovedVLivers(): Promise<VLiver[]> {
    return (await this.list("approved"))
      .map((item) => item.approvedVLiver)
      .filter((item): item is VLiver => Boolean(item));
  }

  async listKnownHandles(): Promise<string[]> {
    return this.records
      .filter((item) => item.status !== "rejected")
      .map((item) => item.xHandle.toLowerCase());
  }
}
