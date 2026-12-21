# 業界Vライバー

業界を自認する Vライバー / VTuber を応援するためのカタログサイトです。自認を主軸にし、公認は別枠で探せます。

## 起動方法

```bash
cp .env.example .env
npm install
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

- 投稿フォーム: [/submit](http://localhost:3000/submit)
- 管理画面: [/admin](http://localhost:3000/admin)（`.env` の `ADMIN_PASSWORD`）

## テスト

```bash
npm test
npm run lint
npm run build
```

## データ

- 業界: `data/industries.json`
- Vライバー（シード）: `data/vlivers.json`
- ユーザー投稿（ローカル開発）: `.data/submissions.jsonl`（gitignore）
- 公開ホストの投稿: Postgres（`cursor-app.json` + `migrations/`）

各人の `stances` は `self`（自認）と `official`（公認）です。両方当てはまる場合は両方入れます。ゲーム業界には、ゲームの公認根拠がある人だけを入れます。

`geo` フィールドは地理マップ拡張用です（MVP では `null`）。

承認済みの投稿はシードと同じ形式へ変換され、一覧にマージされます。詳細は [docs/submissions.md](docs/submissions.md) を参照してください。

## 本番公開

Cursor Apps 公開時は Postgres が自動で用意されます。管理画面用の `ADMIN_PASSWORD` は App Secrets で設定してください。詳細は [docs/submissions.md](docs/submissions.md) を参照してください。
