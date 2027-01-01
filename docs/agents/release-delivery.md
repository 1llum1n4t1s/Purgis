# 配信

`.github/workflows/publish.yml` と `scripts/` を変えるとき、版や名前の扱いを変えるときの規則。

- **作るもの:** MV3 版（chromium・edge）と Firefox 向けの MV2 版。版は両版とも `package.json` の版で、タグ `v<x.y.z>` と一致させる。`dist/version` は配信時に上書きされる。
- **送る前の検査:** `tools/check-build-imports.mjs` が参照切れを、`scripts/verify-release-artifact.mjs` が版・`short_name`・拡張機能 ID・必須ファイル・禁止物を調べる。Purgis Lite は累計ブロック数に `declarativeNetRequestFeedback` を使うので、開発用ビルドかどうかは権限ではなく `js/build-flags.js` で見分ける。版や名前の扱いを変えるときは、この検査も合わせる。
- **送り先:** Chrome ウェブストアへ Purgis Lite の chromium を下書きとしてアップロードし（申請は `cws-submit.yml` の手動実行）、Firefox AMO へ Purgis の MV2 版を提出する。Edge は作るだけで送らず、Firefox 向けの Purgis Lite は配らない。
- **審査中の版があるとき:** 別の版が Chrome ウェブストアで審査中か公開待ちなら、`publish-cws` は送る前に止まり、その版を置き換えない（AMO への提出は進む）。審査が終わったら、`gh run rerun <id> --failed` で同じ成果物を送る（成果物の保存は 30 日）。
- **`scripts/Publish-*.ps1`・`*.cs`:** 他の拡張機能（CleanReload）と同じ配信処理の移植で、PowerShell 7 が `Add-Type` で C# を読み込んで動かす。ストア API の処理を共通にそろえるための例外で、そのほかの補助スクリプトは Bun で書く。
