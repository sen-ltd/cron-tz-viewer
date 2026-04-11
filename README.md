# Cron TZ Viewer

[![Demo](https://img.shields.io/badge/demo-sen.ltd%2Fportfolio%2Fcron--tz--viewer-7cc4ff)](https://sen.ltd/portfolio/cron-tz-viewer/)

cron 式の次回実行時刻を **UTC / JST / PST / EST / CET** の 5 タイムゾーンで横並びに比較できる静的 Web ツール。ゼロ依存、ビルド不要、pure HTML/CSS/JS。

**Live demo**: https://sen.ltd/portfolio/cron-tz-viewer/

![Screenshot](./assets/screenshot.png)

> A static web tool that compares the next cron execution times across UTC/JST/PST/EST/CET — for developers working with scheduled jobs on servers in multiple timezones. Zero dependencies, no build step.

## 特徴 / Features

- 標準 5 フィールド cron + 特殊文字列（`@hourly`, `@daily`, `@weekly`, `@monthly`, `@yearly`）
- ソース TZ 選択（cron はその TZ で評価される）
- 次回 10 実行時刻を 5 TZ 横並びで表示
- フィールド別の人間語解説
- URL クエリで状態共有（`?cron=...&tz=JST&lang=ja`）
- 日本語 / 英語 UI 切替
- ゼロ依存、ビルドツール不要

## ローカル起動 / Run locally

```sh
# プロジェクトルートで
npm run serve
# → http://localhost:8080 を開く
```

もしくは任意の静的ファイルサーバで `index.html` を配信するだけで動きます。

## テスト / Tests

```sh
npm test
```

`node --test` を使用。テストは `tests/` 配下。外部ライブラリは使っていません。

## 仕組み / How it works

- `src/parser.js` — cron 文字列を AST に変換（純粋関数、DOM 非依存）
- `src/nextRuns.js` — AST + 起点時刻 + タイムゾーン → 次回実行時刻列（`Intl.DateTimeFormat` のみ使用）
- `src/explain.js` — AST → 人間語解説（日英対応）
- `src/main.js` — DOM 配線と URL クエリ同期のみ

`nextRuns` は minute-by-minute の愚直ループではなく、ミスマッチ時に次の大きな単位（分→時→日）へ **スナップ前進** する最適化をしており、年次 cron でもミリ秒で応答します。

## セルフホスト / Self-hosting

ビルド不要・ゼロ依存の静的サイトなので、任意の静的ホスティング（GitHub Pages、Netlify、Cloudflare Pages、S3+CloudFront、nginx など）にそのまま置けば動きます。`index.html` をエントリポイントに配信してください。

## 関連記事 / Articles

- dev.to (EN): [You Probably Don't Need a Timezone Library Anymore](https://dev.to/sendotltd/you-probably-dont-need-a-timezone-library-anymore-5hb7)
- Zenn (JA): [cron の次回実行時刻を 5 タイムゾーンで並べて見るツールを作った](https://zenn.dev/sendotltd/articles/fed9b9097cdbb2)

## ライセンス / License

MIT. See [LICENSE](./LICENSE).

---

Part of the [SEN portfolio series](https://sen.ltd/) — 100+ open-source projects showcasing SEN LLC's engineering.
