# 業界Vライバー

各業界で活動する Vライバー / VTuber を、業界マップと検索から探せるカタログサイト（MVP）です。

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

`geo` フィールドは地理マップ拡張用です（MVP では `null`）。

承認済みの投稿はシードと同じ形式へ変換され、一覧にマージされます。詳細は [docs/submissions.md](docs/submissions.md) を参照してください。

## 本番公開前の注意

Vercel 等のサーバレス環境ではローカル JSONL は永続しません。**Postgres 等の永続 DB へストレージ実装を差し替える必要があります。** 認証用環境変数の設定やレート制限の強化についても同ドキュメントにまとめています。
