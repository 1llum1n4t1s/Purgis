---
name: run-purgis
description: Purgis / Purgis Lite（uBlock Origin フォークの広告ブロッカー拡張機能）の起動・実行・ビルド・テスト・スクリーンショット・動作確認を行う。MV3 版をビルドして読み込み、広告の遮断やポップアップの操作を確かめたいときに使う。
---

# Purgis Lite の起動と動作確認

対象は MV3 版（Purgis Lite、Chromium）。MV2 版（`src/`）はこの手順の対象外。コマンドはすべてリポジトリ直下で、Git Bash から実行する。

## ビルド

```bash
bash tools/make-mv3.sh chromium
```

- 出力は `dist/build/PurgisLite.chromium`（gitignore 済み）。**既存の出力は消して作り直す**。他の作業が使っていないことを先に確かめる。
- フィルターリストは `dist/build/mv3-data` のキャッシュを使う（約15秒）。キャッシュがなければネットから取得する。
- サブモジュール（`platform/mv3/extension/lib/`）が必要。

## 実行（エージェント用）

puppeteer はこのリポジトリの依存にないので、`PUPPETEER_FROM` に puppeteer を導入済みのフォルダー（隣のリポジトリなど）を指定する。

```bash
PUPPETEER_FROM=../ScreenGuard bun --no-env-file .claude/skills/run-purgis/driver.mjs
```

- `https://www.example.org/` に固定ページを返し、外部への通信は止める。
- 広告スクリプト（`ad.doubleclick.net`）が遮断され、ポップアップの電源ボタンで OFF にすると読み込まれ、ON に戻すと遮断されることを確かめる。
- 成功すると `OK（コンソールエラーなし）` と出て終了コード 0。
- スクリーンショットは `%TEMP%\run-purgis\` の `blocked.png`・`popup-off.png`・`popup-on.png`（第1引数で出力先を変えられる）。必ず開いて確かめる。
- Chrome は driver が起動して閉じ、専用プロファイルも消す。
- 別の操作は driver の `operate()` を書き換える。

## 確認

テストスクリプトはない（`bun run test` は常に失敗する）。ビルド後の参照切れだけ調べる。

```bash
bun tools/check-build-imports.mjs dist/build/PurgisLite.chromium
```

## 落とし穴

- `make` がない Windows では `make mv3-chromium` を使えないので、`tools/make-mv3.sh` を直接実行する。
- `.adsbygoogle` のような汎用の要素は、既定のモード（最適）では非表示にならない。遮断の判定は広告スクリプトの読み込みで行う。
