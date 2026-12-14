import type { VLiver } from "@/lib/types";
import type {
  SubmissionRecord,
  SubmissionStatus,
  SubmissionUpdateInput,
} from "@/lib/submission/types";

export type CreateSubmissionInput = Omit<
  SubmissionRecord,
  "id" | "createdAt" | "updatedAt" | "status" | "approvedVLiver" | "adminNote"
>;

export interface SubmissionStore {
  create(input: CreateSubmissionInput): Promise<SubmissionRecord>;
  list(status?: SubmissionStatus): Promise<SubmissionRecord[]>;
  getById(id: string): Promise<SubmissionRecord | null>;
  update(
    id: string,
    patch: SubmissionUpdateInput,
  ): Promise<SubmissionRecord | null>;
  setStatus(
    id: string,
    status: SubmissionStatus,
    extras?: {
      approvedVLiver?: VLiver;
      adminNote?: string;
    },
  ): Promise<SubmissionRecord | null>;
  listApprovedVLivers(): Promise<VLiver[]>;
  /** 重複検出用。シード以外の投稿ハンドルも含める。 */
  listKnownHandles(): Promise<string[]>;
}
