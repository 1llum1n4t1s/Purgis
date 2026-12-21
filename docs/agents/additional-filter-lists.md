# Purgis 独自のフィルターリスト

一覧に出すリストのうち、上流の `assets/assets.json` に無いものを足す・変えるときの規則。一覧の見た目は [Filter list card](filter-list-card.md)、仕組みは [Shared UI architecture](../design/shared-ui-architecture.md) にある。

- **定義:** `src/js/shared/purgis-assets.js` の 1 か所に書く。両版とも選んだときにダウンロードする。
- **MV2 版:** このファイルを一覧に合流させる。`assets.json` は上流の更新で丸ごと置き換わるので、独自のリストを直接書かない。
- **MV3 版:** 「インポートしたリスト」として、標準のリストと同じ一覧に出す（`ruleset-manager.js`）。静的ルールセットにするとパッケージに同梱する再配布になるので、`platform/mv3/rulesets.json` には足さない。
- **片方の版で使えないリスト:** リストが MV3 版で自分を無効にする（`!#if !ext_ubol` など）場合は `mv3: false` を付け、その版の一覧に出さない。
- **既定:** 無効にし、`lang` は付けない。付けると、その言語の利用者に初回から有効になる。
- **解説:** 同じ変更で `listDesc_<キー>` の文言を足す。キーの作り方は [Filter list card](filter-list-card.md) にある。
