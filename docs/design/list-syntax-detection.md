# リストの書式の判別

フィルターリストが AdGuard 向けか uBlock Origin 向けかを見分け、`!#if` の評価環境を切り替える仕組み。概要は [../../DESIGN.md](../../DESIGN.md)。

- **役割:** `src/js/shared/list-syntax.js` の `detectListSyntax()` がリストの中身と URL から判別し、`envForListSyntax()` が評価環境を返す。AdGuard 向けなら `ublock` を外して `adguard` を加える。フィルターの構文解析そのものは変えない。
- **適用する場所:** MV2 はリストのコンパイル時（`src/js/storage.js`）、MV3 は取り込むリストの取得時（`offscreen/fetch-list.js`）。MV3 は最初に取得した本体で一度だけ判別し、`!#include` の先にも同じ環境を使う。
- **判別の規則:** 迷うときは uBlock Origin 向けとする。URL に `/extension/ublock/` を含むリストと、`!#if` に `ext_ublock` を使うリストは、uBlock Origin 版があるとみなす。それ以外は、`!#if adguard` の範囲を除いて各書式に固有の記法を数え、AdGuard の記法が 5 件以上で uBlock Origin の記法より多いときだけ AdGuard 向けとする。
- **理由とトレードオフ:** 両方の版を持つリストで、作られた先と違う版のフィルターを読まないようにするため。記法の数による推定なので、固有の記法が少ない AdGuard 向けリストは uBlock Origin 向けとして扱う。
