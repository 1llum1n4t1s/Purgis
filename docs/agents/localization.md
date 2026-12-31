# 文言と翻訳

文言を両版で1か所に書くための配置と、上流の翻訳の取り込み方。

- 両版で使う文言は `src/_locales`（`"dummy"` の直前）だけに置き、MV3 版も使うキーを `platform/mv3/shared-locale-keys.json` に足す。上流で両版のキー名だけが違う同じ文言は、`[ MV3 版のキー, src のキー ]` の組で書く。
- `platform/mv3/extension/_locales` には、MV3 版だけの文言と、版名など MV3 版で言い回しが違う文言だけを置く。ビルド時に `tools/mv3-locales.mjs` が合成し、共有キーが MV3 側にも残っているとビルドを止める。
- 上流の翻訳は `tools/import-crowdin.sh` で取り込む。丸ごと上書きすると Purgis の翻訳と版名が消えるため、無いキーだけを足す。`en` に無いキー（Purgis が使わない文言と、MV3 側では共有キー）は足さないので、上流の新しい文言は先に `en` へ足す。最後に走る `bun tools/mv3-locales.mjs prune` は、共有キーが MV3 側に残らないようにする念のための処理。
