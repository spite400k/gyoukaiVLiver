"use client";

import { useState } from "react";
import type { AffiliationStance, Industry } from "@/lib/types";
import type { ValidationIssue } from "@/lib/submission/types";

type SubmitFormProps = {
  industries: Industry[];
};

type FormState = {
  name: string;
  xUrl: string;
  industryId: string;
  industryOther: string;
  collaborators: string;
  summary: string;
  sourceUrl: string;
  platformUrl: string;
  official: boolean;
  self: boolean;
  companyWebsite: string;
};

const initialState: FormState = {
  name: "",
  xUrl: "",
  industryId: "",
  industryOther: "",
  collaborators: "",
  summary: "",
  sourceUrl: "",
  platformUrl: "",
  official: false,
  self: false,
  companyWebsite: "",
};

function selectedStances(form: FormState): AffiliationStance[] {
  const stances: AffiliationStance[] = [];
  if (form.self) {
    stances.push("self");
  }
  if (form.official) {
    stances.push("official");
  }
  return stances;
}

export function SubmitForm({ industries }: SubmitFormProps) {
  const [form, setForm] = useState<FormState>(initialState);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  function fieldError(field: string): string | undefined {
    return issues.find((item) => item.field === field)?.message;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setIssues([]);
    setMessage(null);

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          xUrl: form.xUrl,
          industryId: form.industryId,
          industryOther: form.industryOther,
          collaborators: form.collaborators,
          summary: form.summary,
          sourceUrl: form.sourceUrl,
          platformUrl: form.platformUrl,
          companyWebsite: form.companyWebsite,
          stances: selectedStances(form),
        }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        message?: string;
        issues?: ValidationIssue[];
      };

      if (!response.ok || !data.ok) {
        setIssues(data.issues ?? []);
        setMessage(data.message ?? "送信に失敗しました。");
        return;
      }

      setDone(true);
      setMessage(data.message ?? "投稿を受け付けました。");
      setForm(initialState);
    } catch {
      setMessage("通信エラーが発生しました。時間をおいて再度お試しください。");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="panel section submit-success" role="status">
        <h2 className="section-title">送信完了</h2>
        <p className="section-note">
          {message ??
            "投稿を受け付けました。内容を確認のうえ、承認後に一覧へ反映されます。"}
        </p>
        <button
          type="button"
          className="button"
          onClick={() => {
            setDone(false);
            setMessage(null);
          }}
        >
          続けて投稿する
        </button>
      </div>
    );
  }

  return (
    <form className="panel section submit-form" onSubmit={onSubmit} noValidate>
      <h2 className="section-title">掲載情報を投稿</h2>
      <p className="section-note">
        公開情報のみを記入してください。出典URLは必須です。公認・自認は分かる範囲で選び、両方当てはまる場合は両方選んでください。審査後にカタログへ反映されます。
      </p>

      {message ? <p className="form-banner">{message}</p> : null}

      <div className="form-grid">
        <div className="field">
          <label htmlFor="name">名前（必須）</label>
          <input
            id="name"
            name="name"
            value={form.name}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, name: event.target.value }))
            }
            required
            autoComplete="off"
          />
          {fieldError("name") ? (
            <span className="field-error">{fieldError("name")}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="xUrl">X URL（必須）</label>
          <input
            id="xUrl"
            name="xUrl"
            type="url"
            placeholder="https://x.com/example"
            value={form.xUrl}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, xUrl: event.target.value }))
            }
            required
            autoComplete="off"
          />
          {fieldError("xUrl") ? (
            <span className="field-error">{fieldError("xUrl")}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="industryId">業界（必須）</label>
          <select
            id="industryId"
            name="industryId"
            value={form.industryId}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, industryId: event.target.value }))
            }
            required
          >
            <option value="">選択してください</option>
            {industries.map((industry) => (
              <option key={industry.id} value={industry.id}>
                {industry.name}
              </option>
            ))}
            <option value="other">その他</option>
          </select>
          {fieldError("industryId") ? (
            <span className="field-error">{fieldError("industryId")}</span>
          ) : null}
        </div>

        <fieldset className="field field-span stance-fieldset">
          <legend>区分（必須・複数可）</legend>
          <p className="section-note">
            自認は本人が業界を名乗っている場合、公認は企業・自治体・公式などからの認定がある場合です。ゲームは公認がある場合だけ業界に含めます。
          </p>
          <div className="stance-options">
            <label htmlFor="stance-self">
              <input
                id="stance-self"
                name="stance-self"
                type="checkbox"
                checked={form.self}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, self: event.target.checked }))
                }
              />
              自認
            </label>
            <label htmlFor="stance-official">
              <input
                id="stance-official"
                name="stance-official"
                type="checkbox"
                checked={form.official}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    official: event.target.checked,
                  }))
                }
              />
              公認
            </label>
          </div>
          {fieldError("stances") ? (
            <span className="field-error">{fieldError("stances")}</span>
          ) : null}
        </fieldset>

        {form.industryId === "other" ? (
          <div className="field">
            <label htmlFor="industryOther">その他の業界名（必須）</label>
            <input
              id="industryOther"
              name="industryOther"
              value={form.industryOther}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  industryOther: event.target.value,
                }))
              }
              required
            />
            {fieldError("industryOther") ? (
              <span className="field-error">{fieldError("industryOther")}</span>
            ) : null}
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="collaborators">所属 / コラボ先</label>
          <input
            id="collaborators"
            name="collaborators"
            placeholder="カンマ区切りで複数可"
            value={form.collaborators}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                collaborators: event.target.value,
              }))
            }
          />
        </div>

        <div className="field field-span">
          <label htmlFor="summary">説明（必須）</label>
          <textarea
            id="summary"
            name="summary"
            rows={4}
            value={form.summary}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, summary: event.target.value }))
            }
            required
          />
          {fieldError("summary") ? (
            <span className="field-error">{fieldError("summary")}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="sourceUrl">出典URL（必須）</label>
          <input
            id="sourceUrl"
            name="sourceUrl"
            type="url"
            placeholder="https://..."
            value={form.sourceUrl}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, sourceUrl: event.target.value }))
            }
            required
          />
          {fieldError("sourceUrl") ? (
            <span className="field-error">{fieldError("sourceUrl")}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="platformUrl">配信プラットフォームURL（任意）</label>
          <input
            id="platformUrl"
            name="platformUrl"
            type="url"
            placeholder="https://youtube.com/... など"
            value={form.platformUrl}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, platformUrl: event.target.value }))
            }
          />
          {fieldError("platformUrl") ? (
            <span className="field-error">{fieldError("platformUrl")}</span>
          ) : null}
        </div>

        {/* ハニーポット: 視覚的に隠す */}
        <div className="hp-field" aria-hidden="true">
          <label htmlFor="companyWebsite">会社サイト</label>
          <input
            id="companyWebsite"
            name="companyWebsite"
            tabIndex={-1}
            autoComplete="off"
            value={form.companyWebsite}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                companyWebsite: event.target.value,
              }))
            }
          />
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "送信中…" : "投稿する"}
        </button>
      </div>
    </form>
  );
}
