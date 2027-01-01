# Chrome ウェブストアの掲載情報

`webstore/` は Chrome ウェブストアの Purgis Lite の掲載文（日英）と画像。配信の CI は送らないので、手でストアに入力する。ストアの概要はパッケージの manifest（`_locales` の `extShortDesc`）から表示されるため、`store-listing.txt` の概要はその文と同じにする。MV3 版の権限やデータの扱いを変えたら、審査の申告が実装とずれないよう、`store-listing.txt` の権限の説明と [../privacy-policy.md](../privacy-policy.md)（英語版は `.en.md`）も合わせる。
