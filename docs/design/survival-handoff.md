# 映画二択サバイバル 引き継ぎ資料

DISC OR DIEのリポジトリ（`swaptv/disc-or-die`）で試作した「映画二択サバイバル」を、別サイトとして作り直すための資料です。仕様、決めた理由、コードの場所、データベース、別サイト化でやること、未決事項をまとめています。

- 試作のブランチ：`claude/great-wozniak-rswna2`（最新コミット `f658d13`）
- 試作のプレビュー：https://disc-or-die-git-claude-great-wozniak-rswna2-swaptv.vercel.app/survival
- 本番（`discordie.swaptv.tokyo`）には公開していません。このブランチは本番に取り込まない方針です。
- 作成日：2026-12-18

## 1. 企画の概要

画面に映画のポスターが2枚並び、残せるのは片方だけ。選ばなかった1本は「消滅」し、二度と観られなくなる、という設定の二択ゲームです。勝ち抜き形式で16本から最後の1本を決めます。選んだ直後に、同じ二択で他の参加者がどちらを残したかの割合を見せます。

お題を替えて展開する前提です（例：究極のホラー、80年代アクション、A24、黒澤明、ジョン・カーペンター、ゾンビ映画、続編のほうが面白い映画）。毎週新しいお題を出して、再訪の理由にする案があります。最初のお題は「究極のホラー16本」です。

DISC OR DIE（円盤購入裁判などのサイト）の一企画ではなく、**初めから別サイトとして公開する**と決めています。理由は次のとおりです。

- DISC OR DIEは「円盤を買う・積む」がテーマで、この企画は円盤を持っていない映画好きも対象にしている
- 拡散したときに共有リンクに出るサイト名・ドメインが、企画そのものの名前になる
- 週替わりのお題や過去のお題一覧を置く、専用のトップページが要る

## 2. 決まっている仕様

### 2.1 ゲームの進み方

- 16本・全15試合の**勝ち抜き形式**。最初の2本が対戦し、残した1本がその場に残って、次の作品（挑戦者）を迎える。これを最後の1本まで繰り返す。
- **登場順は回ごとにランダム**（Fisher–Yates）。「もう一度選ぶ」で新しい順番になる。
- 選んだら取り消せない（「二度と観られない」という設定のため）。
- 選ぶと、選ばなかった側に「消滅」、選んだ側に「残す」の判が押され、消えた側は色が抜けて傾く。
- **選んで2.4秒後に自動で次の試合へ進む**（`survivalRevealMs = 2400`）。その間、残り時間が減るバーと「次の試合へ ›」を表示し、押せばすぐ進める。最後の試合の後は結果画面へ進む。
- 次の試合に切り替わってから0.3秒は選択を受け付けない。連打で次の試合まで決まってしまうのを防ぐため。
- 試合画面の表示
  - 上部：「第3試合」と「03 / 15」、進行バー
  - 見出し：選ぶ前「どちらを残す？」、選んだ後「一本が消えました。」
  - 見出しの下の枠：選ぶ前は「選ばなかった一本は、二度と観られなくなります。」、選んだ後は他の参加者の割合。同じ枠を使い、高さを揃えて表示がずれないようにしている。スマホでもスクロールせずに読めるよう、ポスターの上に置いている。
  - ポスターの上のラベル：残っている側は「3連勝中」（初戦は「先攻」）、新しく来た側は「挑戦者」
  - 2枚のポスターの間に「VS」の丸。ポスター枠の縦横の中央に置く。
  - ポスターの下：「控えの挑戦者 あと14本」（最後は「これが最後の挑戦者です。」）
- 進行中・完了した回は、登場順・選択・記録用IDをタブ内の `sessionStorage` に保存し、再読み込みしても続きから再開する。保存するのは最初に選んだ後から。

### 2.2 他の参加者の割合（選んだ直後）

記録が1件でもあれば割合を出す（件数のしきい値は設けない）。人数も添える。

1. 同じ2本の組み合わせの記録がある：
   - 多数派と同じ：「他の参加者の67%も『シャイニング』を残しています（3人中）。」
   - 少数派：「他の参加者の67%は『サイコ』を残しています（3人中）。」
   - 内訳のバー（左が自分の選んだ側の割合）
2. 組み合わせの記録はないが、残した作品に対戦の記録がある：「この組み合わせを選んだのはあなたが最初です。『X』は、これまでの対戦の75%で残っています（4試合）。」
3. どちらもない：「『X』を選んだ記録は、あなたが最初です。」
4. 集計を取得できない（未設定・通信失敗）：「他の参加者の集計は、いまは表示できません。」

集計はページを開いたときに1回だけ取得し、その回の間は更新しない。自分の選択は含まれない。

### 2.3 結果画面

- 最後に残った1本（大きいポスター、題名、公開年）
- 「3連勝で生き残りました」：最後の1本が倒した本数
- 「最後に『ゾンビ』を消しました。」：最終試合の相手
- 他の参加者の中で同じ作品を最後に残した割合：「他の参加者20人のうち7%が、『X』を最後に残しています。」。誰もいなければ「…最後に残した人はまだいません。」
- 共有：Xで投稿、リンクをコピー、画像を保存、画像付きで投稿（Web Share APIが使える端末だけ）
- 消した15本（消えた順、「第3試合」の表記つき、ポスターは白黒）
- 「みんなの結果を見る」「もう一度選ぶ」

### 2.4 みんなの結果（集計ページ）

- 最後まで選んだ人数
- 最後に残った作品のランキング（全16本、割合と人数）
- 生存率：作品ごとに、対戦したときに残された割合と勝敗（「125勝8敗」）。登場順は人によって違うので、優勝回数より公平な比較になる。
- 意見が割れた対決：2人以上が選んだ組み合わせのうち、半々に近い順に5つ。同じ近さなら人数の多い順。

### 2.5 共有

- 投稿文（日本語）

  ```
  映画二択サバイバル「究極のホラー16本」
  3連勝で生き残ったのは『エルム街の悪夢』。
  最後に『ゾンビ』を消しました。
  あなたはどれを残す？
  #映画二択サバイバル #DiscOrDie
  ```

  英語版もある。ハッシュタグは別サイトの名前に合わせて替える。
- 共有リンク（試作）：`/share?v=2&game=survival&bracket=horror-16&champion=<TMDB ID>&final=<TMDB ID>&wins=<連勝数>&lang=ja`。パラメーターは厳密に検証し、知らないキー・重複・お題にない作品・`wins` が1〜15でないものは無効にする。
- 共有画像（1200×630のPNG）：最後の1本のポスター（大）、「最後に残った1本」、題名、「3連勝で生き残った。最後に『ゾンビ』を消した。」、「あなたはどれを残す？」、最後に消した作品のポスター（小、白黒、GONEの判）。TMDBのポスターを取得できないときは題名入りの枠を出す。

### 2.6 記録するもの（プライバシー）

- 記録するのは最後まで選んだ回だけ。途中でやめた回は記録しない。
- ブラウザから送るのは、回ごとのランダムなID（UUID v4）、更新順、お題のID、登場順（TMDB IDの配列）、15試合で残した作品（TMDB IDの配列）だけ。
- 作品名やポスターはブラウザから受け取らない。お題の定義（コード内）だけを使う。
- サーバーは、登場順に16本が1本ずつ入っていること、各選択がその試合の2本のどちらかであることを確かめ、各試合の勝ち・負けをサーバー側で求めてから保存する。
- 共有ページの閲覧は記録しない。

### 2.7 表示言語

日本語・英語。DISC OR DIEと同じく、`?lang=` → 保存した設定（Cookie）→ ブラウザの `Accept-Language` の順で決める。全文言を日英で持つ（`survivalText(locale, [ja, en])`）。

## 3. 仕様を決めた経緯

| 論点 | 決めたこと | 理由 |
|---|---|---|
| 形式 | トーナメント → **勝ち抜き** | 「選んだものが残り、次が来る」ほうがサバイバルらしい（オーナー判断） |
| 登場順 | 固定 → **毎回ランダム** | 繰り返し遊べる。固定順だと決して当たらない組み合わせが出るが、ランダムなら全120通りがまんべんなく現れ、順番による偏り（最初に出た作品への愛着など）も集計では打ち消し合う |
| 順番と優勝の関係 | — | 好みに一貫性があれば、登場順に関係なく最後に残るのはその人の一番好きな作品。順番で変わるのは対戦数と出会う組み合わせだけ（20回分の試験記録で確認済み） |
| 割合のしきい値 | 10件 → **1件から** | 組み合わせが120通りあり、10件たまるには平均80回前後のプレイが要る。少数でも人数を添えて出す（オーナー判断） |
| 次の試合へ | ボタン → **2.4秒で自動** | テンポを優先（オーナー判断）。割合を読めるよう、表示をポスターの上へ移した |
| 集計ページ | 1回戦の対決 → **生存率と意見が割れた対決** | ランダム順では全員共通の試合がないため |
| 公開先 | DISC OR DIEの一企画 → **別サイト** | 1章のとおり |

## 4. お題「究極のホラー16本」（`horror-16`）

TMDBの作品IDは、本番サイトのTMDB検索で照合済みです。日英それぞれのポスターパスも `src/lib/survival.ts` に固定しています（言語ごとにポスターが違うため）。

| TMDB ID | 日本語 | 英語 | 公開年 |
|---|---|---|---|
| 348 | エイリアン | Alien | 1979 |
| 1091 | 遊星からの物体X | The Thing | 1982 |
| 694 | シャイニング | The Shining | 1980 |
| 9552 | エクソシスト | The Exorcist | 1973 |
| 948 | ハロウィン | Halloween | 1978 |
| 30497 | 悪魔のいけにえ | The Texas Chain Saw Massacre | 1974 |
| 539 | サイコ | Psycho | 1960 |
| 805 | ローズマリーの赤ちゃん | Rosemary’s Baby | 1968 |
| 10331 | ナイト・オブ・ザ・リビング・デッド | Night of the Living Dead | 1968 |
| 923 | ゾンビ | Dawn of the Dead | 1978 |
| 377 | エルム街の悪夢 | A Nightmare on Elm Street | 1984 |
| 794 | オーメン | The Omen | 1976 |
| 2671 | リング | Ring | 1998 |
| 11906 | サスペリア | Suspiria | 1977 |
| 493922 | ヘレディタリー／継承 | Hereditary | 2018 |
| 419430 | ゲット・アウト | Get Out | 2017 |

お題の追加は、`SurvivalBracket`（`id`、日英の名前、16本の `{ id, title: [ja, en], year, poster: [jaPath, enPath] }`）を足し、`currentSurvivalBracket` を差し替える。集計はお題のIDごとに分かれる。ポスターは `https://image.tmdb.org/t/p/<サイズ><パス>` で表示する。

## 5. 技術構成とコード

DISC OR DIEと同じ構成です：Next.js 16（App Router）、React 19、TypeScript、Tailwind CSS 4（ただしサバイバルの見た目は素のCSS）、pnpm、Node.js 22.6以上。テストは `node --experimental-strip-types --test tests/*.test.ts`。ホスティングはVercel。

**注意：** このNext.jsは学習データにある版と違う点があります。コードを書く前に `node_modules/next/dist/docs/` の該当ガイドを読んでください（DISC OR DIEの `AGENTS.md` の指示）。例：ミドルウェアは `src/proxy.ts`（`proxy` 関数）、`searchParams` はPromise。

### 5.1 サバイバル専用のファイル（そのまま移せる）

| ファイル | 役割 |
|---|---|
| `src/lib/survival.ts` | お題の定義、ランダム順（`survivalShuffle`）、勝ち抜きの進行（`survivalMatches`：各試合の `holder`・`challenger`・`streak`）、記録の検証（`readSurvivalSubmission`）、勝ち負けの算出（`survivalResults`）、集計の読み方（`survivalVerdict`・`survivalChampionRanking`・`survivalSurvivalRates`・`survivalSplitPairs`）、共有URL・投稿文。画面やサーバーに依存しない純粋な関数だけ |
| `src/components/survival-app.tsx` | 説明・試合・結果の3画面、ポスター（`SurvivalPoster`）、集計の取得（`useSurvivalTally`）、`sessionStorage` への保存、自動進行、記録の送信 |
| `src/components/survival-tally.tsx` | 集計ページ |
| `src/components/survival-share-view.tsx` | 共有リンクを開いたときのページ |
| `src/app/survival/page.tsx` | ゲームのページ（メタデータ、記録が有効か、`?new=1` でやり直し） |
| `src/app/survival/results/page.tsx` | 集計ページ |
| `src/app/api/survival/results/route.ts` | 集計API（GET：集計、POST：記録） |
| `src/app/share/survival-image/route.tsx` | 共有画像（`next/og` の `ImageResponse`） |
| `src/app/survival.css` | 見た目（すべて `survival-` で始まるクラス） |
| `supabase/migrations/20261217120000_disc_or_die_survival_results.sql` | テーブルとRPC |
| `tests/survival.test.ts` | 単体テスト10件 |

### 5.2 DISC OR DIEの共通部品への依存（別サイトでは置き換えるか持っていく）

| 使っているもの | 元のファイル | 別サイトでの扱い |
|---|---|---|
| `ClubSessionShell`、`useDropFreshParam` | `src/components/club-session-shell.tsx` | 持っていく。ブラウザでだけ描画する枠と、`?new=1` をURLから消す処理（24行） |
| `CourtShell`、`useCourtJudge` | `src/components/court-shell.tsx` | **置き換える**。DISC OR DIEのロゴ・フッターの枠と、犬・猫の案内役。サバイバルでは案内役を使っていない |
| `courtLocation`、`courtNewLocation`、`courtNewHearingParam` | `src/lib/court-judge.ts` | **置き換える**。`?lang=ja` などを付けたリンクを作るだけ |
| `LanguageProvider`、`useLanguage`、`LanguageSwitch` | `src/components/language-provider.tsx` | 持っていく。`translate` と大きな英訳辞書（`src/lib/i18n.ts`）は不要なので、`Locale`・`isLocale`・`resolveLocale`・`LOCALE_COOKIE` だけにする |
| `requestLocale` | `src/lib/locale-server.ts` | 持っていく。`x-disc-language` ヘッダーは `src/proxy.ts` が `?lang=` から付けている。名前は変えてよい |
| `readClubAttempt`、`ClubAttempt` | `src/lib/club-results.ts` | 持っていく（UUIDと更新順の検証だけ） |
| `nextClubAttempt` | `src/lib/club-session.ts` | **書き直す**。中身は `crypto.randomUUID()` と更新順+1だけだが、元のファイルは重症度診断に依存している |
| `clubStatsConfig` | `src/lib/club-stats-server.ts` | 持っていく（`SUPABASE_URL`・`SUPABASE_SECRET_KEY` を読むだけ） |
| `copyText` | `src/lib/copy-text.ts` | 持っていく |
| `ImageShareButton` | `src/components/court-result.tsx` | 切り出して持っていく（Web Share APIで画像付き投稿） |
| `SharePaper`、`shareFonts`、`shareImageSize` | `src/app/share/share-paper.tsx` | **作り直す**。DISC OR DIEの紙の背景とロゴの枠。フォント（`src/assets/court/*.ttf`、Noto Sans JPのサブセットと全体版）は持っていく |
| `siteOrigin`、`courtFallbackImage`、`QueryParams` | `src/lib/court-share.ts` | **置き換える**（新しいドメインとOGP画像） |
| `trackResult` | `src/lib/analytics.ts` | 持っていくなら `site` を新しいサイト名に |
| `Film30Banner` | `src/components/film30-banner.tsx` | 姉妹サイトのバナー。DISC OR DIEへのバナーも足す |
| `BASE_PATH` | `src/lib/base-path.ts` | 持っていく（空文字） |
| 共通CSSの変数とクラス | `src/app/globals.css`（`--bg`・`--paper`・`--muted`・`--line`・`--red`、`.primary`・`.secondary`・`.back`・`.fine-print`・`.sr-only`） | 必要な分を持っていく |

### 5.3 DISC OR DIE側に入れた変更（別サイトでは不要）

- トップの4枚目の表紙カード（`src/components/court-home.tsx`）
- 共有ページへの相乗り（`src/app/share/page.tsx` の `game=survival` の分岐）
- `src/lib/court-judge.ts`・`src/proxy.ts` に `/survival` を追加、`src/lib/analytics.ts` に `survival` を追加、`src/app/layout.tsx` で `survival.css` を読み込み
- README の「映画二択サバイバル」の節

## 6. データベースとAPI

### 6.1 Supabase

本番のSupabaseプロジェクト「movie apps」（DISC OR DIEの集計と同じプロジェクト）に、マイグレーション `disc_or_die_survival_results` を適用済みです。記録は0件です（2026-12-17時点）。別サイトでも同じテーブルをそのまま使えます。名前が気になる場合は改名してください。

- `disc_or_die_survival_results`：1回1行。`attempt_id`（uuid、主キー）、`bracket`（お題ID）、`champion`（最後の1本のTMDB ID）、`revision`、`created_at`
- `disc_or_die_survival_matches`：1試合1行。`attempt_id`、`match_index`（0〜62）、`winner`、`loser`。主キーは `(attempt_id, match_index)`
- 両テーブルともRLS有効・ポリシーなし。`anon`・`authenticated` は何もできず、`service_role`（サーバーの秘密鍵）だけが使う。Supabaseの診断で「RLS Enabled No Policy」のINFOが出るが、DISC OR DIEの他の集計と同じ設計どおり。
- RPC
  - `get_disc_or_die_survival_results(bracket_id text) → jsonb`：`{ total, champions: { "<TMDB ID>": 件数 }, results: [{ winner, loser, count }] }`
  - `record_disc_or_die_survival_result(attempt uuid, bracket_id text, result_champion integer, match_results jsonb, result_revision integer)`：同じ `attempt` で新しい `revision` が来たら試合ごと置き換え、古い `revision` は無視する

### 6.2 API（`/api/survival/results`）

- `GET ?bracket=horror-16`：集計を返す（`Cache-Control: no-store`）。知らないお題は400、Supabase未設定・失敗は503。
- `POST`（`Content-Type: application/json` 必須、それ以外は415）
  ```json
  { "attemptId": "<uuid v4>", "revision": 1, "bracket": "horror-16", "order": [16個のTMDB ID], "picks": [15個のTMDB ID] }
  ```
  検証に通れば204、不正なら400、Supabase未設定・失敗は503。
- 環境変数：`SUPABASE_URL`、`SUPABASE_SECRET_KEY`（`sb_secret_…`）。未設定でもゲームは遊べる（割合は「表示できません」になる）。TMDBのトークンは不要。

## 7. 別サイト化でやること

1. サイト名を決める（9章）。リポジトリを作り、Next.jsの雛形を置く。
2. 5.1のファイルを移し、5.2の依存を置き換える。`/survival` を新サイトのトップ（または `/play` など）にする。
3. 専用のヘッダー・フッター・ロゴ・OGP画像・ファビコンを作る。案内役（犬・猫）の切り替えは外す。
4. 共有リンクを専用ドメインの専用URLにする（例：`/r?...` や `/share?...`）。共有画像の枠を作り直す。ハッシュタグを新しい名前にする。
5. トップページ：今週のお題、過去のお題の一覧、集計ページへのリンク。
6. Vercelプロジェクトとドメイン（swaptv.tokyoのサブドメイン案）の設定。環境変数を設定。
7. 姉妹サイトの相互リンク：30 FILM CHALLENGE、DISC OR DIE。
8. DISC OR DIEの試作ブランチは本番に取り込まない。DISC OR DIEから紹介する場合は、トップの表紙カードを外部リンクにするか、姉妹サイトのバナーにする。

## 8. 確認の方法と、確認できていないこと

### 8.1 試作で確認したこと

- 型チェック、lint、単体テスト（全95件、うちサバイバル10件）が通る。
- ローカルのPostgreSQL 16にマイグレーションを適用し（`service_role` は Supabase と同じく `bypassrls`）、Supabase RESTのRPCを真似た小さなサーバーを通して、実際のAPIでランダム順20回分を記録。集計、不正な選択の拒否、`revision` の扱いを確認。
- Playwrightで、iPhone SE・iPhone 13・PCの画面幅で最後まで遊び、割合と人数、連勝数、控えの本数、自動進行（2.4秒）、「次の試合へ」、切り替え直後のタップ無視、再読み込みでの再開、やり直しで順番が変わること、結果・集計・共有ページ・共有画像を確認。

### 8.2 確認できていないこと

- **TMDBのポスター画像の表示。** 試作した環境から `image.tmdb.org` につながらなかったため、ポスターは読み込めないときの題名入りの枠でしか見ていない。パスは本番サイトのTMDB検索から取ったもの。
- プレビュー（vercel.app）の画面そのもの。
- プレビューでの記録。Supabaseの環境変数がProductionだけの場合、プレビューでは割合が出ない。試すならテスト用のSupabaseプロジェクトを使い、本番の集計に試した分を混ぜない。

## 9. 未決事項

- **サイト名。** 候補：KEEP OR CUT（推し。「カット」で映画らしさが出る）、KEEP OR GONE（映画の要素が伝わらないのが難点）、LAST FILM STANDING、ONE STAYS、REEL OR GONE、REEL OR DIE（DISC OR DIEに近すぎる）、FADE OUT。日本語の説明「映画二択サバイバル」を添える想定。名前・商標・Xのアカウント名・ハッシュタグが使えるかは未確認。
- 本数：16本だけか、32本のお題も作るか。勝ち抜きなら本数を変えてもロジックはそのまま動く（`survivalMatchCount = 本数 - 1`）が、画面の文言（「全15試合」など）と検証（`wins` の上限、`match_index` の上限62）を確認すること。
- 週替わりのお題の運用：お題の選定、公開日、過去のお題の扱い。
- 自動進行の2.4秒が適切か（実際に遊んで調整）。
- 共有画像のデザイン（新しいサイトの見た目に合わせる）。
- アクセス解析をどうするか（DISC OR DIEはPostHogで、トップの表示と結果到達だけを送っている）。
- 不正な大量投稿への対策（今は検証だけで、回数制限はない。DISC OR DIEの他の集計も同じ）。
