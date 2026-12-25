# AGENTS.md

Purgis は uBlock Origin のフォークで、MV2 版（Purgis: `src/` と `platform/<browser>/`）と MV3 版（Purgis Lite: `platform/mv3/`）の 2 つの拡張機能を持つ。設計と UI の規則は [DESIGN.md](DESIGN.md)、製品方針は [PRODUCT.md](PRODUCT.md) にある。

## 構成

- `src/`: MV2 版の本体と、両版で共有する UI 部品（`src/css/purgis-*.css`・`dashboard-base.css`・`popup-common.css`・`blocked-page-common.css`・`tool-overlay-common.css`、`src/js/shared/`）。
- `src/partials/`: 両版で共有する断片。`import` できないもの（ページに注入するスクリプトと HTML）はここに 1 つだけ置き、使う側に `// @include <ファイル名>`（JS）か `<!-- @include <ファイル名> 名前=値 -->`（HTML。断片の `{{名前}}` に入る）を 1 行で書く。ビルド時に `tools/expand-includes.mjs` が埋め込む。断片を直したら両版をビルドして確かめる。
- `platform/mv3/extension/`: MV3 版の画面とスクリプト。共有部品はここに複製せず、ビルド時に `tools/make-mv3.sh` が `src/` からコピーする。
- `tools/`: ビルドスクリプト（`make-*.sh`）と、ビルド成果物の参照切れを調べる `check-build-imports.mjs`。
- `dist/build/`: ビルド出力（MV2 は `Purgis.<platform>`、MV3 は `PurgisLite.<platform>`）。
- `webstore/`: Chrome ウェブストアの Purgis Lite の掲載文（日英）と画像。配信の CI は送らないので、手でストアに入力する。ストアの概要はパッケージの manifest（`_locales` の `extShortDesc`）から表示されるため、`store-listing.txt` の概要はその文と同じにする。MV3 版の権限やデータの扱いを変えたら、審査の申告が実装とずれないよう、`store-listing.txt` の権限の説明と `docs/privacy-policy.md`（英語版は `.en.md`）も合わせる。

## コマンド

- 依存の導入: `bun install --frozen-lockfile`（Bun 1.4.5 以上）。ビルド・CI・補助スクリプトはすべて Bun で動かし、Node・npm・Python は使わない（`platform/npm` が配る Node 向けパッケージの中身だけは Node で動く形を保つ）。
- Lint: `bun run lint`。テストスクリプトは無い（`bun run test` は常に失敗する）。
- MV3 ビルド: `make mv3-chromium`（`mv3-firefox`・`mv3-edge`・`mv3-safari` も同様）。
- MV2 ビルド: `tools/pull-assets.sh` のあと `make chromium firefox`。
- MV3 版のエディター（`platform/mv3/extension/lib/codemirror/codemirror-ubol`）の `src/` を変えたら `make ubol-codemirror-rebuild` で bundle を作り直す。通常のビルドはコミット済みの bundle をそのまま使い、ソースの変更を拾わない。
- 参照切れの確認: ビルド後に `bun tools/check-build-imports.mjs dist/build/Purgis.chromium dist/build/PurgisLite.chromium`。共有部品のコピー漏れはビルドが通っても実行時まで分からないため、共有部品やビルドスクリプトを変えたら確かめる。CI では、`.github/workflows/dependency-validation.yml`（Dependabot の PR と手動実行）が全ビルドを、`.github/workflows/publish.yml`（配信時）が配信するビルドを、同じ確認にかける。
- 性能の比較: MV3 ビルドのあと `bun tools/bench/bench.mjs --ext purgis=dist/build/PurgisLite.chromium [--ext ubol=<展開した uBO Lite>] --runs 3`。インストール済みの Chrome を画面なしで起動し、拡張機能なしとありで `tools/bench/sites.txt` のページを開いて、読み込み時間・CPU・転送量などを比べる。`--import <設定名>=<リストの URL>` を足すと、リストを取り込んだ状態で測れる。結果は `dist/bench/<日時>/` の `summary.md`（中央値の表）と `results.json`（生データ）。通信の揺れが大きいので、1回だけの結果で判断しない。

## 規則

- 両版の画面は同じ見た目・文言にそろえる。両版で使う UI を変えるときは `src/` の共有部品を直し、新しい共有ファイルを足したら `tools/copy-common-files.sh`（MV2）と `tools/make-mv3.sh`（MV3）のコピー対象にも加える。
- ダッシュボードの画面（サイドバー・設定カード・フィルター一覧・エディター枠など）を変える前に [docs/agents/dashboard-components.md](docs/agents/dashboard-components.md) を読む。
  - サイドバーを変える前に [docs/agents/dashboard-sidebar.md](docs/agents/dashboard-sidebar.md) を読む。
  - バックアップ・復元・初期化のカードを変える前に [docs/agents/backup-card.md](docs/agents/backup-card.md) を読む。
  - 設定の同期（画面・`settings-sync.js`・`sync-settings.js`）や、同期する設定を足す・変える前に [docs/agents/settings-sync.md](docs/agents/settings-sync.md) を読む。
  - サイト別設定・信頼済みサイトの一覧を変える前に [docs/agents/entry-lists.md](docs/agents/entry-lists.md) を読む。
  - フィルター一覧のカード（開閉・並び順・上限）を変える前に [docs/agents/filter-list-card.md](docs/agents/filter-list-card.md) を読む。
- 色・文字・角丸は `src/css/purgis-tokens.css` のトークン（`--p-*`）を使い、ライト・ダークの両方の値を必ず用意する。上流の画面へは `purgis-theme.css` の対応付けで反映する。
- 上流（uBlock Origin）との互換のため、内部識別子（`µBlock`・`uBO`、フィルター構文名、バックアップ形式）とソースの著作権表記は変えない。上流の変更を取り込みやすくするため。
- 文言は両版で1か所に書く。両版で使う文言は `src/_locales`（`"dummy"` の直前）だけに置き、MV3 版も使うキーを `platform/mv3/shared-locale-keys.json` に足す（上流で両版のキー名だけが違う同じ文言は、`[ MV3 版のキー, src のキー ]` の組で書く）。`platform/mv3/extension/_locales` には MV3 版だけの文言と、版名など MV3 版で言い回しが違う文言だけを置く。ビルド時に `tools/mv3-locales.mjs` が合成し、共有キーが MV3 側にも残っているとビルドを止める。上流の翻訳は `tools/import-crowdin.sh` で取り込む（丸ごと上書きすると Purgis の翻訳と版名が消えるため、無いキーだけを足す）。共有キーも MV3 側に足されるので、続けて `bun tools/mv3-locales.mjs prune` で取り除く。
- `src/js/resources/*.js`・`src/js/urlskip.js`・`src/js/arglist-parser.js`・`src/js/jsonpath.js` の先頭の `// @bun` は消さない。MV3 のビルドがこれらの関数の元のソース（`fn.toString()`）を scriptlet に埋め込むため、Bun に書き換えさせないための指定。この指定のあるファイルを Bun は Latin-1 として読むので、コードの中の ASCII 以外の文字は `\u00d7` のようにエスケープする。
- 名前を変えるのは利用者に見える表示（manifest の名前、`_locales` の文言、アイコン）に限る。
- Purgis 独自のフィルターリスト（上流の `assets/assets.json` に無いもの）は `src/js/shared/purgis-assets.js` の 1 か所に書き、既定は無効にする。足す・変える前に [docs/agents/additional-filter-lists.md](docs/agents/additional-filter-lists.md) を読む。
- `CHANGELOG.md` は Purgis の版（1.0.0 以降）と、その下に続く上流 uBlock Origin の版（1.77 以前）の記録を 1 つに持つ。公開済みの版の節はどちらも書き換えず、新しい変更は先頭の `# 未リリース` に足す。
- 配信は版タグの push で `.github/workflows/publish.yml` が行う。配信のワークフロー・`scripts/`・版や名前の扱いを変える前に [docs/agents/release-delivery.md](docs/agents/release-delivery.md) を読む。
