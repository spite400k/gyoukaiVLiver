import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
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

function defaultDataDir(): string {
  return process.env.SUBMISSION_DATA_DIR?.trim() || path.join(process.cwd(), ".data");
}

async function ensureDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true });
}

function normalizeXUrl(handle: string): string {
  return `https://x.com/${handle}`;
}

export class FileSubmissionStore implements SubmissionStore {
  private readonly filePath: string;

  constructor(dataDir = defaultDataDir()) {
    this.filePath = path.join(dataDir, "submissions.jsonl");
  }

  private async readAll(): Promise<SubmissionRecord[]> {
    try {
      const raw = await readFile(this.filePath, "utf8");
      return raw
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const record = JSON.parse(line) as SubmissionRecord;
          return {
            ...record,
            stances: normalizeStances(record.stances),
          };
        });
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }

  private async writeAll(records: SubmissionRecord[]): Promise<void> {
    await ensureDir(path.dirname(this.filePath));
    const body =
      records.map((record) => JSON.stringify(record)).join("\n") +
      (records.length > 0 ? "\n" : "");
    await writeFile(this.filePath, body, "utf8");
  }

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
    const records = await this.readAll();
    records.push(record);
    await this.writeAll(records);
    return record;
  }

  async list(status?: SubmissionStatus): Promise<SubmissionRecord[]> {
    const records = await this.readAll();
    const filtered = status
      ? records.filter((item) => item.status === status)
      : records;
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getById(id: string): Promise<SubmissionRecord | null> {
    const records = await this.readAll();
    return records.find((item) => item.id === id) ?? null;
  }

  async update(
    id: string,
    patch: SubmissionUpdateInput,
  ): Promise<SubmissionRecord | null> {
    const records = await this.readAll();
    const index = records.findIndex((item) => item.id === id);
    if (index < 0) {
      return null;
    }
    const current = records[index];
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
          : current.stances,
      adminNote:
        patch.adminNote === null
          ? undefined
          : patch.adminNote !== undefined
            ? patch.adminNote
            : current.adminNote,
      updatedAt: new Date().toISOString(),
    };

    records[index] = updated;
    await this.writeAll(records);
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
    const records = await this.readAll();
    const index = records.findIndex((item) => item.id === id);
    if (index < 0) {
      return null;
    }
    const current = records[index];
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
    records[index] = updated;
    await this.writeAll(records);
    return updated;
  }

  async listApprovedVLivers(): Promise<VLiver[]> {
    const records = await this.list("approved");
    return records
      .map((item) => item.approvedVLiver)
      .filter((item): item is VLiver => Boolean(item));
  }

  async listKnownHandles(): Promise<string[]> {
    const records = await this.readAll();
    return records
      .filter((item) => item.status !== "rejected")
      .map((item) => item.xHandle.toLowerCase());
  }
}
