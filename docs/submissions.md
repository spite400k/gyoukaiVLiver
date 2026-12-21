# 投稿・管理・ストレージ設計

## 概要

- 公開フォーム: `/submit`
- 管理画面: `/admin`（`ADMIN_PASSWORD` による簡易認証）
- 投稿 API: `POST /api/submissions`
- 管理 API: `/api/admin/*`

承認された投稿はシード (`data/vlivers.json`) と同じ `VLiver` 形式へ変換され、カタログ一覧（`/`）にマージ反映されます。シード側に同じ X ハンドルがある場合はシードを優先します。

投稿・管理では `stances`（`self` = 自認、`official` = 公認）を扱います。公開フォームでは少なくとも一方が必須です。両方当てはまる場合は両方付けます。

## ストレージ

`SubmissionStore` 抽象（`src/lib/storage/`）経由で保存します。

| 条件 | 実装 |
| --- | --- |
| `SUBMISSION_STORE=file` または未設定かつローカル | `FileSubmissionStore`（`.data/submissions.jsonl`） |
| `SUBMISSION_STORE=postgres` / `DATABASE_URL` / `CURSOR_APP_ID` | `PostgresSubmissionStore`（`pg` またはローカル PGlite） |

- `.data/` と `.pglite/` は `.gitignore` 対象です
- スキーマは `migrations/*.sql`。公開ビルド後に `scripts/migrate.mjs` が適用します
- `cursor-app.json` で Postgres を宣言しており、公開ホストが `DATABASE_URL` を供給します

## 認証

- サイト閲覧は公開可能。`/admin` と管理 API のみ `ADMIN_PASSWORD` で保護
- パスワードは定数時間比較（`crypto.timingSafeEqual`）
- 成功時に HMAC 署名付きトークンを **httpOnly / SameSite=Lax** Cookie (`admin_session`) へ保存
- セッション署名鍵は公開ホストでは Postgres `app_settings` に自動生成。ローカルは `ADMIN_SESSION_SECRET` または `ADMIN_PASSWORD` 派生
- Cursor Apps では `ADMIN_PASSWORD` を App Secrets に登録（値をリポジトリへ書かない）

## スパム対策・入力制限（最小）

- ハニーポット欄（`companyWebsite`）: 埋まっていたら成功風レスポンスのみ返し実データは作らない
- プロセス内の簡易レート制限（IP 単位）: `X-Forwarded-For` の末尾（プロキシ付与想定）をキーにする。マルチインスタンスでは共有されない
- 投稿・管理 PATCH の本文サイズ上限（32 KiB）と各フィールドの文字数上限
- 公開フォームと同様、管理編集でも出典・プラットフォーム URL は http(s) のみ

## 本番公開時の注意

1. **永続 DB**  
   `cursor-app.json` + `migrations/` により公開ホストの Postgres を利用。ローカル JSONL は開発用のまま残す。
2. **環境変数**  
   `ADMIN_PASSWORD` をホストのシークレットに設定。ダミー値のまま公開しない。
3. **レート制限の強化**  
   本番は Redis / Upstash 等の共有カウンタ、または WAF / エッジ制限を推奨。
4. **HTTPS と Cookie**  
   本番では `secure` Cookie が有効になります。
5. **バックアップ / 監査**  
   承認済みデータをシード JSON へ定期的に取り込む運用、または DB バックアップ方針を決める。
