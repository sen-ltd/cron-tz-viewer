# Cron TZ Viewer

[![Demo](https://img.shields.io/badge/demo-cron--tz--viewer.sen.ltd-7cc4ff)](https://cron-tz-viewer.sen.ltd/)

cron 式の次回実行時刻を **UTC / JST / PST / EST / CET** の 5 タイムゾーンで横並びに比較できる静的 Web ツール。ゼロ依存、ビルド不要、pure HTML/CSS/JS。

**Live demo**: https://cron-tz-viewer.sen.ltd/

![Screenshot](./docs/screenshot.png)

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

## デプロイ / Deployment

本リポジトリは `*.sen.ltd` への CloudFront + S3 配信構成です。

- `infrastructure/cloudformation/` に S3 バケット、CloudFront distribution、Route53 レコードを作る CFn テンプレート
- `.github/workflows/deploy.yml` で main ブランチへの push で自動デプロイ（OIDC 経由）

詳細は `infrastructure/cloudformation/README.md`（準備中）を参照。

## 関連記事 / Articles

- dev.to: *(TBD)*
- note: *(TBD)*

## ライセンス / License

MIT. See [LICENSE](./LICENSE).

---

Part of the [SEN portfolio series](https://sen.ltd/) — 100+ open-source projects showcasing SEN LLC's engineering.
