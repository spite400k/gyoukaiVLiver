import { randomUUID } from "crypto";
import type { VLiver } from "@/lib/types";
import { sql } from "@/lib/db";
import { normalizeStances } from "@/lib/catalog";
import {
  extractXHandle,
  parseCollaborators,
  parseStances,
} from "@/lib/submission/validation";
import type { AffiliationStance } from "@/lib/types";
import type {
  SubmissionRecord,
  SubmissionStatus,
  SubmissionUpdateInput,
} from "@/lib/submission/types";
import type { CreateSubmissionInput, SubmissionStore } from "./types";

type SubmissionRow = {
  id: string;
  created_at: Date | string;
  updated_at: Date | string;
  status: SubmissionStatus;
  name: string;
  x_handle: string;
  x_url: string;
  industry_id: string;
  industry_other: string | null;
  collaborators: string[] | string;
  summary: string;
  source_url: string;
  platform_url: string | null;
  stances: AffiliationStance[] | string | null;
  approved_vliver: VLiver | string | null;
  admin_note: string | null;
};

function normalizeXUrl(handle: string): string {
  return `https://x.com/${handle}`;
}

function toIso(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function parseJsonArray(value: string[] | string): string[] {
  if (Array.isArray(value)) {
    return value;
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function parseApprovedVLiver(
  value: VLiver | string | null,
): VLiver | undefined {
  if (!value) {
    return undefined;
  }
  if (typeof value === "object") {
    return value;
  }
  try {
    return JSON.parse(value) as VLiver;
  } catch {
    return undefined;
  }
}

function rowToRecord(row: SubmissionRow): SubmissionRecord {
  return {
    id: row.id,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    status: row.status,
    name: row.name,
    xHandle: row.x_handle,
    xUrl: row.x_url,
    industryId: row.industry_id,
    industryOther: row.industry_other ?? undefined,
    collaborators: parseJsonArray(row.collaborators),
    summary: row.summary,
    sourceUrl: row.source_url,
    platformUrl: row.platform_url ?? undefined,
    stances: normalizeStances(
      Array.isArray(row.stances)
        ? row.stances
        : typeof row.stances === "string"
          ? parseJsonArray(row.stances)
          : [],
    ),
    approvedVLiver: parseApprovedVLiver(row.approved_vliver),
    adminNote: row.admin_note ?? undefined,
  };
}

export class PostgresSubmissionStore implements SubmissionStore {
  async create(input: CreateSubmissionInput): Promise<SubmissionRecord> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const rows = await sql<SubmissionRow>(
      `insert into submissions (
        id, created_at, updated_at, status, name, x_handle, x_url,
        industry_id, industry_other, collaborators, summary, source_url, platform_url,
        stances
      ) values (
        $1, $2::timestamptz, $3::timestamptz, 'pending', $4, $5, $6,
        $7, $8, $9::jsonb, $10, $11, $12, $13::jsonb
      ) returning *`,
      [
        id,
        now,
        now,
        input.name,
        input.xHandle,
        input.xUrl,
        input.industryId,
        input.industryOther ?? null,
        JSON.stringify(input.collaborators),
        input.summary,
        input.sourceUrl,
        input.platformUrl ?? null,
        JSON.stringify(normalizeStances(input.stances)),
      ],
    );
    const row = rows[0];
    if (!row) {
      throw new Error("投稿の作成に失敗しました。");
    }
    return rowToRecord(row);
  }

  async list(status?: SubmissionStatus): Promise<SubmissionRecord[]> {
    const rows = status
      ? await sql<SubmissionRow>(
          `select * from submissions
           where status = $1
           order by created_at desc`,
          [status],
        )
      : await sql<SubmissionRow>(
          `select * from submissions
           order by created_at desc`,
        );
    return rows.map(rowToRecord);
  }

  async getById(id: string): Promise<SubmissionRecord | null> {
    const rows = await sql<SubmissionRow>(
      `select * from submissions where id = $1`,
      [id],
    );
    const row = rows[0];
    return row ? rowToRecord(row) : null;
  }

  async update(
    id: string,
    patch: SubmissionUpdateInput,
  ): Promise<SubmissionRecord | null> {
    const current = await this.getById(id);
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

    const industryOther =
      patch.industryOther !== undefined
        ? patch.industryOther.trim() || null
        : (current.industryOther ?? null);

    const platformUrl =
      patch.platformUrl === null
        ? null
        : patch.platformUrl !== undefined
          ? patch.platformUrl.trim() || null
          : (current.platformUrl ?? null);

    const adminNote =
      patch.adminNote === null
        ? null
        : patch.adminNote !== undefined
          ? patch.adminNote
          : (current.adminNote ?? null);

    const stances =
      patch.stances !== undefined
        ? parseStances(patch.stances)
        : current.stances;

    const updatedAt = new Date().toISOString();
    const rows = await sql<SubmissionRow>(
      `update submissions set
        name = $2,
        x_url = $3,
        x_handle = $4,
        industry_id = $5,
        industry_other = $6,
        collaborators = $7::jsonb,
        summary = $8,
        source_url = $9,
        platform_url = $10,
        stances = $11::jsonb,
        admin_note = $12,
        updated_at = $13::timestamptz
      where id = $1
      returning *`,
      [
        id,
        patch.name?.trim() ?? current.name,
        nextXUrl,
        nextHandle,
        patch.industryId?.trim() ?? current.industryId,
        industryOther,
        JSON.stringify(collaborators),
        patch.summary?.trim() ?? current.summary,
        patch.sourceUrl?.trim() ?? current.sourceUrl,
        platformUrl,
        JSON.stringify(stances),
        adminNote,
        updatedAt,
      ],
    );
    const row = rows[0];
    return row ? rowToRecord(row) : null;
  }

  async setStatus(
    id: string,
    status: SubmissionStatus,
    extras?: {
      approvedVLiver?: VLiver;
      adminNote?: string;
    },
  ): Promise<SubmissionRecord | null> {
    const current = await this.getById(id);
    if (!current) {
      return null;
    }

    const approvedVLiver =
      status === "approved"
        ? (extras?.approvedVLiver ?? null)
        : status === "rejected"
          ? null
          : (current.approvedVLiver ?? null);

    const adminNote = extras?.adminNote ?? current.adminNote ?? null;
    const updatedAt = new Date().toISOString();
    const rows = await sql<SubmissionRow>(
      `update submissions set
        status = $2,
        approved_vliver = $3::jsonb,
        admin_note = $4,
        updated_at = $5::timestamptz
      where id = $1
      returning *`,
      [
        id,
        status,
        approvedVLiver ? JSON.stringify(approvedVLiver) : null,
        adminNote,
        updatedAt,
      ],
    );
    const row = rows[0];
    return row ? rowToRecord(row) : null;
  }

  async listApprovedVLivers(): Promise<VLiver[]> {
    const records = await this.list("approved");
    return records
      .map((item) => item.approvedVLiver)
      .filter((item): item is VLiver => Boolean(item));
  }

  async listKnownHandles(): Promise<string[]> {
    const rows = await sql<{ x_handle: string }>(
      `select x_handle from submissions where status <> 'rejected'`,
    );
    return rows.map((row) => row.x_handle.toLowerCase());
  }
}
