# DISC OR DIE

Blu-ray、4K UHD、DVDの購入を6問で審理する「円盤購入裁判」。回答から判決を出し、控訴や判決書の共有ができます。トップの2本目「映画コレクター重症度診断」（`/club`）は全10問で棚のクセを5軸に集計し、全12種の会員証を発行します。マニアック版（`/club/maniac`）は全12問と同点時の追加質問（最大3問）で、専用イラスト付きの全12称号から判定します。作品入力・ログインは不要です。Next.js App Router / TypeScript / Tailwind CSS。TMDBによる映画検索・日本の配信情報に対応します。回答はブラウザ内だけに保持します。判決が出た審理はタブ内の `sessionStorage` に保存し、再読み込みしても同じ判決（控訴・閉廷の状態を含む）を表示します。「別の一本」を押すか別の作品で始めると消去します。TMDB未設定でも手入力で遊べます。

## 表示言語

日本語・英語に対応しています。初回はブラウザの `Accept-Language` で判定し、対応言語がない場合は日本語を表示します。ヘッダーの「日本語 / EN」で切り替えても、入力内容・回答は保持されます。手動選択は言語設定用Cookieに1年間保存します。

`?lang=en` / `?lang=ja` で表示言語を指定できます（URL指定 → 保存済み設定 → ブラウザ設定の順）。X共有リンクにも言語を引き継ぎます。映画検索は表示言語に合わせたタイトルを取得しますが、配信地域は日本、購入先はAmazon.co.jp・楽天ブックス、通貨は日本円（JPY）です。

## 30 FILM CHALLENGEからの引き継ぎ

トップの「わたしは犬です」「わたしは猫です」で裁判長を切り替えられます。犬版の入口は `?judge=dog`、猫版は `?judge=cat` または指定なしです。作品ページのバナーからは表示中の裁判長を引き継ぎ、質問・判決書・共有画像にも同じ絵柄を使います。

`https://discordie.swaptv.tokyo/?tmdb=<TMDBの作品ID>&from=30film` で開くと、その作品を入れた状態で質問1から始まります。作品名・公開年・ポスターはサーバーがTMDBの作品詳細（`/movie/:id`、表示言語のタイトル、1時間キャッシュ）から取得します。質問画面と結果画面に、元の作品ページへ戻るリンクを表示します。作品変更や「別の一本」で戻り先をリセットします。価格は任意で、質問1の作品名の下から変更できます。取得失敗時は作品入力に進みます。

円盤購入裁判・映画コレクター重症度診断（通常版・マニアック版）・積盤予報の結果画面の最後に、姉妹サイト30 FILM CHALLENGEへのバナーを表示します。バナーの小さなシートには、「みんなの判決」で審理の多い作品のポスターを最大3枚並べます（`/api/court/posters`、10分キャッシュ。円盤購入裁判ではその審理の作品を先頭に。足りない分は番号のマス）。トップページを新しいタブで開きます。円盤購入裁判で検索して選んだ作品なら、30 FILM CHALLENGEのその作品のページ（その作品を選んだ人の一覧）へのリンクも添えます。

## アフィリエイトリンク

作品入力と質問6に「今の価格を調べる」、質問5に「入手状況を調べる」を表示します。判決で購入を許可されて「判決に従う」を選ぶか、「判決を無視して買う」を選んだ場合も、作品のDVD・Blu-ray検索リンクを表示します。広告のあるリンク群には「広告 / PR」を表示し、広告リンクは `rel="sponsored noopener"` を付けて別タブで開きます。

- 楽天：楽天ブックスのDVD・Blu-ray検索（`https://books.rakuten.co.jp/search?sitem=題名&g=003`）を、楽天アフィリエイトのリンク（`https://hb.afl.rakuten.co.jp/ichiba/<アフィリエイトID>/_RTLink157309?pc=検索URL&link_type=text`）で包みます。アフィリエイトIDと計測ID（`_RTLink157309`）は `src/lib/affiliate.ts` に埋め込み。環境変数 `RAKUTEN_AFFILIATE_ID` があればIDをそちらに替え、空や形式違いなら楽天を出しません。
- Amazon：環境変数 `AMAZON_TAG`（`xxxx-22`）があれば、Amazon.co.jpのDVD・Blu-ray検索にタグを付けます。質問5と判決後の購入先では、タグ未設定でもタグなしの検索を案内します。
- 有効なリンクに応じて、クレジット欄に「Amazonのアソシエイトとして…」「楽天アフィリエイトに参加しています」を表示します。価格・在庫の自動取得はしません。

## ローカル起動

Node.js 22.6以上（推奨24）とpnpmを使用します。

```sh
pnpm install
pnpm dev
```

http://localhost:3000 を開いてください。

```sh
pnpm lint
pnpm test
pnpm build
pnpm start
```

## 公開先

公開URLは `https://discordie.swaptv.tokyo` です。サブドメイン直下で動作させるため、`src/lib/base-path.ts` の `BASE_PATH` は空文字にしています。この値はNext.jsの `basePath` と画像・APIのURLに使用され、変更した場合は再ビルドが必要です。

映画検索・配信情報のAPIにはサーバー実行環境が必要です。HTMLファイルのアップロードだけでは動作しません。

## Vercel

Vercelプロジェクトに `discordie.swaptv.tokyo` を追加し、お名前.com DNSでVercelが案内するCNAMEレコードを設定します。DNSの反映後、VercelがSSL証明書を自動発行します。

このリポジトリをGitHubへpushし、Vercelの「Add New → Project」でimportします。Framework PresetはNext.js、Root Directoryはリポジトリ直下。TMDBを有効にする場合はSettings → Environment Variablesに`TMDB_READ_ACCESS_TOKEN`を登録し、対象環境を選択して再デプロイしてください。公開費用はVercelプランの利用条件・上限に依存します。

## 映画コレクター重症度診断の結果

簡易版とマニアック版は、完了済みの回答をタブ内の `sessionStorage` に保存します。同じタブで再読み込みすると、直近の結果と見直しに必要な回答を復元します。「もう一度診断する」を押すと、その版の保存結果を消去します。

### 結果の集計（Supabase）

集計ページ（`/club/results`）は、トップの「映画コレクター重症度診断」カードまたは両版の開始画面から開けます。簡易版（`/club`）とマニアック版（`/club/maniac`）の結果画面にも両方の内訳を表示します。割合の分母は各版の完了件数です。マニアック版で2つの称号が並んだときは、それぞれの称号に1件を加えます。診断全体の件数は1件なので、称号別の割合の合計が100%を超えることがあります。

回答を見直すと同じ1件の結果を更新します。「もう一度診断する」から完了した診断は新しい1件です。共有ページの閲覧は集計に含みません。Supabaseに保存するのは診断ごとのランダムなID、会員証または称号の番号、更新順です。個別の回答や重症度の点数は送信しません。

有効にするには [`supabase/migrations/`](supabase/migrations/) の集計用マイグレーションを順に適用し、同じプロジェクトのURLを `SUPABASE_URL`、Secret key（`sb_secret_…`）を `SUPABASE_SECRET_KEY` に設定します。本番はVercelのProduction環境に設定して再デプロイします。ローカル検証では別のSupabaseプロジェクトを用意し、その値を `.env.local` に設定します。環境変数が未設定でも診断は利用できます。集計の記録と表示は設定後に始まります。

## 円盤購入裁判の記録（みんなの判決）

公開ページ（`/court/results`）は、円盤購入裁判で審理した作品を審理の多い順に最大50作品並べ、作品ごとの審理件数、判決の内訳、購入許可（無罪・特赦・確保許可）の割合を表示します。トップの「円盤購入裁判」カードと判決画面から開けます。作品の行を押すと、30 FILM CHALLENGEのその作品のページ（`https://30film.swaptv.tokyo/movies/<TMDBの作品ID>`）を新しいタブで開きます。ポスターの下の「出廷する」は、その作品を入れた状態で審理を始めます（`/court?tmdb=<TMDBの作品ID>`）。

記録するのは、作品をTMDBの検索候補から選んだ審理だけです。手入力の作品は記録しません。ブラウザから送るのは審理ごとのランダムなID、TMDBの作品ID、判決、更新順だけで、回答・価格・入力した文字は送りません。公開する作品名・原題・公開年・ポスターは、サーバーがTMDBから取得した値です。控訴や回答の見直しで判決が変わると同じ1件を更新し、「別の一本」から始めた審理は新しい1件です。共有ページの閲覧は記録に含みません。

有効にする手順と環境変数は、重症度診断の集計と同じです（`TMDB_READ_ACCESS_TOKEN` も必要です）。

## 積盤予報の記録（みんなの積盤予報）

公開ページ（`/forecast/results`）は、積盤予報の件数、予報の種類（続編、制作決定。など）の内訳、全員の「いま未鑑賞」と「10年後の未鑑賞」の合計、3項目の中央値を表示します。トップの「積盤予報」カードと結果画面から開けます。種類と10年後の枚数は、各人が入れたペースのまま計算します（「今日から買わない未来」などの試算は含みません）。

ブラウザから送るのは予報ごとのランダムなID、いま未鑑賞・毎月買う・毎月初めて観るの枚数、更新順だけで、平均単価は送りません。「数字を入れ直す」で数字を変えると同じ1件を更新し、同じ数字のままなら送りません。ページを開き直して予報した場合は新しい1件です。共有ページの閲覧は記録に含みません。

有効にする手順と環境変数は、重症度診断の集計と同じです。

## 映画二択サバイバル（`/survival`）

映画のポスターが2枚並び、残せるのは片方だけです。選ばなかった作品は「消滅」します。勝ち抜き形式で、残した1本がその場に残って次の挑戦者を迎え、16本・全15試合で最後の1本を決めます。登場順は回ごとにランダムです。最初のお題は「究極のホラー16本」です。選んだ試合は取り消せません。画面には残している作品の連勝数（「3連勝中」）と、控えの挑戦者の残り本数を表示します。進行中・完了した回は、登場順と選択をタブ内の `sessionStorage` に保存し、再読み込みしても続きから表示します。「もう一度選ぶ」とトップの表紙のリンク（`&new=1`）で消去し、新しい順番で始めます。

選ぶと、ポスターの上に他の参加者の選択を表示し、2.4秒後に自動で次の試合へ進みます（待ち時間のバーと「次の試合へ」で先に進めます）。最後の試合の後は結果画面へ進みます。次の試合に切り替わってから0.3秒は、連打で次の試合まで決まらないよう選択を受け付けません。記録が1件でもあれば割合を出します。

- 同じ2本の組み合わせの記録がある：「他の参加者の67%は『サイコ』を残しています（3人中）」と内訳のバー。
- 組み合わせの記録はないが、残した作品に対戦の記録がある：その作品がこれまでの対戦で残った割合と試合数。
- どちらもない：「あなたが最初です」。集計を取得できないときは、その旨だけ表示します。

好みに一貫性があれば、登場順にかかわらず最後に残るのはその人の一番好きな作品です。登場順で変わるのは、各作品の対戦数と出会う組み合わせです。

結果画面には、最後に残った1本と連勝数、最後に消した作品、同じ作品を最後に残した他の参加者の割合、消した15本（消えた順）を表示します。共有リンクは `/share?v=2&game=survival&bracket=horror-16&champion=<TMDB ID>&final=<TMDB ID>&wins=<連勝数>&lang=ja` で、画像（`/share/survival-image`）には2作品のポスターを載せます（TMDBの画像を取得できないときは題名だけの枠）。

公開ページ（`/survival/results`）は、完了した回の数、最後に残った作品の順位、作品ごとの生存率（対戦したときに残された割合と勝敗）、意見が割れた対決（2人以上が選んだ組み合わせのうち、半々に近い順に5つ）を表示します。

記録するのは最後まで選んだ回だけです。ブラウザから送るのは回ごとのランダムなID、お題のID、登場順と15試合で残した作品のTMDB ID、更新順だけです。サーバーが、登場順が16本を1本ずつ含むことと、各選択がその試合の2本のどちらかであることを確かめ、各試合の勝ち負けはサーバー側で求めます。有効にするには [`supabase/migrations/20261217120000_disc_or_die_survival_results.sql`](supabase/migrations/20261217120000_disc_or_die_survival_results.sql) を適用します（本番のSupabaseには適用済み）。環境変数は重症度診断の集計と同じです。TMDBのトークンは不要です（作品名・ポスターのパスはお題の定義に固定）。

新しいお題は、`src/lib/survival.ts` に16本（TMDB ID、日英の題名、公開年、日英のポスターパス）を並べたお題を足し、`currentSurvivalBracket` を差し替えます。集計はお題ごとに分かれます。

## 利用状況の解析（PostHog）

Vercel Productionの環境変数 `POSTHOG_TOKEN` にPostHogの公開Project token（`phc_…`）、任意で `POSTHOG_HOST`（既定 `https://us.i.posthog.com`、または `https://eu.i.posthog.com`）を設定すると、ルートレイアウト（`src/app/layout.tsx`）が `public/pageview.js` を読み込み、ページ表示（`$pageview`）だけを送ります。2026-12-14からはトップページ（`/`）の表示だけで、`/share` など他のページの表示は送りません（質問画面の遷移は記録しません）。全イベントに `site: "disc-or-die"` を付けます。サーバーがリクエストごとに読むので `NEXT_PUBLIC_` は付けません。Preview・ローカル・未設定・不正値では送りません。送るのはパス（クエリ・ハッシュなし）、端末・ブラウザの種類、流入元の分類、localStorageのランダムな識別子だけで、Cookie・画面録画・入力内容は使いません。Do Not Track・Global Privacy Controlが有効なブラウザでは送りません。

2026-12-15から、次の2つも送ります（条件と送る項目は上と同じ）。

- `link clicked`：トップの表紙（`.court-cover`）か、円盤購入裁判の表紙の「出廷する」「みんなの判決を見る」、重症度診断の表紙の「簡易版」「マニアック版」「みんなの診断結果」、積盤予報の表紙の「予報を見る」「みんなの積盤予報を見る」ボタン（`.court-cover-cta`）を押したとき。`from_path`（`/`）と `to_path`（`/court`・`/court/results`・`/club`・`/club/maniac`・`/club/results`・`/forecast`・`/forecast/results`・`/survival`・`/survival/results`）だけで、言語や案内役のクエリは含みません。
- `result reached`：円盤購入裁判・映画コレクター重症度診断・積盤予報の結果画面に着いたとき。`game`（`court`・`club`・`club-maniac`・`forecast`・`survival`）だけで、回答・判決・称号・作品名・入力した数字は送りません。回答を見直して結果に戻ると、もう一度送ります。積盤予報は「10年後の棚を見る」を押すたびに送り、分岐の切り替えや共有画面からの戻りでは送りません。- `handoff arrived`：30 FILM CHALLENGEのバナーから `/?tmdb=…&from=30film` で開き、作品を取得できたとき。`from`（`30film`）と `tmdb`（TMDBの作品ID）だけで、作品名は送りません（作品名はPostHog側でIDから照合します）。`from=30film` がない場合や作品を取得できなかった場合は送りません。バナーのクリックそのものではなく着地なので、読み込み前に閉じた場合は数えません。

アプリ側は `src/lib/analytics.ts` の `trackResult()`・`trackHandoff()` で `window.swaptvEvents` にイベントを積み、`public/pageview.js` が読み込み後に名前と値の形式（英小文字の名前、短い英数字の値のみ）を確かめてから送ります。スクリプトより先に積んだイベントも、ページ表示の後に送ります。

## 構成と編集ポイント

- `src/app/`：App Router、メタデータ、レスポンシブCSS
- `src/components/court-*.tsx` は表紙、審理、判決書、控訴、共有のUI。
- `src/lib/court.ts` は日英の質問と判決、優先順。設計は [円盤購入裁判](docs/design/court.md)。
- `src/lib/court-share.ts` は公開する情報の選択、共有URL、投稿文。画像は `src/app/share/court-image/route.tsx` が生成する。
- `tests/court.test.ts` は全3,072通りの証言と控訴を検証する。
- `src/lib/club.ts` は重症度診断の日英の質問、採点・同点処理、会員証12種、猫のセリフ。設計は [映画コレクター重症度診断](docs/design/club.md)。UIは `src/components/club-*.tsx`、絵は `public/club/`（原画 `docs/design/cats-v4.png`・`dogs-v2.png` のセルから書き出し）。
- `src/lib/club-share.ts` は会員証の共有URLと投稿文。画像は `src/app/share/club-image/route.tsx` が生成する。
- `src/lib/survival.ts` は映画二択サバイバルのお題、勝ち抜きの進行、集計の読み方、共有URLと投稿文。UIは `src/components/survival-*.tsx`、画像は `src/app/share/survival-image/route.tsx`、検証は `tests/survival.test.ts`。
- `tests/club.test.ts` は全59,049通りの回答と共有URLの検証を行う。
- `src/lib/club-maniac.ts` はマニアック版の質問・配点・追加質問・称号12種。設計は [マニアック版](docs/design/club-maniac.md)。UIは `src/components/club-maniac-*.tsx`、絵は `public/club/maniac/`（原画 `docs/design/maniac/` を512pxに縮小）。共有URLと投稿文は `src/lib/club-maniac-share.ts`、画像は `src/app/share/maniac-image/route.tsx`。`tests/club-maniac.test.ts` は全531,441通りの基本回答と全追加質問の分岐を検証する。

新しい判決書の共有リンクは `/share?v=2&game=court&id=…` 、会員証は `/share?v=2&game=club&id=01&score=80`、マニアック版は `/share?v=2&game=maniac&ids=02-08&score=42` を使い、「近い称号」グラフ用に称号ごとの点 `pts`（11桁）を付けます。会員証の共有に含めるのは番号・重症度・言語（犬版は `judge=dog`）だけで、番号と重症度の組み合わせが診断で出ない値なら無効として扱います。含める作品情報はTMDB IDまたは手入力の題名のいずれかで、作品名をオフにすると両方とも省略します。価格・個別の回答・控訴履歴は含めません。旧購入診断の共有リンクは同じ `/share` で引き続き表示します。

## TMDBの設定

1. [TMDBのAPI設定](https://www.themoviedb.org/settings/api)でAPI利用を申請し、**API Read Access Token**を取得します（v3のAPI Keyではありません）。
2. `.env.example`をリポジトリ直下の`.env.local`へコピーし、`TMDB_READ_ACCESS_TOKEN`に値を設定します。
3. 開発サーバーを再起動します。トークンはチャットやGitへ貼り付けず、`NEXT_PUBLIC_`も付けないでください。

```dotenv
TMDB_READ_ACCESS_TOKEN=your_read_access_token
```

作品入力の「作品を検索」で日本語タイトル・原題・公開年の候補を最大20件表示します。候補を選ぶと、質問4の「日本の配信情報」から日本（JP）の見放題・無料・広告付き・レンタル・デジタル購入先を確認できます。確認は任意で、回答は自分で選びます。候補なし・未設定・通信失敗の場合は手入力で進めます。

配信先の掲載は、利用者の契約・字幕・吹替などの条件を保証しません。日本の情報がない場合は「配信なし」と自動判定しません。タイトルの編集・選択解除時はTMDB IDを消去し、別作品に変更した場合は回答もリセットします。

### 追加・変更箇所

- `src/components/movie-search.tsx`：検索・候補選択・通信中断と古い結果の破棄
- `src/components/movie-form.tsx`：選択作品の保持、手入力への切り替え
- `src/components/watch-providers.tsx`：地域JPの配信情報・再試行
- `src/components/court-question.tsx`：質問4への配信情報の組み込み
- `src/components/credits.tsx`：TMDB公式ロゴ・指定文言・JustWatchへのリンク
- `public/tmdb-logo.svg` / `public/tmdb-logo-license.txt`：公式ロゴのWikimedia掲載版（改変なし）と出典・ライセンス
- `src/app/api/tmdb/search/route.ts`：映画検索のGETエンドポイント
- `src/app/api/tmdb/providers/route.ts`：配信情報のGETエンドポイント
- `src/lib/tmdb-server.ts`：`server-only`境界・環境変数の読み取り
- `src/lib/tmdb-api.ts`：入力検証、Bearer認証、8秒タイムアウト、エラー処理
- `src/lib/tmdb.ts`：外部JSONの検証・整形。地域や分類の変更はここ
- `src/lib/types.ts`：作品候補・配信情報・API応答の型
- `src/app/globals.css`：検索候補・配信情報・クレジットのレスポンシブ表示
- `.env.example`：必要な環境変数の例
- `tests/tmdb.test.ts`：モックしたTMDB応答によるAPI・異常系テスト
- `package.json`：全テストファイルを実行するtestスクリプト

検索語は検索操作時にサーバー経由でTMDBへ、作品IDは配信情報の展開時や共有・引き継ぎ先での作品復元時にTMDBへ送信します。価格や証言は送信しません。トークンと上流のエラー本文はブラウザへ返しません。成功応答のみ共有CDNキャッシュを検索5分・配信情報1時間に設定します。配信サービスはTMDBのロゴを表示し、ロゴが無い・読み込めないときはサービス名を表示します。

### 公式資料・出典

- [映画検索](https://developer.themoviedb.org/reference/search-movie)
- [Watch Providers・JustWatch出典要件](https://developer.themoviedb.org/reference/movie-watch-providers)
- [Bearer認証](https://developer.themoviedb.org/docs/authentication-application)
- [TMDB FAQ・利用条件](https://developer.themoviedb.org/docs/faq)
- [公式ロゴ](https://www.themoviedb.org/about/logos-attribution)

TMDBは出典表記を行う非商用利用向けに無料APIを提供しています。収益化する場合はTMDBの商用利用条件を確認してください。クレジットには公式ロゴと指定文言、配信情報にはJustWatchの出典を表示しています。
