# レシピ

レシピ管理Webアプリです。Vanilla TypeScript、Vite、Firebase Authentication（匿名認証）、Cloud Firestoreで構成します。iPhoneのホーム画面とPCブラウザから、同じレシピを利用できます。

ログイン画面はありません。ブラウザごとの匿名UIDをFirestore Security Rulesに登録してアクセスを許可します。初期状態ではすべてのDBアクセスを拒否します。

## 手動設定と自動処理

| ユーザーが手動で行うこと | ソースコードで行うこと |
| --- | --- |
| FirebaseプロジェクトとWebアプリの作成 | Firebase初期化、設定値の存在確認 |
| 匿名認証の有効化、Firestore作成 | 認証状態の復元、必要時のみ匿名認証 |
| 環境変数の設定 | サーバー読み取りによる権限確認 |
| UIDの許可リスト編集、Rulesの公開 | 未登録画面・UIDコピー・再確認 |
| GitHubリポジトリとPagesの設定 | mainへのpush時の型チェック・ビルド・Pages公開 |
| iPhoneでホーム画面に追加 | Manifest、Service Worker、アイコンの生成・配信 |
| 名称マスタの編集と再デプロイ | 補完、名称検証、別名検索 |

Firebaseプロジェクトの作成、本番デプロイ、Rulesの公開は、このプロジェクト作成時には実行していません。

## 開発環境

Node.js 24.12以降の24系、npm、Gitを使用します。依存バージョンは`package-lock.json`に固定されています。

```sh
npm ci
```

`.env.example`を`.env.local`にコピーします。

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

```sh
# macOS / Linux
cp .env.example .env.local
```

次節のFirebase設定を済ませ、`.env.local`を編集したら起動します。

```sh
npm run dev
```

標準のURLは`http://localhost:5173/recipe-store/`です。ポートが使用中の場合はViteが表示するURLを使ってください。環境変数の変更後は開発サーバーを再起動します。

```sh
npm run typecheck
npm run build
npm run preview
```

本番ビルドは`dist/`に出力されます。プレビューの標準URLは`http://localhost:4173/recipe-store/`です。Service Workerは開発サーバーでは登録されず、本番ビルドのプレビューで確認できます。設定未入力でも型チェック・ビルドは可能ですが、アプリには設定不足の案内が表示されます。CIでは設定不足をビルド前に検出して停止します。

テストコード、テストフレームワーク、Firebase Emulator Suiteは導入していません。

作成時の依存監査では`npm audit --omit=dev`の指摘は0件です。開発依存全体には`vite-plugin-pwa → workbox-build → glob / minimatch`経由の中程度の指摘が4件あります。これらはビルド時のファイル探索に使う依存です。互換性を崩す強制更新は行っていません。将来の依存更新時に`npm audit`と本番ビルドで再確認してください。

## Firebaseの初期設定（手動）

1. [Firebase Console](https://console.firebase.google.com/)で、本アプリ専用のプロジェクトを作成します。Sparkプランを使用し、課金アカウントを関連付けません。Google Analyticsは不要です。
2. プロジェクトにWebアプリを追加します。Firebase Hostingの設定は不要です。表示されるWeb用の設定を控えます。
3. **Authentication → Sign-in method → 匿名**を有効にします。匿名ユーザーの自動削除は有効にしません。Identity Platformへのアップグレードは不要です。[匿名認証の公式手順](https://firebase.google.com/docs/auth/web/anonymous-auth)
4. Authenticationの設定で、必要に応じて承認済みドメインに`localhost`と`<owner>.github.io`（カスタムドメイン利用時はそのホスト名）を追加します。ドメイン欄にはプロトコルや`/recipe-store/`を入れません。
5. **Firestore Database → データベースを作成**で、Standardエディション、デフォルトのデータベース`(default)`、本番環境モードを選びます。利用場所に近いロケーションを選びます。テストモードによる全公開は使用しません。
6. 続くRulesの手順で、同梱の`firestore.rules`を公開します。`recipes`コレクションは最初の保存時に作成されるので、空ドキュメントを手動作成する必要はありません。

Sparkの無料枠内で使用する前提です。Firestoreには保存量・読み書き回数などの上限があります。利用量はConsoleで確認してください。TTL削除、バックアップ、復元など課金が必要な機能は使いません。[Firestoreの無料枠と上限](https://firebase.google.com/docs/firestore/quotas)

## 環境変数

`.env.local`にFirebase Consoleの値を設定します。

```dotenv
VITE_FIREBASE_API_KEY=WebアプリのapiKey
VITE_FIREBASE_AUTH_DOMAIN=プロジェクトID.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=プロジェクトID
VITE_FIREBASE_APP_ID=WebアプリのappId
VITE_BASE_PATH=/recipe-store/
```

4つのFirebase設定値はすべて必須です。StorageやMessagingは使わないため、`storageBucket`、`messagingSenderId`は不要です。

| 配信URL | `VITE_BASE_PATH` |
| --- | --- |
| `https://<owner>.github.io/recipe-store/` | `/recipe-store/` |
| `https://<owner>.github.io/別のリポジトリ名/` | `/別のリポジトリ名/`（英数字・`.`・`_`・`-`の名前を使用） |
| `https://<owner>.github.io/` またはカスタムドメインのルート | `/` |

値は先頭・末尾ともに`/`を付けます。既定値は`/recipe-store/`です。Manifestの`start_url`・`scope`・`id`、アイコン、JS/CSS、Service Workerのパスもこの値に連動します。画面遷移はDOMの切り替えだけなので、画面ごとのURLやGitHub Pages用の404回避スクリプトはありません。

FirebaseのWeb用APIキーとプロジェクトIDはブラウザに公開される設定値です。これらを隠すことではなく、Security Rulesでデータを保護します。管理者の秘密鍵、サービスアカウント、Googleアカウント情報、GitHub PATを環境変数・ソース・リポジトリに入れないでください。Firebase Admin SDKは使用していません。

## Security Rulesの公開（手動）

次のどちらかを使います。GitHub ActionsにはRulesのデプロイを含めていません。

### Firebase Consoleで公開する

Firestore Databaseの**ルール**タブに`firestore.rules`の全内容を貼り付け、公開します。以後Consoleで変更した内容は、手元の`firestore.rules`にも反映し、次のCLIデプロイで古い内容に戻さないようにします。

### Firebase CLIで公開する

CLIは管理者のPCで使用する開発用ツールです。アプリの実行依存には含めていません。

```sh
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
```

`YOUR_PROJECT_ID`は本アプリ専用のプロジェクトIDに置き換えます。コマンドは`firebase.json`があるディレクトリで実行します。`firebase init`は不要です。CLIのログイン情報をアプリのディレクトリにコピーしないでください。

Rulesでは`recipes/{recipeId}`だけにアクセスを許可し、その他のパスやサブコレクションは拒否します。書き込み時には保存フィールドと基本型も検査します。名称マスタの照合や配列内の入力検証はクライアントが担当し、認可とは分離しています。

## 新規端末の登録

1. 利用したいブラウザからアプリを開きます。
2. 認証状態の復元後、未認証の場合だけ匿名アカウントが発行されます。
3. 「この端末は未登録です」画面で**UIDをコピー**します。
4. `firestore.rules`の次の行を編集します。

```text
// 初期状態
return request.auth != null && request.auth.uid in [];

// 登録後の例。実際に画面に表示されたUIDへ置き換える。
return request.auth != null && request.auth.uid in [
  'PCブラウザのUID',
  'iPhoneのUID'
];
```

5. ConsoleまたはCLIでRulesを公開します。
6. アプリの**アクセス権限を再確認**を押します。Rulesの反映に少し時間がかかる場合は、時間を置いて再確認します。

アプリには許可リストの変更機能はありません。UIDが分かること自体ではログインや他端末への成りすましはできません。許可はFirebaseが検証する認証情報に対して適用されます。

同じ端末でもブラウザ・プロファイル・サイトのオリジンが異なれば、別UIDになります。Safariとホーム画面アプリも保存領域が異なる場合があるため、実際に利用するホーム画面アプリで表示されるUIDを登録してください。ローカル開発と本番URLも別登録です。プライベートブラウズは認証情報が失われやすいため、通常のブラウザを使います。

### アクセス権限の取り消し

対象UIDを許可リストから削除して、Rulesを再公開します。反映後、対象ブラウザの次のサーバー読み書きは拒否されます。リアルタイムリスナーを使用しないため、すでにメモリ上に読み込まれた画面を遠隔で消去することはできません。必要ならFirebase Authenticationのユーザー一覧から古い匿名アカウントも手動削除できます。

### サイトデータ削除・機種変更時

レシピの正本はFirestoreにあるため、ブラウザのキャッシュやサイトデータを削除してもDB内のレシピは消えません。認証情報が失われた場合は、新しいUIDを同じ手順で登録し、使わなくなったUIDを許可リストから削除します。アプリの再インストールやブラウザによる保存領域の削除でも、再登録が必要になる場合があります。

## GitHub PagesとActions（初回は手動）

1. GitHubにリポジトリを作成し、このプロジェクトをpushします。無料運用では公開リポジトリを使います。GitHub FreeのPagesは公開リポジトリに対応しています。[GitHub Pagesの提供条件](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
2. **Settings → Pages → Build and deployment → Source**を**GitHub Actions**にします。
3. **Settings → Secrets and variables → Actions → Variables → New repository variable**で次を登録します。GitHub Environmentの変数ではなく、Repository variablesを使用します。

| 変数名 | 値 |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `.env.local`と同じapiKey |
| `VITE_FIREBASE_AUTH_DOMAIN` | 同じauthDomain |
| `VITE_FIREBASE_PROJECT_ID` | 同じprojectId |
| `VITE_FIREBASE_APP_ID` | 同じappId |

4. `main`へpushするか、Actionsの**Deploy to GitHub Pages → Run workflow**を実行します。
5. 成功後、Pagesの公開URLを開き、そのブラウザのUIDを登録します。

ワークフローは公式ActionsでNode.js 24のセットアップ、`npm ci`、型チェック、Viteビルド、成果物アップロード、Pagesデプロイを行います。`VITE_BASE_PATH`は`configure-pages`が返す公開先のパスから自動設定するため、Actionsの変数には登録不要です。Firebase用の管理者トークンやGitHub PATは不要です。[ViteのGitHub Pages手順](https://vite.dev/guide/static-deploy.html#github-pages)

環境変数の変更後はビルドを再実行します。Firebase ConsoleでRulesを更新しただけでは、Webアプリの再ビルドは不要です。ソースやWebアプリ自体は公開されますが、FirestoreのレシピはRulesで許可されたUIDだけが読み書きできます。

## iPhoneでホーム画面に追加

1. SafariでHTTPSの公開URLを開きます。
2. 共有メニューから**ホーム画面に追加**を選びます。OSによって「Webアプリとして開く」が表示される場合は有効にします。
3. ホーム画面のアイコンから起動します。未登録画面が出たら、その画面のUIDを登録します。

`display: standalone`、Apple Touch Icon、セーフエリア、16px以上の入力文字サイズを設定しています。暫定アイコンは`public/icons/`にあります。

新しいService Workerが検出されると更新ボタンが表示されます。編集中は破棄確認を行い、保存・削除処理中は更新できません。Service Workerがキャッシュするのはアプリの静的ファイルだけです。Firebase AuthenticationやFirestoreの通信は独自にキャッシュしません。起動・読み取り・保存にはインターネット接続が必要です。

## レシピの使い方とデータ

- 一覧で新規登録、タイトル選択で詳細表示、詳細から編集・削除できます。
- レシピ名、食材名、調味料名、手順を部分一致で検索します。名称マスタの別名、ひらがな／カタカナ、全角／半角、英字の大小文字も考慮します。検索はメモリ内で完結します。
- 食材・調味料は候補をタップ／クリックするか、上下キーとEnter、Tabで選択できます。候補選択時には正式名称が入ります。
- 保存時には正式名称との完全一致が必要です。別名だけの入力や正式名称の前後の空白はエラーになります。候補選択後に変更した場合も再検証します。
- 食材と調味料は0件でも保存できます。完全に空の行は除外します。調味料のグループだけを選んだ行など、不完全な行はエラーです。手順の空行は除外し、1件以上必要です。
- 詳細では調味料をA〜Z、グループなしの順に表示します。各グループ内の順序、食材と手順の順序は保存時のままです。
- 別端末の変更は、一覧の**再読み込み**またはアプリの再起動で取得します。自動同期は行いません。同じレシピを複数端末で編集した場合は、最後に成功した保存内容が反映されます。
- 通信失敗時はフォームの入力を残します。再読み込みすると未保存の入力は失われます。新規登録の再試行では同じドキュメントIDを使い、同じフォームからの重複保存を防ぎます。

Firestoreでは`recipes/{自動生成ID}`に`title`、`ingredients`、`seasonings`、`steps`だけを保存します。`id`はドキュメントIDを使用し、ドキュメント内には保存しません。

FirestoreにはFirebase JavaScript SDKのモジュラーAPIである`firebase/firestore/lite`を使います。Liteの読み取りは毎回サーバーへ接続し、オフラインの書き込み待ち行列や永続キャッシュはありません。起動時の全件取得をそのままアクセス権限確認として使い、重複した読み取りを避けます。成功した保存・削除はメモリにも反映します。[Firestore Liteの仕様](https://firebase.google.com/docs/firestore/solutions/firestore-lite)

## 名称マスタの追加・変更

食材は`src/masters/ingredients.ts`、調味料は`src/masters/seasonings.ts`を編集します。

```typescript
{ name: 'ほうれん草', aliases: ['ほうれんそう', 'ホウレンソウ'] }
```

`name`は保存される正式名称、`aliases`は補完と検索専用の別名です。正式名称はマスタ内で重複させず、意味の違う食材を同じ名前にまとめないでください。編集後は型チェック・ビルドを行い、`main`へpushして再デプロイします。

**正式名称を変更しても、既存のレシピデータは自動的に変更されません。** 旧名称のレシピも閲覧できますが、編集・保存時には現行マスタの正式名称に選び直す必要があります。既存データで使っている名称は残すか、レシピを順次修正してください。別名や検索用の正規化文字列をDBに保存することはありません。

## ファイル構成

```text
src/
  main.ts                 起動・画面切り替え・メモリ上のレシピ管理
  firebase.ts             環境設定・Firebase初期化
  auth.ts                 認証状態の復元・匿名認証
  recipes.ts              Firestore読み書き・権限確認
  types.ts                データ型
  masters/                食材・調味料名称の定数
  utils/                  補完・検索・入力検証・エラー表示文
  views/                  一覧・共通フォーム・詳細
  style.css               PC/iPhone用の最小限のCSS
public/icons/             PNGとSVGの暫定アイコン
.github/workflows/        GitHub Pagesの自動デプロイ
firestore.rules           UID許可リストとDBのアクセス制御
firebase.json             Rulesの手動デプロイ設定
vite.config.ts            baseとPWA設定
```

UIフレームワーク、独自バックエンド、Cloud Functions、管理画面、オフライン同期、自動テストはありません。

## 実接続後の確認項目

型チェックとビルドだけでは、外部サービスやiPhone実機の挙動は検証できません。初期設定後に以下を確認してください。

- 未登録UIDではDBアクセスが拒否され、登録後の再確認で一覧が開くこと。
- 再起動してUIDが維持されること。権限不足と通信エラーが別の案内になること。
- 新規登録・編集・削除、別名検索、空行や不完全行の検証が動くこと。
- 別端末で再読み込みすると更新が反映されること。
- UIDを許可リストから削除すると、次の読み書きが拒否されること。
- iPhoneで候補をタップでき、横スクロールせず、ホーム画面から独立表示できること。
- Pagesのリポジトリ配下でアイコン・Manifest・Service Workerが正常に読み込まれること。

サイトデータ削除の確認は、新UIDの再登録が可能な状態で行ってください。
