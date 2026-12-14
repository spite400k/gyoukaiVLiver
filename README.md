# 業界Vライバー

各業界で活動する Vライバー / VTuber を、業界マップと検索から探せるカタログサイト（MVP）です。

## 起動方法

```bash
npm install
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

## テスト

```bash
npm test
```

## データ追加

- 業界: `data/industries.json`
- Vライバー: `data/vlivers.json`

`geo` フィールドは地理マップ拡張用です（MVP では `null`）。
