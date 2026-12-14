# 投稿・管理・ストレージ設計

## 概要

- 公開フォーム: `/submit`
- 管理画面: `/admin`（`ADMIN_PASSWORD` による簡易認証）
- 投稿 API: `POST /api/submissions`
- 管理 API: `/api/admin/*`

承認された投稿はシード (`data/vlivers.json`) と同じ `VLiver` 形式へ変換され、カタログ一覧（`/`）にマージ反映されます。シード側に同じ X ハンドルがある場合はシードを優先します。

## ローカル保存（開発用）

`SUBMISSION_STORE=file`（デフォルト）のとき、リポジトリ直下の `.data/submissions.jsonl` に JSONL で保存します。

- `.data/` は `.gitignore` 対象です
- 実装は `src/lib/storage/` の `SubmissionStore` インターフェース経由
- 差し替え時は `getSubmissionStore()` の分岐に Postgres 等を追加する想定です

## 認証

- `ADMIN_PASSWORD` と投稿者入力を **定数時間比較**（`crypto.timingSafeEqual`）
- 成功時に HMAC 署名付きトークンを **httpOnly / SameSite=Lax** Cookie (`admin_session`) へ保存
- `ADMIN_SESSION_SECRET` 推奨。未設定時は開発利便性のため `ADMIN_PASSWORD` から派生
- 秘密情報は `.env` に置き、リポジトリへコミットしない（`.env.example` はダミーのみ）

## スパム対策（最小）

- ハニーポット欄（`companyWebsite`）: 埋まっていたら成功風レスポンスのみ返し実データは作らない
- プロセス内の簡易レート制限（IP 単位）: マルチインスタンスでは共有されない

## 本番公開前に必要な作業

1. **永続 DB への差し替え**  
   Vercel 等のサーバレスではローカルファイル (`.data/`) が永続しません。Postgres（例: Neon / Vercel Postgres / Supabase）などへ `SubmissionStore` 実装を追加し、`SUBMISSION_STORE` で切り替えてください。
2. **環境変数の設定**  
   `ADMIN_PASSWORD` / `ADMIN_SESSION_SECRET` をホストのシークレットに設定。ダミー値のまま公開しない。
3. **レート制限の強化**  
   本番は Redis / Upstash 等の共有カウンタ、または WAF / エッジ制限を推奨。
4. **HTTPS と Cookie**  
   本番では `secure` Cookie が有効になります。必ず HTTPS で配信してください。
5. **バックアップ / 監査**  
   承認済みデータをシード JSON へ定期的に取り込む運用、または DB バックアップ方針を決める。
6. **任意の強化**  
   CSRF トークン、ログイン失敗の永続ロック、管理者アカウントの複数化、変更履歴など。
