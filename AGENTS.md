# AGENTS.md

Purgis は uBlock Origin のフォークで、MV2 版（Purgis: `src/` と `platform/<browser>/`）と MV3 版（Purgis Lite: `platform/mv3/`）の 2 つの拡張機能を持つ。設計と UI の規則は [DESIGN.md](DESIGN.md)、製品方針は [PRODUCT.md](PRODUCT.md) にある。

## 構成

- `src/`: MV2 版の本体と、両版で共有する UI 部品（`src/css/purgis-*.css`・`dashboard-base.css`・`popup-common.css`・`blocked-page-common.css`、`src/js/shared/`）。
- `platform/mv3/extension/`: MV3 版の画面とスクリプト。共有部品はここに複製せず、ビルド時に `tools/make-mv3.sh` が `src/` からコピーする。
- `tools/`: ビルドスクリプト（`make-*.sh`）と、ビルド成果物の参照切れを調べる `check-build-imports.mjs`。
- `dist/build/`: ビルド出力（MV2 は `Purgis.<platform>`、MV3 は `PurgisLite.<platform>`）。

## コマンド

- 依存の導入: `npm ci`（Node 22 以上）。
- Lint: `npm run lint`。テストスクリプトは無い（`npm test` は常に失敗する）。
- MV3 ビルド: `make mv3-chromium`（`mv3-firefox`・`mv3-edge`・`mv3-safari` も同様）。
- MV2 ビルド: `tools/pull-assets.sh` のあと `make chromium firefox`。
- 参照切れの確認: ビルド後に `node tools/check-build-imports.mjs dist/build/Purgis.chromium dist/build/PurgisLite.chromium`。共有部品のコピー漏れはビルドが通っても実行時まで分からないため、共有部品やビルドスクリプトを変えたら確かめる。CI（`.github/workflows/dependency-validation.yml`）も同じ手順を回す。

## 規則

- 両版の画面は同じ見た目・文言にそろえる。両版で使う UI を変えるときは `src/` の共有部品を直し、新しい共有ファイルを足したら `tools/copy-common-files.sh`（MV2）と `tools/make-mv3.sh`（MV3）のコピー対象にも加える。
- 色・文字・角丸は `src/css/purgis-tokens.css` のトークン（`--p-*`）を使い、ライト・ダークの両方の値を必ず用意する。上流の画面へは `purgis-theme.css` の対応付けで反映する。
- 上流（uBlock Origin）との互換のため、内部識別子（`µBlock`・`uBO`、フィルター構文名、バックアップ形式）とソースの著作権表記は変えない。上流の変更を取り込みやすくするため。
- 名前を変えるのは利用者に見える表示（manifest の名前、`_locales` の文言、アイコン）に限る。
- `CHANGELOG.md` の既存の版の節は上流 uBlock Origin の記録として残し、書き換えない。
- 配信は `.github/workflows/publish.yml` が MV3（chromium・firefox・edge）と Firefox 向け MV2 を作り、manifest の版と `short_name` を検査する。版や名前の扱いを変えるときはこの検査と合わせる。
