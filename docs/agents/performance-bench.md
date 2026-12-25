# 性能の比較

MV3 ビルドのあとに実行する。

```
bun tools/bench/bench.mjs --ext purgis=dist/build/PurgisLite.chromium [--ext ubol=<展開した uBO Lite>] --runs 3
```

- インストール済みの Chrome を画面なしで起動し、拡張機能なしとありで `tools/bench/sites.txt` のページを開いて、読み込み時間・CPU・転送量などを比べる。
- `--import <設定名>=<リストの URL>` を足すと、リストを取り込んだ状態で測れる。
- 結果は `dist/bench/<日時>/` の `summary.md`（中央値の表）と `results.json`（生データ）。
- 通信の揺れが大きいので、1回だけの結果で判断しない。
