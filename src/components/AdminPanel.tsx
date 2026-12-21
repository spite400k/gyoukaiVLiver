"use client";

import { useCallback, useEffect, useState } from "react";
import { STANCE_LABELS } from "@/lib/catalog";
import type { AffiliationStance, Industry } from "@/lib/types";
import type { SubmissionRecord } from "@/lib/submission/types";

type AdminPanelProps = {
  industries: Industry[];
  initiallyAuthenticated: boolean;
};

type StatusFilter = "all" | "pending" | "approved" | "rejected";

const STATUS_LABEL: Record<SubmissionRecord["status"], string> = {
  pending: "審査待ち",
  approved: "承認済み",
  rejected: "却下",
};

export function AdminPanel({
  industries,
  initiallyAuthenticated,
}: AdminPanelProps) {
  const [authenticated, setAuthenticated] = useState(initiallyAuthenticated);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [items, setItems] = useState<SubmissionRecord[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("pending");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = items.find((item) => item.id === selectedId) ?? null;

  const loadItems = useCallback(async () => {
    const query = filter === "all" ? "" : `?status=${filter}`;
    const response = await fetch(`/api/admin/submissions${query}`);
    if (response.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = (await response.json()) as {
      ok: boolean;
      items?: SubmissionRecord[];
      message?: string;
    };
    if (!data.ok) {
      setMessage(data.message ?? "一覧の取得に失敗しました。");
      return;
    }
    setItems(data.items ?? []);
    setSelectedId((prev) => {
      const next = data.items ?? [];
      if (prev && next.some((item) => item.id === prev)) {
        return prev;
      }
      return next[0]?.id ?? null;
    });
  }, [filter]);

  useEffect(() => {
    if (!authenticated) {
      return;
    }
    void loadItems();
  }, [authenticated, loadItems]);

  async function onLogin(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setLoginError(null);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as { ok: boolean; message?: string };
      if (!response.ok || !data.ok) {
        setLoginError(data.message ?? "ログインに失敗しました。");
        return;
      }
      setPassword("");
      setAuthenticated(true);
    } catch {
      setLoginError("通信エラーが発生しました。");
    } finally {
      setBusy(false);
    }
  }

  async function onLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setItems([]);
    setSelectedId(null);
  }

  async function saveEdits(form: HTMLFormElement) {
    if (!selected) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const data = new FormData(form);
    try {
      const response = await fetch(`/api/admin/submissions/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          xUrl: String(data.get("xUrl") ?? ""),
          industryId: String(data.get("industryId") ?? ""),
          industryOther: String(data.get("industryOther") ?? ""),
          collaborators: String(data.get("collaborators") ?? ""),
          summary: String(data.get("summary") ?? ""),
          sourceUrl: String(data.get("sourceUrl") ?? ""),
          platformUrl: String(data.get("platformUrl") ?? "") || null,
          stances: [
            ...(data.get("stanceSelf") ? (["self"] as AffiliationStance[]) : []),
            ...(data.get("stanceOfficial")
              ? (["official"] as AffiliationStance[])
              : []),
          ],
          adminNote: String(data.get("adminNote") ?? "") || null,
        }),
      });
      const json = (await response.json()) as {
        ok: boolean;
        message?: string;
        item?: SubmissionRecord;
      };
      if (!response.ok || !json.ok) {
        setMessage(json.message ?? "保存に失敗しました。");
        return;
      }
      setMessage("内容を保存しました。");
      await loadItems();
    } catch {
      setMessage("通信エラーが発生しました。");
    } finally {
      setBusy(false);
    }
  }

  async function approve(form: HTMLFormElement) {
    if (!selected) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const data = new FormData(form);
    const industryId = String(data.get("industryId") ?? selected.industryId);
    try {
      const response = await fetch(
        `/api/admin/submissions/${selected.id}/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            industryIds:
              industryId && industryId !== "other" ? [industryId] : [],
            stances: [
              ...(data.get("stanceSelf") ? (["self"] as AffiliationStance[]) : []),
              ...(data.get("stanceOfficial")
                ? (["official"] as AffiliationStance[])
                : []),
            ],
            adminNote: String(data.get("adminNote") ?? "") || undefined,
          }),
        },
      );
      const json = (await response.json()) as {
        ok: boolean;
        message?: string;
      };
      if (!response.ok || !json.ok) {
        setMessage(json.message ?? "承認に失敗しました。");
        return;
      }
      setMessage("承認しました。一覧サイトに反映されます。");
      await loadItems();
    } catch {
      setMessage("通信エラーが発生しました。");
    } finally {
      setBusy(false);
    }
  }

  async function reject(form: HTMLFormElement) {
    if (!selected) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const data = new FormData(form);
    try {
      const response = await fetch(
        `/api/admin/submissions/${selected.id}/reject`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            adminNote: String(data.get("adminNote") ?? "") || undefined,
          }),
        },
      );
      const json = (await response.json()) as {
        ok: boolean;
        message?: string;
      };
      if (!response.ok || !json.ok) {
        setMessage(json.message ?? "却下に失敗しました。");
        return;
      }
      setMessage("却下しました。");
      await loadItems();
    } catch {
      setMessage("通信エラーが発生しました。");
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) {
    return (
      <form className="panel section admin-login" onSubmit={onLogin}>
        <h2 className="section-title">管理ログイン</h2>
        <p className="section-note">
          環境変数 <code>ADMIN_PASSWORD</code> で設定したパスワードを入力してください。
        </p>
        {loginError ? <p className="form-banner">{loginError}</p> : null}
        <div className="field">
          <label htmlFor="admin-password">パスワード</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="button" disabled={busy}>
            {busy ? "確認中…" : "ログイン"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="admin-layout">
      <section className="panel section">
        <div className="admin-toolbar">
          <h2 className="section-title">投稿一覧</h2>
          <button type="button" className="button button-ghost-ink" onClick={onLogout}>
            ログアウト
          </button>
        </div>
        <div className="admin-filters">
          {(
            [
              ["pending", "審査待ち"],
              ["approved", "承認済み"],
              ["rejected", "却下"],
              ["all", "すべて"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="filter-chip"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        {message ? <p className="form-banner">{message}</p> : null}
        {items.length === 0 ? (
          <p className="empty">該当する投稿はありません。</p>
        ) : (
          <ul className="admin-list">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="admin-list-item"
                  data-selected={item.id === selectedId}
                  onClick={() => setSelectedId(item.id)}
                >
                  <strong>{item.name}</strong>
                  <span>@{item.xHandle}</span>
                  <span className="meta-pill">{STATUS_LABEL[item.status]}</span>
                  <span>
                    {(item.stances ?? [])
                      .map((stance) => STANCE_LABELS[stance])
                      .join("・") || "区分なし"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel section">
        {!selected ? (
          <p className="empty">左の一覧から投稿を選択してください。</p>
        ) : (
          <form
            key={selected.id}
            className="admin-edit"
            onSubmit={(event) => {
              event.preventDefault();
              void saveEdits(event.currentTarget);
            }}
          >
            <h2 className="section-title">投稿を編集</h2>
            <p className="section-note">
              状態: {STATUS_LABEL[selected.status]} / 更新:{" "}
              {new Date(selected.updatedAt).toLocaleString("ja-JP")}
            </p>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="edit-name">名前</label>
                <input
                  id="edit-name"
                  name="name"
                  defaultValue={selected.name}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="edit-xUrl">X URL</label>
                <input
                  id="edit-xUrl"
                  name="xUrl"
                  defaultValue={selected.xUrl}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="edit-industryId">業界</label>
                <select
                  id="edit-industryId"
                  name="industryId"
                  defaultValue={
                    selected.industryId === "other"
                      ? "other"
                      : selected.industryId
                  }
                >
                  {industries.map((industry) => (
                    <option key={industry.id} value={industry.id}>
                      {industry.name}
                    </option>
                  ))}
                  <option value="other">その他</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="edit-industryOther">その他の業界名</label>
                <input
                  id="edit-industryOther"
                  name="industryOther"
                  defaultValue={selected.industryOther ?? ""}
                />
              </div>
              <div className="field field-span">
                <label htmlFor="edit-collaborators">所属 / コラボ先</label>
                <input
                  id="edit-collaborators"
                  name="collaborators"
                  defaultValue={selected.collaborators.join(", ")}
                />
              </div>
              <div className="field field-span">
                <label htmlFor="edit-summary">説明</label>
                <textarea
                  id="edit-summary"
                  name="summary"
                  rows={4}
                  defaultValue={selected.summary}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="edit-sourceUrl">出典URL</label>
                <input
                  id="edit-sourceUrl"
                  name="sourceUrl"
                  defaultValue={selected.sourceUrl}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="edit-platformUrl">配信URL</label>
                <input
                  id="edit-platformUrl"
                  name="platformUrl"
                  defaultValue={selected.platformUrl ?? ""}
                />
              </div>
              <fieldset className="field field-span stance-fieldset">
                <legend>区分（複数可）</legend>
                <div className="stance-options">
                  <label htmlFor="edit-stance-self">
                    <input
                      id="edit-stance-self"
                      name="stanceSelf"
                      type="checkbox"
                      defaultChecked={selected.stances.includes("self")}
                    />
                    {STANCE_LABELS.self}
                  </label>
                  <label htmlFor="edit-stance-official">
                    <input
                      id="edit-stance-official"
                      name="stanceOfficial"
                      type="checkbox"
                      defaultChecked={selected.stances.includes("official")}
                    />
                    {STANCE_LABELS.official}
                  </label>
                </div>
              </fieldset>
              <div className="field field-span">
                <label htmlFor="edit-adminNote">管理メモ</label>
                <textarea
                  id="edit-adminNote"
                  name="adminNote"
                  rows={2}
                  defaultValue={selected.adminNote ?? ""}
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="button" disabled={busy}>
                内容を保存
              </button>
              {selected.status !== "approved" ? (
                <button
                  type="button"
                  className="button"
                  disabled={busy}
                  onClick={(event) => {
                    const form = event.currentTarget.form;
                    if (form) {
                      void approve(form);
                    }
                  }}
                >
                  承認して反映
                </button>
              ) : null}
              {selected.status !== "rejected" ? (
                <button
                  type="button"
                  className="button button-warn"
                  disabled={busy}
                  onClick={(event) => {
                    const form = event.currentTarget.form;
                    if (form) {
                      void reject(form);
                    }
                  }}
                >
                  却下
                </button>
              ) : null}
            </div>

            {selected.approvedVLiver ? (
              <pre className="admin-preview">
                {JSON.stringify(selected.approvedVLiver, null, 2)}
              </pre>
            ) : null}
          </form>
        )}
      </section>
    </div>
  );
}
