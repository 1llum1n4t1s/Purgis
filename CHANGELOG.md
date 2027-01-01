# 未リリース

# 1.0.7 - 2027-01-02

- 両版: フィルターリストを多く有効にしているときに、ページを開く際の遅れを短縮。MV3 版では、ポップアップを閉じるためのデータを、対象になりうるページだけで読み込む
- MV3 版: 強さが「完全」のサイト（以前の設定が残っているか、サイトごとのモードの編集欄で指定したもの）で、読み込みに時間のかかるページの広告枠が、消えずに残ることがある不具合を修正
- MV3 版: サイトが勝手に開いたポップアップの行き先が、ブロック画面に切り替わるサイトだったとき、そのタブが閉じずに残ることがある不具合を修正。自分で開いた普通のタブ（新しいタブで開くリンク、中クリック、URL の入力）では、これまでどおりブロック画面を表示する
- MV2 版: 設定画面とポップアップの「クラウドストレージのサポートを有効にする」を廃止し、設定の共有を「同期」（複数の PC で設定を同期する）にまとめた。手動で預ける・取り込むボタンもなくなる。預けてあるデータが必要なときは、更新する前に取り込んでおく（預けたデータは更新後もブラウザーの同期ストレージに残り、「同期」と同じ約100KBの容量を使う）。共有を続けるには、PC ごとに「同期」をオンにする
- MV2 版: 設定画面とポップアップの「設定」タブを MV3 版と同じ「保護」「表示」「詳細」の並びに整理。細かい設定（動作・プライバシー・サイトごとのスイッチの既定値）は、設定画面の「詳細」に折りたたんだ
- MV2 版: 「カスタムアクセントカラー」と「ツールチップを無効にする」の設定、設定画面の「保護の状態」、バックアップ欄の使用容量と前回の日時の表示を廃止。変えていた人は、標準の色とツールチップの表示に戻る

# 1.0.6 - 2026-12-28

- 両版: 表示の拡大率が高い画面で、ポップアップなどのボタンの書体と文字の間隔が変わる不具合を修正

# 1.0.5 - 2026-12-28

- 両版: ページに差し込む処理のデータを小さくし、ページを開くときの遅れを短縮
- MV3 版: ポップアップをブロックするフィルターのうち、除外サイトの指定があるものが正しく働かず、対象のサイトを閉じなかったり、除外したサイトを閉じたりすることがある不具合を修正
- 両版: スクリプトレットの例外を `example.*` のように書いたとき、効かないことがある不具合を修正
- MV3 版: 取り込んだリストと自分のフィルターで、`domain=~a.com|~b.*` のように `.*` 付きと普通のサイト名を並べると、除外が逆に対象として扱われることがある不具合を修正

# 1.0.4 - 2026-12-27

- MV2 版: 同梱ライブラリを更新（CodeMirror 5.65.21、js-beautify 2.0.3、HSLuv 1.0.2）。Punycode.js は両版で 2.3.1 に更新
- 両版: ポップアップに、これまでのブロック数と節約したデータ量（1件あたりの平均から計算した目安）を表示。MV3 版は更新後から数え始め、集計のための権限（`declarativeNetRequestFeedback`）を追加。MV2 版は「統計」の中にあった数を移し、これまでの数を引き継ぐ
- MV3 版（Edge）: 開発者向けの画面で、フィルターリストのルールを読み込めない不具合を修正
- 両版: 検索欄や URL などの入力欄で、前後の空白（全角を含む）を取り除いて扱うように
- 両版: マイニング（仮想通貨の採掘）を防ぐフィルターリストが分かるように、EasyPrivacy・AdGuard – Ads（両版）と uBlock filters – Privacy（MV2 版）の説明に明記。フィルターリスト画面で「マイニング」と検索しても見つかる

# 1.0.3 - 2026-12-25

- 両版: 複数の PC で設定を同期する機能を追加。設定・フィルターリスト・自分のフィルター・サイト別の設定を、ブラウザーの同期機能で共有する（初期状態はオフ。設定画面の「同期」から PC ごとにオンにする）
- MV2 版: ポップアップやロガーで変えた URL のルールが保存されず、再起動すると消えることがある不具合を修正
- MV3 版: カスタムフィルターや開発者モードの編集中に、ほかの場所で同じ内容が変わると、未保存の編集が消える不具合を修正
- 両版: ポップアップを「このサイト」「フィルターリスト」「設定」のタブに分け、フィルターリストのオン・オフと主な設定の変更をポップアップからできるように
- MV2 版: 開いたままのフィルターリストのページが、ほかの場所で切り替えたリストを反映せず、次の適用で元に戻す不具合を修正
- MV3 版: フィルターリストの切り替えが重なったとき、先の変更が後の変更で失われることがある不具合を修正
- MV3 版: 拡張機能の短い説明（日本語・英語）を、負荷テストを重ねて高速にチューニングしていることを伝える文に変更
- 両版: `:has-text()` などの手続き型フィルターで、1つの要素に非表示と `:style()` の両方が当たったあと片方だけが外れても、外れたほうの見た目が残る不具合を修正（隠した要素が表示に戻らないことがあった）。MV2 版は、一度外れたスタイルが、別のフィルターが当たったときに戻る不具合も修正
- MV3 版: 取り込んだリストと自分のフィルターで、正しく働かない書き方を修正。`promo.jpg$domain=example.com` のようなファイル名をサイト名と取り違えて遮断しない、値なしの `removeparam` が何も消さない、差し替えの例外（`@@…$redirect=`）が無視される、の3点
- MV3 版: URL から追跡用のパラメーターを消すフィルター（`$removeparam=名前`）が、ほかの同種のフィルターと重なったときや、そのパラメーターが URL の先頭にあるときに働かないことがある不具合を修正。取り込んだリストと自分のフィルターでは、画像の URL からも消すように
- MV3 版: ブロック画面に、原因のフィルターとリスト名を表示。インポートしたリスト、ダウンロード型の追加リスト、自分のフィルターがページを止めたときも、ブラウザーのエラー画面ではなくブロック画面を表示し、理由の確認とブロックの解除ができるように（リストのフィルターのうち URL のパターンで書かれたものは、正規表現ルールの上限に空きがあるときだけ）
- MV2 版: ブロック画面で、原因のフィルターを「技術的な詳細」に畳まず、最初から表示

# 1.0.2 - 2026-12-24

- 両版: 同じ内容の処理と文言を1つにまとめ、一部の言語で、ブロック画面や「保存」「追加」などの訳を両版で統一。ソマリ語の誤った訳も修正
- 両版: `:matches-media()` だけを条件にした要素フィルター（`example.com##.ad:matches-media((min-width: 600px))` など）が効かない不具合を修正
- 両版: `:remove-class()` が、続けて並んだクラスの一部を消し残す不具合を修正
- MV2 版: 1つのフィルターに `:watch-attr()` を複数書くと、最後のものしか働かない不具合を修正
- MV3 版: フィルターの `:content()`（`<template>` の中身を対象にする条件）に対応。`:has()` などの中に書いた `:matches-path()` や `:watch-attr()` の監視が、フィルターの更新後も残る不具合も修正
- 両版: 引数の無い `:watch-attr()` が、ページに変化が無くても評価を繰り返して CPU を使い続ける不具合と、対象の要素を書かないフィルターがあると後ろの手続き型フィルターが効かなくなる不具合を修正
- MV3 版: 要素を選ぶツールと、カスタムフィルターを消すツールで、`:matches-media()` を含むフィルターの件数と強調が正しくない不具合を修正
- 両版: 要素を消すツールで、ページ側を操作したあとに Delete キーが効かない不具合を修正。MV3 版は、Esc キーでツールが閉じないことがある不具合と、別のツールに切り替えるとカスタムフィルターが外れたままになることがある不具合も修正
- MV3 版: フィルターリストの切り替えを速く。リストを多く有効にしていても、変わったルールとデータだけを入れ替え、リストを1つにまとめる処理も短縮
- MV3 版: ダウンロードできないリストが有効だと、ほかのリストを切り替えるたびに長く待たされる不具合を修正。応答の無いサーバーは15秒で打ち切り、約1時間後に再試行（リストを有効にし直すか「今すぐ更新」を押すと、すぐに再試行）
- MV3 版: 有効なのにダウンロードできず何も遮断していないリストがあるとき、その件数をフィルターリスト画面に表示
- MV3 版: 多くのリストの取り込みに60秒以上かかると、途中で打ち切られて反映されない不具合を修正。処理が進んでいる間は最長5分まで続ける
- MV3 版: リストの処理が時間切れなどで失敗したとき、何も知らせず古い内容のままになる不具合を修正し、エラーを表示
- MV3 版: 時計が大きく戻ると取り込みリストの自動更新が止まる不具合と、更新や復元と同時に行ったリストの追加・削除が失われることがある不具合を修正
- 両版: ページを開くたびに行う、スクリプトレット（ページ内で動く対策）の対象サイトの検索を高速化
- MV3 版: 設定のスイッチや強さの変更、自分のフィルターの保存、初期設定に戻す操作が失敗したとき、成功したように見える不具合を修正し、失敗を知らせる
- MV3 版: 上限を超えて適用しなかったルールの件数が、関係のないリストを切り替えると消える不具合と、エラーと件数が1行につながって読みにくい不具合を修正

# 1.0.1 - 2026-12-22

- MV3 版: 「既定に戻す」や復元で取り込みリストが消えたあと、ブラウザーを再起動すると全フィルターが無効になることがある不具合を修正。消したリストの非表示ルールが残る不具合と、ダウンロード型の追加リストが戻る不具合も修正
- MV3 版: 強さが「基本」や「なし」のサイトでも、スクリプトレット（ページ内で動く対策）が動くことがある不具合を修正
- MV3 版: 通信ブロックのルールがブラウザーの上限を超えると、自分のフィルターと取り込んだリストがまるごと効かなくなる不具合を修正。入る分だけ適用し、入らなかった件数を表示（同梱のリスト、開発者用のルール、自分のフィルターの順で優先）
- MV3 版: フィルターリストの検索欄に文字を入れると一覧が消える不具合を修正
- MV3 版: 別の版（MV2 版）のバックアップや壊れたファイルを復元して、設定が消えることがないように。復元の途中で失敗したときは知らせる
- MV3 版: 取り込みリストの更新に失敗したら知らせ、前の内容でブロックを続けて1時間後に取り直す。取り込めない URL やエラーページを受け取ったときも知らせ、保存済みの内容を上書きしない
- MV3 版: 開発者モードをオフにしたあとも開発者用ルールが残る、版の更新や管理者ポリシーの変更が取り込みリストに反映されない、一度の失敗のあと設定変更が反映されなくなる、といった不具合を修正
- 両版のフィルターリスト: 引用符などを含む URL のリストを取り込むと一覧が表示できなくなる不具合を修正。MV2 版の検索も解説文を対象にし、一致するものが無いことと検索を消すボタンを表示
- MV3 版: 対象外のページのポップアップで、電源ボタンを隠さず、使えないことを表示
- MV3 版: フィルターを更新・適用したあと、信頼済みサイトのタブに属さない通信（サイトのサービスワーカーなど）がまたブロックされることがある不具合を修正
- フィルターリスト一覧に、AdGuard の「追跡防止」（軽量版）、DurableNapkin の詐欺サイト対策、Dandelion Sprout の Annoyances、URL の追跡用パラメーターを除くリスト（MV2 版だけ。このリストは MV3 版では自分を無効にするため）を追加。MV2 版にだけあった AdGuard の Cookie 通知・ポップアップ・アプリバナー・その他の迷惑要素・ウィジェット・SNS、Phishing URL Blocklist、Fanboy の Anti-Facebook、Dan Pollock の hosts は MV3 版でも選べるように（どれも既定は無効）
- MV3 版: 正規表現のルールを持つリストをインポートしたリストとして有効にすると、ブラウザーの上限に当たって、インポートしたリストと自分のフィルターの通信ブロックがまるごと効かなくなる不具合を修正
- 両版のフィルターリスト: 有効なリストどうしで、片方の内容の半分以上がもう片方に含まれているとき、両方の行に黄色い印と「約 N% は『○○』にも含まれています」という説明を表示（リストの名前ではなく、中身のフィルターを比べて判定するので、利用者が追加したリストにも効く）。文言は英語と日本語のみ
- 両版のフィルターリスト: 解説が無かったリストに、何をフィルターするかを1行で書いた解説を追加（地域・言語の全リスト、Purgis が追加した日本向けなどのリスト、MV2 版のポップアップ・Cookie 通知・アノイアンス系など約70件）。これまで MV3 版だけにあった解説を MV2 版にも表示し、文言は共有にした。解説は英語と日本語のみで、ほかの言語は英語で表示
- MV3 版: フィルターリスト画面の見出しに「今すぐ更新」ボタンを追加。有効にしているダウンロード型のリスト（インポートしたリスト、もちフィルタなど標準の一覧に出る追加リスト）を、更新の期限を待たずにすぐ取り直す（有効なものが無いとき、更新中、リストをコンパイルできない環境では押せない・出ない）
- MV3 版: フィルターリストの「地域・言語」で、日本向けなどの追加リスト（もちフィルタなど）を有効にすると、一覧の一番下に移ってしまう不具合を修正（有効にしたあとも言語キーの順の位置に残る）。一覧を描き直したとき、あとから増えた項目も並び順の位置に入るように
- 両版の設定に「通知の許可ダイアログを表示しない」を追加（既定はオフ）。サイトが「通知を表示」の許可を求めるダイアログ（許可・ブロックのどちらも選べるもの）を出さないようにし、サイトには「回答なし」と見える（許可もブロックもしたことにならない）。すでに許可・ブロックしたサイトの動きは変えない。MV3 版は「最適」「完全」のサイトに効く。文言は英語・日本語のみで、ほかの言語は英語で表示
- MV3 版: 強さが「完全」のとき、要素の多いページで広告などの要素を探す処理が、ページの動きを長く止めないように短く区切って進めるように変更
- MV3 版: 「インポートしたリスト」の非表示ルールを、すべてのページに差し込むスクリプトではなく、標準のリストと同じホスト名ごとの保存領域に入れて、ページが必要な分だけ読むように変更（AdGuard の Cookie・ポップアップのリストなどを入れたときの読み込みの遅れを解消）。ユーザースクリプトを許可していなくても、インポートしたリストの非表示ルールが効くように
- MV3 版: 「インポートしたリスト」のスクリプトレットを、ホスト名だけを指すものと、すべてのページに必要なもの（ドメイン末尾 `.*`・正規表現・パスなど）に分けて登録し、すべてのページに差し込む分を小さく
- AdGuard 向けのリストと uBlock Origin 向けのリストを、中身（`#%#`・`#$#`・`##+js()` などの書き方）とリストの場所から見分けて、`!#if adguard` と `!#if ext_ublock` のうち、そのリストが作られたソフトのほうを読むように（両方の版を持つリストでは uBlock Origin 版を使う）
- フィルターリスト一覧に、日本向けの「AdGuard Japanese filter Plus」「もちフィルタ」「たまごフィルタ (mobile)」「豆腐フィルタ」「uB-filter-by-kdroidwin」と、AdGuard の「Ads」「Search Ads and Self-Promotion」を追加（どれも既定は無効）。選んだときにダウンロードする方式（MV3 版は、インポートしたリストと同じ仕組みで、標準のリストと同じ一覧に表示）。MV2 版では、上流の一覧が更新されても独自のリストが消えないように
- ダッシュボードのフィルターリスト一覧から、MV3 版の「未使用を隠す」と MV2 版のグループを畳むボタンを削除（MV3 版は常にすべて表示。MV2 版はグループごとの開閉に変更して下に記載）。「地域・言語」は両版とも言語キー（`jpn-1` の `jpn` など）の順に並べ、日本向けの追加リストも日本語の標準リストの隣に並ぶように変更
- MV3 版: 設定の「デフォルトのフィルタリングモード」と、ツールバーのポップアップの強さを「基本」と「最適」の2択にした。「完全」は選択肢から外し、すでに「完全」にしてある既定・サイトはそのまま動き、ポップアップでは「完全」のサイトに選択中の印を付けず、「このサイトは「完全」で動いています」と説明し、「最適」を押すと「最適」に切り替わる（サイトごとのモードの編集欄では「完全」を指定できる）
- MV3 版: ポップアップの電源ボタンの下に、このページでブロックした数を表示（ツールバーの件数表示がオンのときだけ。ブラウザーが持つタブごとのブロック数を読む）
- MV3 版: ポップアップに、選んでいる強さの説明、「最適」に必要な権限の予告（錠前の印と注記）、禁止ページでも状態とブロック数を残す表示、選択中を枠とチェックで示す表示を追加。矢印キーはフォーカス移動のみとし、Space・Enter で確定するように変更
- 両版で重複していた画面のコード（フィルターリスト画面のツリー組み立てと並べ替え、不具合報告フォーム、ポップアップの電源表示、バックアップ・復元・初期化のカード、信頼サイト／サイト別モードの行リスト、サイドバーの現在位置、ファイル保存）を共有部品（`src/js/shared/`）にまとめた。見た目と動作は変わらない。MV3 版のフィルターリスト一覧の同じグループ内は、リスト ID 順から名前順になった。MV2 版のフィルターリスト検索で、グループ名の代わりに関数の文字列が検索対象に混ざって全件に一致していた不具合を直した
- MV2 版: ポップアップを整理。サイト別の専門スイッチを閉じた開示にまとめ、ブロック数を常に表示、統計とルールの開閉を別のボタンに分け、スイッチの変更は既定で恒久保存に（キーボードコマンドも同じ）。ファイアウォールのセルをキーボードで操作でき、再描画してもフォーカスが別のホストに移らないように。`file://` のページが「対象外」になる問題と、対象外ページの表示を修正。電源ボタンに状態と名前を付与
- 両版のポップアップ: 長いサブドメインのときも登録ドメインを省略せず、道具の行の高さをそろえ、フォントサイズ設定に追従するように
- MV2 版: ダッシュボードの設定の先頭に「保護の状態」を追加し、フィルターリストのグループを開閉式にして一覧を短く（エンジン設定は「詳細」へ）。未保存の確認を専用のダイアログにし、「マイルール」は上級者向けの表示をオンにしたときだけ出すように。信頼するサイトに追加欄と「外す予定」の取り消しを追加し、サポートと情報のリンクを Purgis の配布先に変更
- MV3 版: ダッシュボードのフィルターリストにリストごとの説明を追加（検索の対象にも含む）。`ubol-tests` と件数行は開発者モードのときだけ表示。取り込みに失敗したときは本文を残して理由を表示し、復元の前に確認して、不正なファイルや途中の失敗を文で知らせるように。ページを閉じる直前の変更が保存されない不具合を修正。プライバシーポリシーのリンクは日本語表示のときに日本語版へ
- 両版のダッシュボード: 760px 以下のナビを1段の横スクロールにし、フォーカス枠が欠けないように。警告色をライト・ダークとも読める琥珀色に変更
- 両版のダッシュボード: フィルターリストの「地域・言語」で、利用者の言語向けのリストを先頭に並べるように（表示言語が最優先。残りは言語キーの順）
- MV3 版: 権限が足りず厳格ブロックをオンにできないとき、その理由を設定画面に表示するように。カスタムフィルターの編集で使えないホスト名やセレクターを元に戻したときも、その理由を行の下に表示
- 両版: 今回の画面の改善で増えた文言を、英語・日本語以外の全言語（68言語）に翻訳した。MV3 版のフィルターリストの最初のグループ名を MV2 版と同じ「uBlock Origin 標準」に統一し、MV2 版のフィルターリストに出る「自分のフィルター」「未分類」の見出しを追加
- MV2 版: バックアップの復元が途中で失敗しても、保存領域が消えたまま再起動しないことがなくなった。保存領域を消す前にバックアップの形式を確かめ、消した後で失敗したときは数秒後に再起動して、理由を画面に表示する
- MV2 版: ポップアップを電源オフにしたときは、ログだけ残して、要素の選択・要素を消す・報告を隠すように。縦スクロールバーが出ても、道具の行が4個で折り返さないように
- 設定の案内先: GitHub の Issue の案内を Purgis の Issues だけにした（フィルターリストの問題・サイトが壊れる問題も Purgis で受ける）

# 1.0.0 - 2026-12-19

- Purgis の最初の公開版。uBlock Origin 1.77 系をもとに、MV3 版（Purgis Lite）と MV2 版（Purgis）を同じ見た目・文言で提供
- 拡張機能の名前を uBlock Origin から Purgis（MV3 版は Purgis Lite）に変更し、専用のアイコンに置き換え
- ポップアップ・ダッシュボード・ブロック画面を両版共通の新しいデザイン（ティール基調、OS のライト／ダーク表示に追従）に変更
- ダッシュボードのページ切り替えを上部のタブから左のサイドバー（狭い画面では上部のバー）に移し、設定画面の項目をカードにまとめて、オン／オフの設定をスイッチで表示するように変更
- フィルターリスト画面のグループの開閉ボタンを、キーボードでも操作できるように
- ブロック画面に、ブロックの理由（載っているフィルターリスト名など）を分かりやすい1文で必ず表示するように
- ブロック画面の URL の詳細の開閉と、フィルターリスト・カスタムフィルターの削除などのアイコンを、キーボードでも操作できるように
- MV3 版の Chromium の最小対応バージョンを 128 に引き上げ
- MV3 版: ポップアップの強さ選択を矢印キー・Home・End で操作できるように
- MV3 版: 要素ピッカーのスライダーに1段ずつ動かす「−」「+」ボタンを追加
- MV3 版: カスタムフィルター画面で、空のホスト名入力行の下に余分な余白が出ないように
- MV3 版: ユーザースクリプトが後から許可されたときに登録し直すように
- MV3 版: 管理者が値を決めた設定（強さの既定値・ブロック数表示・厳格ブロック・ポップアップのブロック）を設定画面で変更できないように
- MV3 版: 「インポートしたリスト」や「フィルター作成サンドボックス」に、正規表現でサイトを指定した非表示ルールがあると、当てはまるサイトでそのルールも他のサイト別の非表示ルールも効かない問題を修正
- MV3 版: 設定画面に「サイトごとの設定」を追加し、モードを変えたサイトの一覧を見て「既定に戻す」で戻せるように
- MV3 版: 権限が許可されずモードを変えられなかったとき、その理由を設定画面とポップアップに表示するように
- MV3 版: 有効にできるフィルターリストの数が上限に達したとき、その理由を表示するように
- MV3 版: フィルターリストの各グループに、未使用のリストを件数つきで表示・非表示するボタンを追加
- MV3 版: 情報画面の変更履歴とソースコードのリンク先を Purgis のリポジトリに変更
- MV2 版: 管理者が決めた隠し設定が利用者の保存値で上書きされる問題を修正
- MV2 版: マイフィルターに追加した `badfilter` がすぐ反映されるように
- MV2 版: ポップアップのブロック判定に、ポップアップを開いた時点の元ページの URL を使うように
- MV2 版: Chromium でマイルールの並び順がずれる問題を修正
- MV2 版: テーマが「自動」のとき OS のライト／ダークの切り替えに追随するように
- MV2 版: 差分の無い更新でフィルターリストの更新済み表示が付く問題を修正し、更新中に消したリストを再取得するように
- MV2 版: アイコンのバッジを非表示にしていてもツールチップのブロック数を更新するように
- MV2 版: 大きなメディアのブロックをオフからオンに戻したとき、再び効くように
- MV2 版: フィルターリスト画面の「?」アイコンを押してもチェックボックスが切り替わらないように
- MV2 版: ロガー詳細欄の項目名の幅を広げた
- MV2 版: ポップアップのサイト別スイッチの名前を「ポップアップを止める」などの動作の形に変え、「要素を隠す」は要素を隠している間がオンになるように（以前の「整形フィルタリング」とはオン／オフの表示が逆）
- MV2 版: ポップアップのブロック数などの統計を既定では隠し、「さらに表示」で出すように
- MV2 版: 「信頼するサイト」に一覧表示を追加し、行ごとに「外す」で取り除けるように（「変更を適用」で確定。従来の編集欄は「テキストで編集」で開く）
- MV2 版: ブロック画面のフィルターの書式を「技術的な詳細」に折りたたむように
- MV2 版: 「マイフィルター」の名前を「カスタムフィルター」に変更
- Thunderbird 128 以降でメール画面にもツールバーボタンを表示

- [Add `zee-media-video` scriptlet](https://github.com/gorhill/uBlock/commit/0fd4494c7a)
- [Add new static filter class for long patterns](https://github.com/gorhill/uBlock/commit/60517b083b)
- [Do not replace `contentWindow` of cross-origin frames in `trusted-prevent-dom-bypass`](https://github.com/gorhill/uBlock/commit/7a4d125899) by @rigaz29 <https://github.com/rigaz29>
- [Handle frames nested in the inserted nodes in `trusted-prevent-dom-bypass`](https://github.com/gorhill/uBlock/commit/8e6674c2c1) by @rigaz29 <https://github.com/rigaz29>
- [Drop WASM support](https://github.com/gorhill/uBlock/commit/c94e50410b)
- [Improve `trusted-prevent-dom-bypass` scriptlet](https://github.com/gorhill/uBlock/commit/159ee0accd)
- [[security] Ensure usage of untainted BroadcastChannel.prototype.postMessage](https://github.com/gorhill/uBlock/commit/97889a5679)
- [Improve `trusted-replace-argument` scriptlet](https://github.com/gorhill/uBlock/commit/551e3cd834)
- [Dynamically import modules which may not be needed](https://github.com/gorhill/uBlock/commit/9224d3b163)
- [[picker] Do not use `self.crypto.raondomUUID()` for random attribute name](https://github.com/gorhill/uBlock/commit/fbdfcc8524)
- [Use Pi-hole version for "Phishing URL Blocklist"](https://github.com/gorhill/uBlock/commit/0dced17d5f)
- [Use Pi-hole version for "Online Malicious URL Blocklist"](https://github.com/gorhill/uBlock/commit/b39658cd91)
- [[firefox][perf] Do not serialize selfies saved to `storage.local`](https://github.com/gorhill/uBlock/commit/91f2b01437) by @steven-se <https://github.com/steven-se>
- [[perf] Only collect request headers where `requestheader=` filters can match](https://github.com/gorhill/uBlock/commit/d940598b88) by @dumbmoron <https://github.com/dumbmoron>
- [[css-tree] Update css-tree library to version 3.2.1 (from 2.2.1)](https://github.com/gorhill/uBlock/commit/386fff42e5)
- [[no-scripting] Increase block count when inline scripts are blocked](https://github.com/gorhill/uBlock/commit/dc97fe32a8)
- [Only own 1st-party allow rule can disable scriptlets](https://github.com/gorhill/uBlock/commit/96806cd126)
- [Use built-in methods to compute checksums](https://github.com/gorhill/uBlock/commit/586d9510b1)
- [Rewrite toolbar icon-related code](https://github.com/gorhill/uBlock/commit/d2f893efc0)
- [Add ability to create multiple instances of static network filtering engine](https://github.com/gorhill/uBlock/commit/8cb80e47ca)
- [[scriptlets] Fix packaging unused functions in generated content scripts](https://github.com/gorhill/uBlock/commit/3ca43cae85)
- [[diff updater] Terminate if worker is not responding](https://github.com/gorhill/uBlock/commit/a9f52eed1f)
- [Refactor network-related code](https://github.com/gorhill/uBlock/commit/045b643dd0)
- [[shims] Add `fundingchoices-reject.js` and `transcend-reject.js` resources](https://github.com/gorhill/uBlock/commit/32a67660da) by @ryanbr <https://github.com/ryanbr>
- [[chromium] Raise minimum supported version to 118](https://github.com/gorhill/uBlock/commit/161b187dc3)
- [Refactor messaging-related code](https://github.com/gorhill/uBlock/commit/88c8238bb6)
- [[picker] Improve pairing logic and ensure dependencies are present](https://github.com/gorhill/uBlock/commit/1d70d4a1c6)
- [Remove per-tab network request journaling](https://github.com/gorhill/uBlock/commit/080ecbd3d6)
- [Refactor contexts (tabs/frames) management](https://github.com/gorhill/uBlock/commit/0b5d131ea7)
- [[picker] Improve reliability of element picker launch](https://github.com/gorhill/uBlock/commit/73b2bb6e29)
- [[firefox] Set minimum version of Firefox to 128.0](https://github.com/gorhill/uBlock/commit/7abf6543c0)

----------

# 1.77.4

- [[picker] Fix element picker for older browser versions](https://github.com/gorhill/uBlock/commit/640660d5a4)

----------

# 1.77.2

- [[regression] Restore behavior of injecting content scripts at launch](https://github.com/gorhill/uBlock/commit/d793535453)
- [[regression] Use JSON.stringify() to eliminate undefined values](https://github.com/gorhill/uBlock/commit/75a94edb58)
- [[shim] Fix recursion in optimizely.js url-change wrapper](https://github.com/gorhill/uBlock/commit/72421a192f) by @ryanbr <https://github.com/ryanbr>

----------

# 1.77.0

- [[security] Disallow non-HTTP URLs in click2load resource](https://github.com/gorhill/uBlock/commit/5934db2a04)
- [Fix text color of code in `prevent-clipboard-write` scriptlet](https://github.com/gorhill/uBlock/commit/e1aa62030d)
- [[regression] Fix broken DOM inspector](https://github.com/gorhill/uBlock/commit/3028a92bdb)
- [Use `structuredClone(...)` instead of `JSON.parse(JSON.stringify(...))`](https://github.com/gorhill/uBlock/commit/2e7c2d4e52)
- [[shim] Add optimizely.js redirect resource](https://github.com/gorhill/uBlock/commit/e68e05cde0) by @ryanbr <https://github.com/ryanbr>

----------

# 1.76.6

- [[scriptlets] Add (back) support for path-based targets](https://github.com/gorhill/uBlock/commit/a23b117141)
- [[picker] Fix unpleasant flickering of mouse cursor in picking mode](https://github.com/gorhill/uBlock/commit/765c51daa1)
- [[security] Use shadow DOM when programmatically injecting scriptlets](https://github.com/gorhill/uBlock/commit/e743ee760f)
- [[security] Conceal DOM of overlay-based tools inside a shadow DOM](https://github.com/gorhill/uBlock/commit/1765528bec)

----------

# 1.76.4

- [[security] Address remaining reported security issues](https://github.com/gorhill/uBlock/commit/5466554104)
- [[generic cosmetic filtering] Fix extraneous function argument](https://github.com/gorhill/uBlock/commit/e8efba123b)
- [[filter parser] Non-leading tag names must be preceded by whitespace](https://github.com/gorhill/uBlock/commit/a63712e39c)
- [[security] Removed no longer used warOrigin/warSecret](https://github.com/gorhill/uBlock/commit/73ef1b23f7)

----------

# 1.76.2

- [[diff updater] Use canonical patch URL to prevent duplicate fetches](https://github.com/gorhill/uBlock/commit/736ef4d100)
- [[element picker] Increase delay before establishing communication](https://github.com/gorhill/uBlock/commit/f00b8ae693)
- [[firefox] Update fallback version extraction to 128](https://github.com/gorhill/uBlock/commit/3a0c64184d)
- [Improve `json-edit` scriptlet](https://github.com/gorhill/uBlock/commit/d4d6e75001)

----------

# 1.76.0

- [[security] "Universal XSS from website-driven element picker"](https://github.com/gorhill/uBlock/commit/cbb22a5eee)
- [Prevent `war:`-related filters for the time being](https://github.com/gorhill/uBlock/commit/150df125fd)
- [Validate about to be created filter in element picker](https://github.com/gorhill/uBlock/commit/b1f7d27c87)
- [Prevent re-entrancy with recursive operator in JSONPath](https://github.com/gorhill/uBlock/commit/b6fec9089f)
- [Improve `[trusted-]edit-inbound-object` scriptlet](https://github.com/gorhill/uBlock/commit/a20cfcebd8)
- [Add support for iso-8850-2 in response body filtering code](https://github.com/gorhill/uBlock/commit/ca7aa6c55f)
- [Improve `trusted-prevent-dom-bypass` scriptlet](https://github.com/gorhill/uBlock/commit/1492d7f979)
- [Improve `JSONPath`](https://github.com/gorhill/uBlock/commit/006dfc4da9)
- [Improve `googletagservices_gpt.js` shim](https://github.com/gorhill/uBlock/commit/f609ebc5e9)
- [Add `freestar_pubfig.js` shim](https://github.com/gorhill/uBlock/commit/341f23df9c)
- [Fix parsing of `permissions` filter option](https://github.com/gorhill/uBlock/commit/bb2e13b3c6)
- [Improve `googlesyndication_adsbygoogle.js` shim](https://github.com/gorhill/uBlock/commit/4dddc2adb0)
- [Use new `publicSuffix` API when available](https://github.com/gorhill/uBlock/commit/a67ea6acdd)
- [Add `trusted-edit-inbound-element` sriptlet](https://github.com/gorhill/uBlock/commit/1afbde2e7a)
- [Refactor scriptlet injection code](https://github.com/gorhill/uBlock/commit/9af8ef4c6b)
- [Improve jsonl-edit-fetch-response/jsonl-edit-xhr-response scriptlets](https://github.com/gorhill/uBlock/commit/42bcca027b)
- [Export "My filters" content as an array in JSON backup file](https://github.com/gorhill/uBlock/commit/80f5a99fe4)
- [Improve `prevent-clipboard-write` scriptlet](https://github.com/gorhill/uBlock/commit/e530864c46)

----------

# 1.75.4

- [Launch element picker only with a verified secret token](https://github.com/gorhill/uBlock/commit/9859477ebc)

----------

# 1.75.2

- [Avoid use of potentially tainted XHR methods in scriptlets](https://github.com/gorhill/uBlock/commit/9a083e7e54)

----------

# 1.75.0

- [Improve `remove-attr` scriptlet](https://github.com/gorhill/uBlock/commit/bd98bcace0)
- [Fix parsing of invalid regex-like domain in static extended filters](https://github.com/gorhill/uBlock/commit/bfbd7f609e)
- [Improve `remove-node-text`/`replace-node-text` scriptlets](https://github.com/gorhill/uBlock/commit/71faa0b23f)
- [Improve `prevent-clipboard-write` scriptlet](https://github.com/gorhill/uBlock/commit/457c510093)
- [Address multiple static filter parser issues](https://github.com/gorhill/uBlock/commit/3ab731942e)
- [Treat resources with data as redirectable](https://github.com/gorhill/uBlock/commit/c9eb5b276d)
- [Add `mpegdash-prune` scriptlet](https://github.com/gorhill/uBlock/commit/323b4ce279)
- [Improve `xmlPrune` scriptlet](https://github.com/gorhill/uBlock/commit/1235e4dd27)
- [Improve procedural operator `:matches-path()`](https://github.com/gorhill/uBlock/commit/43d3c74ce7)

----------

# 1.74.0

- [Fix possible injection of scriptlets requiring trust from non-trusted sources](https://github.com/gorhill/uBlock/commit/a46d5c8e75)
- [Import `google-ima-dai` shim from AdGuard shims](https://github.com/gorhill/uBlock/commit/933efff4dd)
- [Replace List-KR with filterslists-KO](https://github.com/gorhill/uBlock/commit/20d3c5b9d0)
- [Remove support for `cap_user_stylesheet`](https://github.com/gorhill/uBlock/commit/fb09b0947d)
- [Improve scriptlets framework](https://github.com/gorhill/uBlock/commit/57ade5f484)
- [Add `env_brave` preparser token](https://github.com/gorhill/uBlock/commit/0c56103a40) by @ryanbr <https://github.com/ryanbr>
- [Add set/unset/given cookie values](https://github.com/gorhill/uBlock/commit/a796fd7daf) by @ryanbr <https://github.com/ryanbr>
- [Add procedural operator `content(...)`, to lookup elements inside `template` tags](https://github.com/gorhill/uBlock/commit/25d413803d)
- [Improve `prevent-clipboard-write` scriptlet](https://github.com/gorhill/uBlock/commit/8a85e04907)
- [Improve `json-edit` scriptlet](https://github.com/gorhill/uBlock/commit/0fdbfdb2b5)
- [Revisit scriptlets' `getExtraArgs` implementation](https://github.com/gorhill/uBlock/commit/505fbc7a75)

----------

# 1.73.0

- [[logger] Preserve whitespace characters](https://github.com/gorhill/uBlock/commit/ef981d09b5)
- [Improve `proxy-apply` utility scriptlet](https://github.com/gorhill/uBlock/commit/be3bb05fce)
- [Improve `abort-current-script` scriptlet](https://github.com/gorhill/uBlock/commit/84e4bd7659)
- [Improve `prevent-addEventListener` scriptlet](https://github.com/gorhill/uBlock/commit/89fe40d73f)
- [Add shim for `piano-analytics.js`](https://github.com/gorhill/uBlock/commit/5dab3cbd24)
- [Improve `trusted-click-element` scriptlet](https://github.com/gorhill/uBlock/commit/bdd39fe606)
- [Add `prevent-clipboard-write` scriptlet](https://github.com/gorhill/uBlock/commit/735f61b8a4)
- [Improve `prevent-bab` scriptlet](https://github.com/gorhill/uBlock/commit/6772215c35)
- [[jsonpath] Increase RFC9535 compliance](https://github.com/gorhill/uBlock/commit/b123c23a4f)
- [Dot notation before bracket notation is not valid](https://github.com/gorhill/uBlock/commit/028ffdbea3)

----------

# 1.72.2

- [Add missing test against `null` object](https://github.com/gorhill/uBlock/commit/74e6c8fe3f)

----------

# 1.72.0

- [Fix broken rendering of final URL in strict-block page](https://github.com/gorhill/uBlock/commit/fe8ce9804c)
- [Fix potential exception in set-attribute scriptlet](https://github.com/gorhill/uBlock/commit/37fe5d9cbe)
- [Improve parsing/interpretation of consecutive `$$` in network filters](https://github.com/gorhill/uBlock/commit/347f9f7fda)
- [Improve `googlesyndication_adsbygoogle` shim](https://github.com/gorhill/uBlock/commit/f5be2bbed0)
- [Add `edit-object-on-[getter|setter]` scriptlets](https://github.com/gorhill/uBlock/commit/99e622831b)
- [JSONPath: Test presence/absence of property w/ quantifier extension](https://github.com/gorhill/uBlock/commit/b901692d57)
- [Prefix JSONPath queries with `v2:` to benefit increased rfc9535 conformance](https://github.com/gorhill/uBlock/commit/5d9ac5d0bf)
- [Add regex-based selectors to JSONPath](https://github.com/gorhill/uBlock/commit/cfc3b05c93)
- [Improve JSONPath; add `[trusted-]edit-element-object` scriptlets](https://github.com/gorhill/uBlock/commit/fdc1a4e743)
- [Improve JSONPath: add support for double quote for names](https://github.com/gorhill/uBlock/commit/fe45329032)
- [Add `edit-this-object`/`trusted-edit-this-object` scriptlets](https://github.com/gorhill/uBlock/commit/2695b9f7d6)
- [Minor improvement to `trusted-replace-argument` scriptlet](https://github.com/gorhill/uBlock/commit/da9287257d)
- [Fix test for header matching when using negated value](https://github.com/gorhill/uBlock/commit/09e46b744e)
- [Improve `trusted-click-element` scriptlet](https://github.com/gorhill/uBlock/commit/32a4d640fb)
    - <https://github.com/gorhill/uBlock/commit/aa028eacd0>
- [Improve `google-ima` shim](https://github.com/gorhill/uBlock/commit/9e5299e7f4)
- [Add ISO-8859-2 as alias of Windows-1250 in text encoder](https://github.com/gorhill/uBlock/commit/3f0c4e1110)

----------

# 1.71.0

- [Improve `freeze-element-property` scriptlet](https://github.com/gorhill/uBlock/commit/b91798c6f4)
- [Add support for network filter option `top=`](https://github.com/gorhill/uBlock/commit/aebc108e36)
- [Fix JS code extraction from web accessible resources](https://github.com/gorhill/uBlock/commit/a8bbd1a466)
- [Add `freeze-element-property` scriptlet](https://github.com/gorhill/uBlock/commit/05f01f6be4)
- [chromium][Categorize `.svg` resources as image type](https://github.com/gorhill/uBlock/commit/b862b73134)
- [Add `prevent-navigation` scriptlet](https://github.com/gorhill/uBlock/commit/60f57594bf)
- [Fix editor's autocomplete for first filter option](https://github.com/gorhill/uBlock/commit/ab8baaf833)
- [Add new filter option: `requestheader`](https://github.com/gorhill/uBlock/commit/e871d6e673)
- [Minor improvement of `trusted-create-html` scriptlet](https://github.com/gorhill/uBlock/commit/527939854d)

----------

# 1.70.0

- [Improve `json-edit`-related scriptlets](https://github.com/gorhill/uBlock/commit/98d3e9500a)
- [Improve `trusted-create-html` scriptlet](https://github.com/gorhill/uBlock/commit/baffd32dab)
- [Improve `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/2ce376cf1d)
- [Fix handling of `extraMatch` parameter in `trusted-click-element` scriptlet](https://github.com/gorhill/uBlock/commit/a8ad95394d)
- [Improve `generateContentFn` helper scriptlet](https://github.com/gorhill/uBlock/commit/7d95c58408)
- [Improve `prevent-xhr` scriptlet](https://github.com/gorhill/uBlock/commit/168394440c)
- [Improve `proxyApplyFn` helper scriptlet](https://github.com/gorhill/uBlock/commit/18a8fc7675)

----------

# 1.69.0

- [Add `adthrive` shim](https://github.com/gorhill/uBlock/commit/b8bf0bbab4)
- [Add `elem.shadowRoot` fallback in `getShadowRoot`](https://github.com/gorhill/uBlock/commit/c8b42ea819) by @antonok-edm <https://github.com/antonok-edm>
- [Fix merging of uncommitted filters](https://github.com/gorhill/uBlock/commit/c8004c4b02)
- [Improve `urlskip` implementation](https://github.com/gorhill/uBlock/commit/41ced43f03)
- [Improve `set-attr`/`trusted-set-attr` scriptlets](https://github.com/gorhill/uBlock/commit/3f3d4768b6)
- [Improve `trusted-create-html` scriptlet](https://github.com/gorhill/uBlock/commit/3c7eb3497d)
- [Add Anti-AI Suggestions list](https://github.com/gorhill/uBlock/commit/a0a7a99675) by @ryanbr <https://github.com/ryanbr>
- [Unescape unduly escaped `|` in regex-based domain options](https://github.com/gorhill/uBlock/commit/bb34a4b83b)
- [Mind id/class changes in generic cosmetic filtering surveyor](https://github.com/gorhill/uBlock/commit/c053361d30)
- [Fix `specifichide` option](https://github.com/gorhill/uBlock/commit/024019094f)
- [Improve `prevent-addEventListener` scriptlet](https://github.com/gorhill/uBlock/commit/1977196abe)
- [Add `nitropay_ads.js` shim](https://github.com/gorhill/uBlock/commit/6af8a457ed)
- [Improve scriptlets proxying `fetch`](https://github.com/gorhill/uBlock/commit/13612d1d29)
- [Improve google-ima shim](https://github.com/gorhill/uBlock/commit/3fc281adf1)
- [[firefox] [Change minimum required version to 115](https://github.com/gorhill/uBlock/commit/d5793b83f2)
- [Fix regression in `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/be78200c2f)
- [Add `prevent-dialog` scriptlet](https://github.com/gorhill/uBlock/commit/fd12d01928)

----------

# 1.68.0

- [Improve `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/b46572e938)
- [Fix regression in `trusted-replace-argument` scriptlet](https://github.com/gorhill/uBlock/commit/2e509d42fc)
- [Add web-accessible resource for sensors analytics](https://github.com/gorhill/uBlock/commit/cd0f5be12c)
- [Fix custom prefixes unduly assigning trust to external lists](https://github.com/gorhill/uBlock/commit/b5f74456a4)
- [Improve `m3u-prune` scriptlet](https://github.com/gorhill/uBlock/commit/53d60ac36c)
- [Improve `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/60e15cb6e1)
- [Fix regex-matching in `JSONPath`](https://github.com/gorhill/uBlock/commit/8491e9c476)
- [Ignore negated request types when validating `redirect` option](https://github.com/gorhill/uBlock/commit/50e898b847)

----------

# 1.67.0

- [Improve `href-sanitizer` scriptlet](https://github.com/gorhill/uBlock/commit/a43d1d8c42)
- [Fix `editInboundObjectFn` utility scriptlet](https://github.com/gorhill/uBlock/commit/d376adaae8)
- [Improve `trusted-replace-argument` scriptlet](https://github.com/gorhill/uBlock/commit/52bc354bce)
- [Add ability to test against regex in JSONPath expressions](https://github.com/gorhill/uBlock/commit/f36d2b8496)
- [Improve `proxy-apply` utility scriptlet](https://github.com/gorhill/uBlock/commit/dd4f764920)
- [Fix `removeparam` for multiple query parameters with same name](https://github.com/gorhill/uBlock/commit/3e5ea3b03f)
- [Improve `trusted-click-element` scriptlet](https://github.com/gorhill/uBlock/commit/9aa91ba111)
- [Improve `google-ima` shim](https://github.com/gorhill/uBlock/commit/8de47f250d)
- [Add back a uBO-specific version of "CERT.PL's Warning List"](https://github.com/gorhill/uBlock/commit/87dddb7d78)

----------

# 1.66.4

- [Fix potential  infinite loop when scanning for `$` anchor](https://github.com/gorhill/uBlock/commit/889c0eb208)
- [Allow generic exception for `replace=` option](https://github.com/gorhill/uBlock/commit/52dba4116e)

----------

# 1.66.2

- [Fix version snafu](https://github.com/gorhill/uBlock/commit/50cb780107)

----------

# 1.66.0

- [Improve `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/d2bce26e7d)
- [Add support to strict-block from `ipaddress=` option](https://github.com/gorhill/uBlock/commit/6327aae56c)
- [Improve rendering with high-contrast theme](https://github.com/gorhill/uBlock/commit/5d7e5ee3a0) (fix suggested by @emv33)
- [Fix undue fetch from remote server at first install](https://github.com/gorhill/uBlock/commit/9327e19233)
- [Improve compatibility of `uritransform=` with DNR syntax](https://github.com/gorhill/uBlock/commit/aaf35d9d71)
- [Allow usage of `csp=`/`permissions=` with resource type object](https://github.com/gorhill/uBlock/commit/07e9f805bb)
- [JSONPath: Add ability to select root node for appending/modifying](https://github.com/gorhill/uBlock/commit/faff035203)
- [JSONPath: Add ability to substitute a pattern within a string value](https://github.com/gorhill/uBlock/commit/38ca6d41ff)
- [Remove "CERT.PL's Warning List" from stock lists](https://github.com/gorhill/uBlock/commit/e713e133eb)
- [Fix incorrect CNAME-related test in advanced settings](https://github.com/gorhill/uBlock/commit/171ddd3e06)
- [Remove "AdGuard Tracking Protection"from stock list](https://github.com/gorhill/uBlock/commit/14a9572c86)
- [Add filter list for experimental filters](https://github.com/gorhill/uBlock/commit/d88814bc12)
- [Improve `fingerprint2.js` shim](https://github.com/gorhill/uBlock/commit/7d9317bb17)
- [Make `google-ima` a valid injectable scriptlet](https://github.com/gorhill/uBlock/commit/47cbb43a0e)
- [Improve `abort-current-script` scriptlet](https://github.com/gorhill/uBlock/commit/fef50e59f2)
- [Fix potential exception in procedural operator `:matches-attr`](https://github.com/gorhill/uBlock/commit/e07e7bbd09)
- [Improve reporting of `reason` option in strict-blocked pages](https://github.com/gorhill/uBlock/commit/b7510eee61)
- [Improve `prevent-innerHTML` scriptlet](https://github.com/gorhill/uBlock/commit/b0396029bd)

----------

# 1.65.0

## Fixes / changes

- [Reset `important` option flag at `header` evaluation time](https://github.com/gorhill/uBlock/commit/66b68b4442)
- [Fix broken reverse lookup of filter lists](https://github.com/gorhill/uBlock/commit/527b4a201f)
- [Add `[trusted-]edit-inbound-object` scriptlets](https://github.com/gorhill/uBlock/commit/6e466cf945)
- [Improve `remove-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/0a8ea58bb7)
- [Add `json-edit`-related scriptlets](https://github.com/gorhill/uBlock/commit/87e0434c90)
- [Improve `trusted-set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/3a2bb62519)
- [Force cache bypass reload when no-scripting switch is toggled](https://github.com/gorhill/uBlock/commit/4affe343dd)
- [Improve `jsonl[...]` suite of scriptlets](https://github.com/gorhill/uBlock/commit/ed9999efd6)
- [Add support for network filter option `message`](https://github.com/gorhill/uBlock/commit/d8298bb067)
    - [Complete support for reporing strict-block messages](https://github.com/gorhill/uBlock/commit/253ef7ade3)
- [Make `header=` syntax compatible with DNR rules](https://github.com/gorhill/uBlock/commit/408b538e75)
- [Counter CodeMirror's `pointer-events: none` on scrollbars](https://github.com/gorhill/uBlock/commit/c44f043ed3)
- [Fix element picker issue with explicit dark theme](https://github.com/gorhill/uBlock/commit/0130fdf4a1)

----------

# 1.64.0

## Fixes / changes

- [Use custom blank page for embedded iframe in dashboard](https://github.com/gorhill/uBlock/commit/8cd6212867)
- [Use `color-scheme` `meta` tag, as suggested](https://github.com/gorhill/uBlock/commit/5c029b3532)
- [Bring zapper look in line with uBO Lite's zapper](https://github.com/gorhill/uBlock/commit/3f59f94b60)
- [Ignore `start_page` transition for popup-blocking purpose](https://github.com/gorhill/uBlock/commit/0243a141a7)
- [Exclude `chrome:` as valid openers for popup candidates](https://github.com/gorhill/uBlock/commit/59f4aca010)
- [Fetch diff patches from "reliable" servers only](https://github.com/gorhill/uBlock/commit/8b964a8c54)
- [Add `trusted-create-html` scriptlet](https://github.com/gorhill/uBlock/commit/20dd606504)
- [Mind potential race condition when dynamically registering scriptlets](https://github.com/gorhill/uBlock/commit/15e832da8a)
- [Fix undue unchecking of setting in "My filters"](https://github.com/gorhill/uBlock/commit/2bb6999e3f)
- [Add path support as target option in static extended filtering](https://github.com/gorhill/uBlock/commit/8b696a691a)
- [Add `trusted-prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/4ce26b63ff)
- [Code viewer shouldn't be maximizable](https://github.com/gorhill/uBlock/commit/97e740bd2c)
- [Add `json-edit` suite of scriptlets; extend `replace=` option](https://github.com/gorhill/uBlock/commit/b18daa53aa)
- [Improve `trusted-prevent-dom-bypass` scriptlet](https://github.com/gorhill/uBlock/commit/68a256bdde)
- [Add `jsonl-prune-xhr-response`/`jsonl-prune-fetch-response` scriptlets](https://github.com/gorhill/uBlock/commit/95a3be9d56)
- [Improve `[json-prune|trusted-replace]-fetch-response` scriptlets](https://github.com/gorhill/uBlock/commit/88fa550a96)

----------

# 1.63.2

## Fixes / changes

- [Fix TypedArray overflow](https://github.com/gorhill/uBlock/commit/76b80baaea)
- [Add prevent-innerHTML scriptlet](https://github.com/gorhill/uBlock/commit/fe744816f1)

----------

# 1.63.0

## Fixes / changes

- [Improve `prevent-set[Timeout|Interval]` scriptlets](https://github.com/gorhill/uBlock/commit/d36ea89a02)
- [Add quit button to element zapper mode](https://github.com/gorhill/uBlock/commit/4aebdbb0a9)
- [Improve `trusted-override-element-method` scriptlet](https://github.com/gorhill/uBlock/commit/9e946ce0c3)
- [Disable obsolete cache-control workaround for Firefox](https://github.com/gorhill/uBlock/commit/34cea70924)
- [Improve `overlay-buster` scriptlet](https://github.com/gorhill/uBlock/commit/fc231998b9)
- [Add ability to inject scriptlets according to origin of ancestor contexts](https://github.com/gorhill/uBlock/commit/a483f7955f)
- [Fix range parser in prevent-setTimeout scriptlet](https://github.com/gorhill/uBlock/commit/e636c32f2a)
- [Add filter option synonyms for `strict1p`/`strict3p`](https://github.com/gorhill/uBlock/commit/34df044808)
- [Increase URL buffer size to 8192 (from 2048)](https://github.com/gorhill/uBlock/commit/36404543e4)
- [Use onmessage/postMessage instead of BroadcastChannel in diff updater](https://github.com/gorhill/uBlock/commit/ea8853cda3)
- [Improve `disable-newtab-links` scriptlet](https://github.com/gorhill/uBlock/commit/d41989e62a)
- [Improve `prevent-addEventListener` scriptlet](https://github.com/gorhill/uBlock/commit/9c26a07b53)
- [Fix reverse lookup of `##^responseheader(...)` filters](https://github.com/gorhill/uBlock/commit/5921e50e03)
- [Improve `evaldata-prune` scriptlet](https://github.com/gorhill/uBlock/commit/9bb1a2baaf)
- [Comply with Mozilla's "User Consent and Control"](https://github.com/gorhill/uBlock/commit/344539d793)
- [Improve `noeval-if` scriptlet](https://github.com/gorhill/uBlock/commit/0df7faffac)
- [Add "closed","next", "mandatory", "agree/disagree" values to `set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/35a47d674b) by @ryanbr <https://github.com/ryanbr>
- [Add `decline` value to `set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/4b12247da1)
- [Improve `abort-on-stack-trace` scriptlet](https://github.com/gorhill/uBlock/commit/b617926c1c)
- [Improve `href-sanitizer` scriptlet](https://github.com/gorhill/uBlock/commit/551c6bc6eb)

----------

# 1.62.0

## Fixes / changes

- [Fix deserialization of ArrayBuffer shared by multiple TypedArrays](https://github.com/gorhill/uBlock/commit/c92a518218)
- [Improve `trusted-suppress-native-method` scriptlet](https://github.com/gorhill/uBlock/commit/cb6c11ab6f)
- [Improve `urlskip=` filter option](https://github.com/gorhill/uBlock/commit/a7aa755f18)
- [Improve `parse-properties-to-match` scriptlet helper](https://github.com/gorhill/uBlock/commit/7494eaf621)
- [Improve `href-sanitizer` scriptlet](https://github.com/gorhill/uBlock/commit/9bf8d53ebe)
- [Improve quote usage in filter options and scriptlets](https://github.com/gorhill/uBlock/commit/8ba71f09d7)
- [Improve `trusted-suppress-native-method` scriptlet](https://github.com/gorhill/uBlock/commit/7ed3470844)
- [Improve `trusted-replace-argument` scriptlet](https://github.com/gorhill/uBlock/commit/3417fe3d5d)
- [Block media elements unconditionally when max size is set to 0](https://github.com/gorhill/uBlock/commit/36db7f8327)
    - Regression from <https://github.com/gorhill/uBlock/commit/73ce4e6bcf>
- [Visually separate scriptlet parameters in active line](https://github.com/gorhill/uBlock/commit/076e9fa73e)
- [Mitigate potentially delayed execution of scriptlets in Firefox](https://github.com/gorhill/uBlock/commit/b1a00145bd)
- [Improve `prevent-setTimeout`/`prevent-setInterval` scriptlets](https://github.com/gorhill/uBlock/commit/3b7fa79a68)
- [Improve `trusted-replace-argument` scriptlet](https://github.com/gorhill/uBlock/commit/adced29b5b)
- [Add `-safebase64` directive to `urlskip=` option](https://github.com/gorhill/uBlock/commit/bcc058eba7)
- [Improve `urlskip=` filter option](https://github.com/gorhill/uBlock/commit/77ed83ff2f)
- [Improve `spoof-css` scriptlet](https://github.com/gorhill/uBlock/commit/5f5e3d730f)
- [Improve `trusted-set-attr` scriptlet](https://github.com/gorhill/uBlock/commit/c8174d6032)
- [Add support for EasyList `{ remove: true }` cosmetic filter syntax](https://github.com/gorhill/uBlock/commit/ff5fc61753)
- [Keep moving related scriptlets into separate files](https://github.com/gorhill/uBlock/commit/e5a088738d)
- [Improve `prevent-xhr` scriptlet](https://github.com/gorhill/uBlock/commit/ce4908b341)
- [Improve `trusted-suppress-native-method` scriptlet](https://github.com/gorhill/uBlock/commit/41616df866)
- [Improve `set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/e613282698)

----------

# 1.61.2

## Fixes / changes

- [Better handle unexpected conditions when deserializing](https://github.com/gorhill/uBlock/commit/4c299bfca9)
- [Fix potential infinite async loop](https://github.com/gorhill/uBlock/commit/335d947c10) (issue found by [@Rob--W](https://github.com/Rob--W))

----------

# 1.61.0

## Fixes / changes

- [Improve `prevent-refresh` scriptlet](https://github.com/gorhill/uBlock/commit/8884f259c1)
- [Improve `googlesyndication_adsbygoogle.js` scriptlet](https://github.com/gorhill/uBlock/commit/f645e8f0d2)
- [Offer ability to skip redirects in strict-blocked page](https://github.com/gorhill/uBlock/commit/20b54185fa)
- [Add `-blocked` directive to `urlskip=` option](https://github.com/gorhill/uBlock/commit/d04dc4c767)
- [Add `trusted-set-attr` scriptlet](https://github.com/gorhill/uBlock/commit/11ca4a3923)
- [Remove `64:ff9b:` as private network block](https://github.com/gorhill/uBlock/commit/2621c908c3)
- [Ensure `urlskip=` redirects only to `https:`](https://github.com/gorhill/uBlock/commit/32f27c5131)
- [Add support to `urlskip=` media resources](https://github.com/gorhill/uBlock/commit/ce9fc5dc14)
- [Add `-uricomponent` to `urlskip=` option](https://github.com/gorhill/uBlock/commit/01eebffc1f)
- [Add `forbidden`/`forever` as safe cookie values](https://github.com/gorhill/uBlock/commit/4d982d9972) by @ryanbr <https://github.com/ryanbr>
- [Add regex extraction transformation step to `urlskip=` option](https://github.com/gorhill/uBlock/commit/c86ed5287b)
- [Improve `prevent-window-open` scriptlet](https://github.com/gorhill/uBlock/commit/85877b12ed)
- [Add support to parse Adguard's `[$domain=/.../]` regex-based modifier](https://github.com/gorhill/uBlock/commit/58bfe4c846)
- [Validate result type of XPath expressions](https://github.com/gorhill/uBlock/commit/c746633693)
- [Fix npm test suite](https://github.com/gorhill/uBlock/commit/818cb2d801)
- [Add ability to lookup parameter name in `urlskip=`](https://github.com/gorhill/uBlock/commit/64b2086ba4)
- [Mind that BroadcastChannel contructor can throw in Firefox](https://github.com/gorhill/uBlock/commit/6d2b3375f8)
- [Add `trusted-override-element-method` scriptlet](https://github.com/gorhill/uBlock/commit/95b0ce5e3a)
- [Add `trusted-prevent-dom-bypass` scriptlet](https://github.com/gorhill/uBlock/commit/1abc864742)
- [Improve `prevent-xhr` scriptlet; add `trusted-prevent-xhr` scriptlet](https://github.com/gorhill/uBlock/commit/fe49ced2ac)
- [Skip dns resolution when requests are proxied through http](https://github.com/gorhill/uBlock/commit/4305bfbdb1)
- [Blocking large media elements also prevents autoplay, regardless of size](https://github.com/gorhill/uBlock/commit/73ce4e6bcf)
- [Do not discard `!#else` block for unknown preprocessor tokens](https://github.com/gorhill/uBlock/commit/6cac645830)
- [Add ability to decode base64 in `urlskip=`](https://github.com/gorhill/uBlock/commit/e81e70937f)
- [Fix images not properly downloading on click](https://github.com/gorhill/uBlock/commit/aec0bd39e3)

----------

# 1.60.0

## Fixes / changes

- [Add advanced setting `dnsResolveEnabled`](https://github.com/gorhill/uBlock/commit/760b2ffce6)
- [Fix contextual menu quirks](https://github.com/gorhill/uBlock/commit/0a6dc47a72)
- [Fix exception thrown in `spoof-css` in Firefox](https://github.com/gorhill/uBlock/commit/11c3a16036)
- [Throttle down repeated scriptlet logging information](https://github.com/gorhill/uBlock/commit/e8f6f3ddff)
- [Improve scriptlet helper `proxy-apply`](https://github.com/gorhill/uBlock/commit/547fae4842)
- [Add an entry in _Report_ page for badware/phishing category](https://github.com/gorhill/uBlock/commit/e18a3707c7)
- [New static network filter option `urlskip=`](https://github.com/gorhill/uBlock/commit/266ec4894b)
- [Rewrite cname uncloaking code to account for new `ipaddress=` option](https://github.com/gorhill/uBlock/commit/6acf97bf51)
- [Avoid using dns.resolve() for proxied DNS resolution](https://github.com/gorhill/uBlock/commit/d5f14ffa32)
- [Add support for `lan`/`loopback` values to `ipaddress=` option](https://github.com/gorhill/uBlock/commit/030d7334e4)
- [New static network filter option `ipaddress=`](https://github.com/gorhill/uBlock/commit/c6dedd253f)
- [Add ability to quote static network option values](https://github.com/gorhill/uBlock/commit/20115697e5)
- [Improve `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/e8202af11d)
- [Apply CSP/PP injections to `object` resources](https://github.com/gorhill/uBlock/commit/89f02098fd)
- [Improve `xml-prune` scriptlet](https://github.com/gorhill/uBlock/commit/c8307f58a3)
- [Add support for `application/dash+xml` in `replace=` option](https://github.com/gorhill/uBlock/commit/91125d29cf)
- [Add ability to directly evaluate static network filtering engine](https://github.com/gorhill/uBlock/commit/b7ed3b45ed)
- [Fix `prevent-window-open` for when logger is open](https://github.com/gorhill/uBlock/commit/f552f655cb)
- [Improve `prevent-window-open` scriptlet](https://github.com/gorhill/uBlock/commit/7f11d6216e)
- [Improve `validate-constant` scriptlet helper](https://github.com/gorhill/uBlock/commit/ae5dc6299e)
- [Improve `trusted-replace-outbound-text` scriptlet](https://github.com/gorhill/uBlock/commit/0dcb985601)
- [Improve `prevent-xhr` scriptlet](https://github.com/gorhill/uBlock/commit/3a249f395c)
- [Add noop resources for redirect purpose](https://github.com/gorhill/uBlock/commit/59a9a43a83)
- [Use helper function to lookup safe cookie values](https://github.com/gorhill/uBlock/commit/79e10323ad)
- [Add `checked`/`unchecked` to `set-cookie`](https://github.com/gorhill/uBlock/commit/3e2171f550) by @ryanbr <https://github.com/ryanbr>
- [Add `allowed`/`denied` to `set-local-storage-item`](https://github.com/gorhill/uBlock/commit/41c2258f91) by @ryanbr <https://github.com/ryanbr>
- [Fix plain exceptions not overriding block filters using `header=` option](https://github.com/gorhill/uBlock/commit/1cb660b94e)
- [Improve various scriptlets](https://github.com/gorhill/uBlock/commit/56dfdd2568)
- [Improve `href-sanitizer` scriptlet](https://github.com/gorhill/uBlock/commit/db3dc69bcc)
- [Improve `remove-attr.js` scriptlet](https://github.com/gorhill/uBlock/commit/fb037e97d0)
- [Improve `trusted-replace-node-text` scriptlet](https://github.com/gorhill/uBlock/commit/4f0d1301ab)

----------

# 1.59.0

## Fixes / changes

- [Improve `href-sanitizer` scriptlet](https://github.com/gorhill/uBlock/commit/84be9cde6d)
- [Improve `trusted-replace-node-text` scriptlet](https://github.com/gorhill/uBlock/commit/8afd9e233d)
- [Improve `set-constant` scriptlet](https://github.com/gorhill/uBlock/commit/77feb25c4d)
- [Improve `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/e785b99338)
- [Improve `href-sanitizer` scriptlet](https://github.com/gorhill/uBlock/commit/66e3a1ad47)
- [Fix CSP/PP header injection in non-document resources](https://github.com/gorhill/uBlock/commit/c90f4933df)
- [Add `trusted-suppress-native-method` scriptlet](https://github.com/gorhill/uBlock/commit/97d11c03c2)
- [Add support for `$currentISODate$` in `trusted-set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/a3576ea651)
- [Add `essential` and `nonessential` to set-cookie](https://github.com/gorhill/uBlock/commit/37d31a82d8) by @ryanbr <https://github.com/ryanbr>
- [Fix distance calculation in picker](https://github.com/gorhill/uBlock/commit/9569969b55)
- [Fix bad serialization of Date objects](https://github.com/gorhill/uBlock/commit/c154aaa69c)
- [Fix race condition when loading redirect/scriptlet resources](https://github.com/gorhill/uBlock/commit/896737d098)
- [Improve logging in `prevent-addEventListener` scriptlet](https://github.com/gorhill/uBlock/commit/8eb3b19c69)
- [Add `:matches-prop()` pseudo CSS operator](https://github.com/gorhill/uBlock/commit/aca7674bac)
- [Improve `set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/b4d8750f44)
- [Improve `trusted-replace-node-text` scriptlet](https://github.com/gorhill/uBlock/commit/cb0f65e035)
- [Improve `trusted-replace-(fetch|xhr)-response` scriptlets](https://github.com/gorhill/uBlock/commit/9072772f61)
- [Improve `prevent-addEventListener` scriptlet](https://github.com/gorhill/uBlock/commit/91ee5bdeae)
- [Add `isodate` as available placeholder for auto-comment](https://github.com/gorhill/uBlock/commit/d5208ee5dd)
- [Improve `trusted-replace-outbound-text` scriptlet](https://github.com/gorhill/uBlock/commit/fa6740a059)
- [Classify generic cosmetic filters with comma as highly generic](https://github.com/gorhill/uBlock/commit/8f81833efc)
- [Raise max buffer size for response body filtering](https://github.com/gorhill/uBlock/commit/82a3992896)
- [Trim end of class tokens in generic cosmetic filtering's surveyor](https://github.com/gorhill/uBlock/commit/8ea1bac80b)
- [Improve `trusted-set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/0e1e4b82c5)

----------

# 1.58.0

## Fixes / changes

- [Fallback to `requestAnimationFrame` when `requestIdleCallback` is not available](https://github.com/gorhill/uBlock/commit/59ffc96e89)
- [Improve `trusted-click-element` scriptlet](https://github.com/gorhill/uBlock/commit/ee67cd6284)
- [Replace EasyDutch with AdGuard Dutch](https://github.com/gorhill/uBlock/commit/ca7d2ad61d)
- [Add checksum validation when loading trie buffers in selfie](https://github.com/gorhill/uBlock/commit/0e6d607484)
- [Catch exceptions in API calls for the sake of old Chromium versions](https://github.com/gorhill/uBlock/commit/bb479b0a66)
- [Add `accept`/`reject` to `set-local-storage-item`](https://github.com/gorhill/uBlock/commit/363ad6795c) by @ryanbr <https://github.com/ryanbr>
- [Use raw string for regex patterns in python scripts](https://github.com/gorhill/uBlock/commit/923452b788)
- [Improve `noeval-if` scriptlet](https://github.com/gorhill/uBlock/commit/4d8ee35ef7)
- [Improve `trusted-set-local-storage-item` scriptlet](https://github.com/gorhill/uBlock/commit/2ccc3135c1)
- [Fix potential corruption when reading serialized data](https://github.com/gorhill/uBlock/commit/c098eb8625)
- [Improve `remove-[attr|class]` scriptlets](https://github.com/gorhill/uBlock/commit/91dfcbef2a)
- [Improve dashboard layout at high zoom factor](https://github.com/gorhill/uBlock/commit/6152f5269e)
- [Add a console pane to the logger](https://github.com/gorhill/uBlock/commit/3b4f02db21)
- [Improve `spoof-css` scriptlet](https://github.com/gorhill/uBlock/commit/277e90a4a7)
- [Fix bad date computation in auto-comment feature](https://github.com/gorhill/uBlock/commit/a5f6c35bb0)
- [Fix regression breaking import of `file://` lists](https://github.com/gorhill/uBlock/commit/c223a8cd39)
- [Add `trusted-replace-outbound-text` scriptlet](https://github.com/gorhill/uBlock/commit/21e1ee30ee)
- [Improve `[trusted-]set-cookie` scriptlets](https://github.com/gorhill/uBlock/commit/49ff7cffb1)

----------

# 1.57.2

## Fixes / changes

- [Fix stray lists in redesigned cache storage](https://github.com/gorhill/uBlock/commit/defd68ef7d)

----------

# 1.57.0

## Fixes / changes

- [Do not block large media resources when loaded as top-level document](https://github.com/gorhill/uBlock/commit/3919a16bb8)
- [Properly manage cache storage regarding managed user filters](https://github.com/gorhill/uBlock/commit/90ab1a76ab)
- [Improve `[trusted-]set-cookie` scriptlets](https://github.com/gorhill/uBlock/commit/11a48561e0)
- [Fixed Belgian and Nepali flags for Windows Chromium users](https://github.com/gorhill/uBlock/commit/499c80bd8a) by @DandelionSprout <https://github.com/DandelionSprout>
- [Mind that `tabs.sendMessage` can throw](https://github.com/gorhill/uBlock/commit/3f7374c1f1)
- [Improve `set-cookie` scriptlet](https://github.com/gorhill/uBlock/commit/9146134874)
- [Append wildcard character only when filter starts & ends with `/`](https://github.com/gorhill/uBlock/commit/1cb190e102)
- [Fix failure to create popup logger window sometimes](https://github.com/gorhill/uBlock/commit/c8762945d9)
- [Improve json-prune-related scriptlets](https://github.com/gorhill/uBlock/commit/e7a0f8c781)
- [Support maximizing editor to viewport size](https://github.com/gorhill/uBlock/commit/664dd95700)
- [Add advanced setting to force popup panel orientation](https://github.com/gorhill/uBlock/commit/0d77ccded7)
- [Add checkboxes to "My filters" pane](https://github.com/gorhill/uBlock/commit/46ea5519c1)
- [Assume UTF-8 when no encoding can be looked up](https://github.com/gorhill/uBlock/commit/63acdcbdeb)
- [Fix issue with "My filters" pane on mobile](https://github.com/gorhill/uBlock/commit/24d94e559d)
- [Support aborting "Pick" mode in element picker](https://github.com/gorhill/uBlock/commit/a557f62112)
- [Remove sections with no lists in "Filter lists" pane](https://github.com/gorhill/uBlock/commit/0f4e50db07)
- [Add "Social widgets", "Cookie notices" sections in "Filter lists" pane](https://github.com/gorhill/uBlock/commit/21a76e32a1)
- [No longer disable generic cosmetic filters by default on mobile](https://github.com/gorhill/uBlock/commit/7a768e7b1a)
- [Improve `spoof-css` scriptlet](https://github.com/gorhill/uBlock/commit/603239970d)
- [Make asset updater compatible with non-persistent background page](https://github.com/gorhill/uBlock/commit/96704f2fda)
- [Move dragbar to the top of element picker dialog](https://github.com/gorhill/uBlock/commit/953c978d59)
    - [Move "Quit" button to top bar in element picker](https://github.com/gorhill/uBlock/commit/6266c4718d)
- [Add advanced setting `requestStatsDisabled`](https://github.com/gorhill/uBlock/commit/e02ea69c86)
- [First lookup matching stock lists when importing URLs](https://github.com/gorhill/uBlock/commit/2b16a10b82)
- [Reset filter lists in worker when creating filters via "Block element"](https://github.com/gorhill/uBlock/commit/b0067b79d5)
- [Remove trusted-source requirement when using `badfilter`](https://github.com/gorhill/uBlock/commit/3c299b8632)
- [Redesign cache storage](https://github.com/gorhill/uBlock/commit/086766a924)
- [Don't match network filter-derived regexes against non-network URIs](https://github.com/gorhill/uBlock/commit/2262a129ec)
- [Remove obsolete trusted directives](https://github.com/gorhill/uBlock/commit/439a059cca)
- [Support logging details of calls to `json-prune-fetch-response`](https://github.com/gorhill/uBlock/commit/e527a8f9af)
- [Escape special whitespace characters in attribute values](https://github.com/gorhill/uBlock/commit/be3e366019)

----------

# 1.56.0

## Fixes / changes

- [Mind that multiple `uritransform` may apply to a single request](https://github.com/gorhill/uBlock/commit/2a5a444482)
- [Fix incorrect built-in filtering expression in logger](https://github.com/gorhill/uBlock/commit/9bff0c2f94)
- [Fix improper invalidation of valid `uritransform` exception filters](https://github.com/gorhill/uBlock/commit/21ec5a277c)
- [Improve `prevent-addEventListener` scriptlet](https://github.com/gorhill/uBlock/commit/b22b3d729b)
- [Fix Chartbeat flicker control `div`'s](https://github.com/gorhill/uBlock/commit/397d6d47b9) (by @ryanbr)
- [Fix potential exfiltration of browsing history by a rogue list author through `permissions=`](https://github.com/gorhill/uBlock/commit/7b138b58c6)
- [Ignore event handler-related attributes in `set-attr` scriptlet](https://github.com/gorhill/uBlock/commit/3037ae5f04) (suggested by @distinctmondaylilac)
- [Fix potential exfiltration of browsing history by a rogue list author through `csp=`](https://github.com/gorhill/uBlock/commit/db5656f607) (reported by @distinctmondaylilac)
- [Output scriptlet logging information to the logger](https://github.com/gorhill/uBlock/commit/869a653fdf)
- [Fix decompiling of scriptlet parameters](https://github.com/gorhill/uBlock/commit/49dd68ef3d)
- [Add support for `extraMatch` in `trusted-click-element` scriptlet](https://github.com/gorhill/uBlock/commit/45e62c939f)
- [Remove minimum height constraint from "My filters" pane](https://github.com/gorhill/uBlock/commit/f624c835c2)
- [Unregister all scriptlets when disabling uBO on a specific site](https://github.com/gorhill/uBlock/commit/13dcd844a7)
- [Allow `uritransform` to process the hash part of a URL](https://github.com/gorhill/uBlock/commit/b19094339f)
- [Remember presentation state of "My rules" pane](https://github.com/gorhill/uBlock/commit/3d1b100646)
- [Fix improperly assembled `!#include` sublists](https://github.com/gorhill/uBlock/commit/0e00010b91)
- [Mark procedural filters with pseudo-elements selector as invalid](https://github.com/gorhill/uBlock/commit/757b8be9cd)
- [Prevent access to picker when "My filters" is not enabled](https://github.com/gorhill/uBlock/commit/bc641fc024)
- [Provide visual feedback when applying changes in "Filter lists" pane](https://github.com/gorhill/uBlock/commit/c4bb8a0f64)
- [Empty query parameters must still use `=`](https://github.com/gorhill/uBlock/commit/1cac61a9a4)
- [Add support to toggle no-scripting switch with keyboard shortcut](https://github.com/gorhill/uBlock/commit/936444883f)
- [Do not exceed rate-limited calls to `handlerBehaviorChanged()`](https://github.com/gorhill/uBlock/commit/63fe18a761)
- [Shield some code paths against potentially tampered global properties](https://github.com/gorhill/uBlock/commit/534d877e95) (in scriptlets)
- [Do not prevent applying changes when lists are updating](https://github.com/gorhill/uBlock/commit/f6b726136c)
- [Add `elements` vararg to `prevent-addEventListener` scriptlet](https://github.com/gorhill/uBlock/commit/060f9d68fc)
- [Do not use tab character as field separator](https://github.com/gorhill/uBlock/commit/a9eb9630cf) (in logger)
- [Prevent `:others()` from hiding `html` tag](https://github.com/gorhill/uBlock/commit/9a104bcbd2)

----------

# 1.55.0

## Fixes / changes

- [Discard repeating adjacent entries in the logger](https://github.com/gorhill/uBlock/commit/55e4cee6e8)
- [Mind drop events in filter expression field of logger](https://github.com/gorhill/uBlock/commit/c8b7d1a526)
- [Improve `xml-prune` scriptlet](https://github.com/gorhill/uBlock/commit/d7063a052f)
- [Fix message entries overflowing in logger](https://github.com/gorhill/uBlock/commit/49c8310e22)
- [Add support for `application/x-javascript` in `replace=` option](https://github.com/gorhill/uBlock/commit/abeadf18eb)
- [Extend support for differential updates to imported lists](https://github.com/gorhill/uBlock/commit/443c1f81e1)
- [Add detection of mismatched `!#if`-`!#endif` in linter](https://github.com/gorhill/uBlock/commit/9f4b31a96f)
- [Support links to update lists which are differential update-friendly](https://github.com/gorhill/uBlock/commit/5e3f9695b4)
- [Remove "Purge all caches" button from "Filter lists" pane](https://github.com/gorhill/uBlock/commit/bd7ce41224)
- [Add support for `all` list token in updater-link feature](https://github.com/gorhill/uBlock/commit/14926913f7)
- [Fix logging of broad exception filter `#@#+js()`](https://github.com/gorhill/uBlock/commit/4305ea9c0c)
- [Improve `no-xhr-if` scriptlet](https://github.com/gorhill/uBlock/commit/d01ad24291)
- [Ensure cache storage backend is selected before access](https://github.com/gorhill/uBlock/commit/bfa28b960e)
- [Fix popup panel rendering when embedded in logger](https://github.com/gorhill/uBlock/commit/4183ce477a)
- [Add visual hint in support information re. differential update](https://github.com/gorhill/uBlock/commit/7e44db763e)
- [Remove obsolete web accessible resources](https://github.com/gorhill/uBlock/commit/310bfec6a1)
- [Rename `urltransform` to `uritransform`](https://github.com/gorhill/uBlock/commit/cdc5e89f52)
- [Vertically expand/collapse in steps in dom inspector](https://github.com/gorhill/uBlock/commit/885bc3875b)
- [Reset the DOM inspector when URL in top context changes](https://github.com/gorhill/uBlock/commit/c744c87607)
- [Support shadow-piercing combinator `>>>` in `trusted-click-element`](https://github.com/gorhill/uBlock/commit/941077a25c)
- [Isolate DOM inspector layers from page context](https://github.com/gorhill/uBlock/commit/ee83a4304a)
- [Refactoring: Replace DOM events with broadcast channels](https://github.com/gorhill/uBlock/commit/67fb969572)
- [Support non-default sticky lists](https://github.com/gorhill/uBlock/commit/ea7d411bc2)
- [Add enableLazyLoad function](https://github.com/gorhill/uBlock/commit/a8cf08325d) (by @spazmodius )
- [Change frequency of save-to-storage blocking stats](https://github.com/gorhill/uBlock/commit/5a338b7210)
- [Improve `prevent-fetch` scriptlet](https://github.com/gorhill/uBlock/commit/6aeab2adbc)
- [Catch cases of `! Expires:` field with no value](https://github.com/gorhill/uBlock/commit/9ce958432d)

----------

# 1.54.0

## New

Differential update of filter lists, as a result of discussions at <https://github.com/AdguardTeam/FiltersCompiler/issues/192>. Resulting spec is [here](https://github.com/ameshkov/diffupdates).

![inkscape](https://github.com/gorhill/uBlock/assets/585534/3ee3567b-e24f-4d39-90e2-915b39a114fb)

The goal is to **NOT** be ranked among the "most popular projects" by bandwidth usage (as per [jsDelivr's public stats](https://www.jsdelivr.com/statistics)):

![jsDelivr stats](https://github.com/gorhill/uBlock/assets/585534/96c7e0fa-ffcc-4879-a01e-e340b4f0fa9e)

It is expected that differential updates will lower both requests and bandwidth usage.

To benefit the much shorter update period enabled by differential updates, you must let uBO auto-update the filter lists. Forcing a manual update will prevent differential updates until the next time a list auto-update.

## Fixes / changes

- [Enable path for native `has()` selector in Firefox](https://github.com/gorhill/uBlock/commit/c5724c1cce)
- [Allow scriptlets to be injected in `about:blank`](https://github.com/gorhill/uBlock/commit/3fd2588650)
- [Fix faulty `as` vararg in `set-constant` scriptlet](https://github.com/gorhill/uBlock/commit/c292a90b90)
- [Add support to redirect to `noop.json`](https://github.com/gorhill/uBlock/commit/bd8a91ed3a)
- [More improvements to the `google-ima` shim script](https://github.com/gorhill/uBlock/commit/c1d8f5908d) (by @kzar)
- [All exceptions filters are exempt from requiring a trusted source](https://github.com/gorhill/uBlock/commit/d2b8d990e6)
- [Add `trusted-set-session-storage-item` scriptlet](https://github.com/gorhill/uBlock/commit/f3d6a21e7a)
- [Allow the use of quotes in `set-cookie` scriptlet ](https://github.com/gorhill/uBlock/commit/7c562d0c5c)
- [Allow the use of quotes in `set-(local|session)-storage-item`](https://github.com/gorhill/uBlock/commit/decafc5cbf)
- [Add ability to trigger cookie removal on specific events](https://github.com/gorhill/uBlock/commit/ef311ddbec)
- [Ensure CSSTree does not hold a reference onto last parsed string](https://github.com/gorhill/uBlock/commit/1dba557c9a)
- [Lower minimum Expires value to 4h](https://github.com/gorhill/uBlock/commit/2360bc02f3)
- [Properly reset needle length in unserialized buffer](https://github.com/gorhill/uBlock/commit/8ed1ad9c9d)
- [Add additional flags to regional lists](https://github.com/gorhill/uBlock/commit/0962366524) (by @DandelionSprout)
- [Harden scriptlets which need to serialize function code into string](https://github.com/gorhill/uBlock/commit/7823d98070)
- [Reset `g` regexes before use in `rmnt`/`rpnt`  scriptlets](https://github.com/gorhill/uBlock/commit/cdc3f66a6b)
- [Apply response filtering according to mime type](https://github.com/gorhill/uBlock/commit/6417f54299)
- [Add t/f to set-cookie](https://github.com/gorhill/uBlock/commit/4ab1c36ac9) (by @ryanbr)
- [Have `urltransform=` use the same syntax as `replace=`](https://github.com/gorhill/uBlock/commit/d7c99b46e6)
- [Implement network filter option `replace=`](https://github.com/gorhill/uBlock/commit/7c3e060c01) (Firefox only because [filterResponseData](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/filterResponseData#browser_compatibility))
- [Prevent evaluating the SNFE until fully loaded](https://github.com/gorhill/uBlock/commit/89b272775a)
- [Add support for differential update of filter lists](https://github.com/gorhill/uBlock/commit/d05ff8ffeb)

----------
