# jp-postal-code-api

日本郵便が公開している郵便番号データから、郵便番号ごとの静的な JSON ファイルを作り、Amazon S3 と CloudFront で配信する Web API です。データは GitHub Actions で毎日更新します。

レスポンスの形式は [ttskch/jp-postal-code-api](https://github.com/ttskch/jp-postal-code-api) の v1 と互換で、エンドポイントのホスト名を差し替えるだけで移行できます。

English summary is at the [end of this file](#english-summary).

## エンドポイント

```
https://postal-code-api.porta-gate.jp/api/v1/{郵便番号7桁}.json
```

- 郵便番号はハイフンなしの7桁で指定します。
- 存在しない郵便番号には `404` と `{"error":"Not Found"}` を返します。
- `Access-Control-Allow-Origin: *` を返すため、ブラウザから直接呼び出せます。
- `Cache-Control: public, max-age=86400` を付けて配信します。

## 使い方

`100-0014`（東京都千代田区永田町）の例です。

```
GET https://postal-code-api.porta-gate.jp/api/v1/1000014.json
```

```json
{
  "postalCode": "1000014",
  "addresses": [
    {
      "prefectureCode": "13",
      "ja": { "prefecture": "東京都", "address1": "千代田区", "address2": "永田町", "address3": "", "address4": "" },
      "kana": { "prefecture": "トウキョウト", "address1": "チヨダク", "address2": "ナガタチョウ", "address3": "", "address4": "" },
      "en": { "prefecture": "Tokyo", "address1": "Chiyoda-ku", "address2": "Nagatachou", "address3": "", "address4": "" }
    }
  ]
}
```

1つの郵便番号が複数の住所にまたがる場合、`addresses` に複数の要素が入ります（例: `6180000` は京都府乙訓郡大山崎町と大阪府三島郡島本町）。

大口事業所個別番号では、`address3` に番地、`address4` に事業所名が入ります。カナは事業所名だけで、英語表記は空です。

```json
{
  "postalCode": "1008111",
  "addresses": [
    {
      "prefectureCode": "13",
      "ja": { "prefecture": "東京都", "address1": "千代田区", "address2": "千代田", "address3": "１−１", "address4": "宮内庁" },
      "kana": { "prefecture": "", "address1": "", "address2": "", "address3": "", "address4": "クナイチヨウ" },
      "en": { "prefecture": "", "address1": "", "address2": "", "address3": "", "address4": "" }
    }
  ]
}
```

`/api/v1/meta.json` には、生成日時、郵便番号の件数、元データの `Last-Modified` が入ります。日次更新の死活確認に使えます。

## 配信データの仕様

| フィールド | 内容 |
|---|---|
| `postalCode` | 7桁の郵便番号 |
| `addresses[].prefectureCode` | 都道府県コード（JIS X 0401、2桁） |
| `addresses[].ja` / `kana` / `en` | 日本語、カナ、英語の表記。`prefecture`（都道府県）、`address1`（市区町村）、`address2`（町域）、`address3`（番地、事業所のみ）、`address4`（事業所名、事業所のみ） |

町域（`address2`）は次の規則で整えます。規則は ttskch/jp-postal-code-api に合わせています。

- 括弧書きの補足を除きます（`大通西（１〜１９丁目）` は `大通西`）。
- `以下に掲載がない場合`、`○○一円`、複数の町域を `、` で並べたものは空にします。
- `○○の次に番地がくる場合` は空にします（ttskch/jp-postal-code-api はこの文言をそのまま出力します）。
- 1つの郵便番号に同じ市区町村の行が複数あり、町域のある行とない行が混在する場合は、町域のある行を残します。
- 英語表記は、ローマ字データの日本語表記が住所データと一致した住所にだけ付けます。

ttskch/jp-postal-code-api との違いは次のとおりです。それ以外は同じ出力になることを、無作為に選んだ200件の比較で確かめています。

- `○○の次に番地がくる場合` を町域として出力しません。
- 英語表記の末尾の空白を除きます（`Nagatachou ` ではなく `Nagatachou`）。
- 住所データのカナに含まれるハイフンは、日本郵便の UTF-8 版データと同じ U+2212（`−`）です（ttskch/jp-postal-code-api は U+FF0D の `－`）。
- 同じ内容の住所が重複して並ぶことはありません。

### 制限事項

元データの性質による制限です。

- 大口事業所個別番号のカナは事業所名だけで、促音と拗音は大書きです（`クナイチヨウ`）。英語表記はありません。
- ローマ字データは町域の日本語表記が17文字、ローマ字が35文字を超えると途中で切れています。そのため、名称の長いビルの郵便番号には英語表記が付かず、一部の英語表記は途中で切れています。
- ローマ字データの更新は年1回程度です。直近に市町村の変更があった住所には英語表記が付きません。

## データの出典と利用条件

日本郵便株式会社の[郵便番号データダウンロード](https://www.post.japanpost.jp/zipcode/download.html)で公開されている次のファイルを使います（2026年12月に確認した URL）。

| データ | 説明ページ | ダウンロード URL | 文字コード |
|---|---|---|---|
| 住所の郵便番号（1レコード1行、UTF-8形式） | [utf-zip.html](https://www.post.japanpost.jp/zipcode/dl/utf-zip.html) | `https://www.post.japanpost.jp/service/search/zipcode/download/utf/zip/utf_ken_all.zip` | UTF-8 |
| 住所の郵便番号（ローマ字） | [roman-zip.html](https://www.post.japanpost.jp/zipcode/dl/roman-zip.html) | `https://www.post.japanpost.jp/service/search/zipcode/download/roman/KEN_ALL_ROME.zip` | Shift_JIS |
| 事業所の個別郵便番号 | [index-zip.html](https://www.post.japanpost.jp/zipcode/dl/jigyosyo/index-zip.html) | `https://www.post.japanpost.jp/service/search/zipcode/download/office/zip/jigyosyo.zip` | Shift_JIS |
| （予備）住所の郵便番号（読み仮名小書き） | [kogaki-zip.html](https://www.post.japanpost.jp/zipcode/dl/kogaki-zip.html) | `https://www.post.japanpost.jp/service/search/zipcode/download/kogaki/zip/ken_all.zip` | Shift_JIS |

`www.post.japanpost.jp/zipcode/...` の旧 URL は `www.post.japanpost.jp/service/search/zipcode/download/...` へ転送されます。ダウンロード URL は転送先のパスを直接指定しています。

利用条件は各データの説明ページに次のとおり記載されています。

- 住所の郵便番号（[utf-readme.html](https://www.post.japanpost.jp/zipcode/dl/utf-readme.html)）、ローマ字（[readme_ro.html](https://www.post.japanpost.jp/zipcode/dl/readme_ro.html)）: 「郵便番号データに限っては日本郵便株式会社は著作権を主張しません。自由に配布していただいて結構です。」
- 事業所の個別郵便番号（[jigyosyo/readme.html](https://www.post.japanpost.jp/zipcode/dl/jigyosyo/readme.html)）: 「大口事業所個別番号データに限っては日本郵便株式会社は著作権を主張しません。自由に配布していただいて結構です。日本郵便株式会社への許諾も必要ありません。」

テスト用フィクスチャ（`test/fixtures/`）は、これらのファイルから数十行を元の文字コードのまま抜き出したものです。

## 仕組み

```
日本郵便 (zip) --[GitHub Actions: 毎日 03:00 JST]--> pnpm build:data --> dist/api/v1/*.json
    --> aws s3 sync (api/ のみ, --delete) --> S3 (非公開) --> CloudFront (OAC) --> 利用者
```

1. `pnpm build:data` が3つの zip をダウンロードし、CSV を読み、郵便番号ごとの JSON を `dist/api/v1/` に書きます。
   - 旧形式の住所データやローマ字データでは、長い町域が複数行に分割されています。括弧が閉じるまで同じ郵便番号の行を連結して1件に戻します。
   - Shift_JIS の `～`（U+FF5E）と `－`（U+FF0D）は、UTF-8 版と同じ `〜`（U+301C）と `−`（U+2212）に揃えます。ローマ字データを日本語表記で突き合わせるためです。
   - 生成した郵便番号が10万件未満のときは何も書かずに失敗します。元データの異常で配信中のデータを消さないためです。
   - 内容が変わったファイルだけを書き換えます。前回の `dist/api` を Actions のキャッシュから復元するので、`aws s3 sync` は変更のあったファイルだけをアップロードします。
2. `aws s3 sync dist/api/ s3://<bucket>/api/ --delete` でアップロードし、`/api/*` の CloudFront キャッシュを無効化します。
3. 404 用の `errors/404.json` は Terraform が管理し、`api/` の外に置きます。同期の `--delete` で消えないようにするためです。

## ローカルでの実行

Node.js 26 以上と pnpm 12 が必要です（`.nvmrc` と `package.json` の `packageManager`）。

```sh
pnpm install
pnpm build:data            # dist/api/v1/ に約14万3千ファイルを生成
pnpm build:data --help     # オプション一覧
```

ダウンロード済みのファイルを使う場合は、`--ken-all`、`--romaji`、`--jigyosyo` に zip または CSV のパスを渡します。`--legacy-ken-all` を付けると、UTF-8 版ではなく Shift_JIS の `ken_all.zip` を使います。

| コマンド | 内容 |
|---|---|
| `pnpm lint` | Biome による lint と書式の検査 |
| `pnpm format` | Biome による自動修正 |
| `pnpm typecheck` | TypeScript の型検査 |
| `pnpm test` | Vitest（ネットワークに接続しません） |

## インフラ（Terraform）

| パス | 内容 |
|---|---|
| `infra/modules/postal-code-api/` | S3 バケット、CloudFront、独自ドメイン（任意）、GitHub Actions 用 IAM ロールを作る再利用可能なモジュール |
| `infra/envs/porta-gate-prod/` | 公開エンドポイント（`postal-code-api.porta-gate.jp`）の環境設定。自分の環境を作るときの見本 |

モジュールが作るものは次のとおりです。

- 非公開の S3 バケット（パブリックアクセスをすべてブロック、SSE-S3、バージョニングなし）
- CloudFront ディストリビューション（OAC、静的 JSON 向けキャッシュポリシー、CORS、403 と 404 を JSON の 404 に変換）
- `domain_name` と `hosted_zone_id` を指定したとき: us-east-1 の ACM 証明書、DNS 検証レコード、Route 53 の A と AAAA のエイリアス
- GitHub Actions の OIDC で引き受ける IAM ロール（`api/*` への `s3:PutObject` と `s3:DeleteObject`、バケットへの `s3:ListBucket`、ディストリビューションへの `cloudfront:CreateInvalidation` のみ）。OIDC プロバイダはアカウントに既存のものを `github_oidc_provider_arn` で渡します。

### 自分の AWS アカウントへの配備

本リポジトリをフォークし、自分の AWS アカウントへ配信を構築する手順です。モジュールはアカウント固有の値をすべて変数で受け取ります。

1. `infra/envs/porta-gate-prod/` を `infra/envs/<環境名>/` として複製します。
2. 次の値を自分のアカウントのものに書き換えます。

   | ファイル | 書き換える値 |
   |---|---|
   | `versions.tf` | `backend "s3"` の `bucket`、`key`、`region`、`profile` |
   | `providers.tf` | `profile`、`allowed_account_ids`、`default_tags` のタグ |
   | `main.tf` | `bucket_name`（全世界で一意）、`domain_name`、`hosted_zone_id`（Route 53 のゾーン。独自ドメインが不要なら両方とも省略）、`github_oidc_provider_arn`、`github_oidc_subjects` |

   - アカウントに GitHub の OIDC プロバイダ（`token.actions.githubusercontent.com`）がない場合は、モジュールの外で作成してから ARN を渡します。
   - ワークフローを別の仕組みで動かす場合は `create_github_actions_role = false` でロールを作りません。
   - ACM 証明書は us-east-1 に作るため、`aws.us_east_1` のプロバイダ別名を渡します。
   - 見本の環境は state のロックに S3 のネイティブロック（`use_lockfile`）を使うため、Terraform 1.10 以上が必要です（モジュール自体は 1.6 以上）。
3. `terraform init`、`plan`、`apply` を実行します。
4. フォークのリポジトリに、次のリポジトリ変数を設定します。

### リポジトリ変数

更新ワークフロー（`.github/workflows/update.yml`）は次の Actions 変数を読みます。値は `terraform output` で確認できます。シークレットは不要です。

| 変数 | 値 |
|---|---|
| `POSTAL_CODE_API_ROLE_ARN` | `github_actions_role_arn` |
| `POSTAL_CODE_API_BUCKET` | `bucket_name` |
| `POSTAL_CODE_API_DISTRIBUTION_ID` | `distribution_id` |
| `POSTAL_CODE_API_AWS_REGION` | 任意。バケットのリージョン（既定は `ap-northeast-1`） |

```sh
cd infra/envs/<環境名>
gh variable set POSTAL_CODE_API_ROLE_ARN --repo <組織>/<リポジトリ> --body "$(terraform output -raw github_actions_role_arn)"
gh variable set POSTAL_CODE_API_BUCKET --repo <組織>/<リポジトリ> --body "$(terraform output -raw bucket_name)"
gh variable set POSTAL_CODE_API_DISTRIBUTION_ID --repo <組織>/<リポジトリ> --body "$(terraform output -raw distribution_id)"
gh workflow run update.yml --repo <組織>/<リポジトリ>
```

変数が未設定のままスケジュール実行が走った場合、ワークフローは「変数が未設定」と表示して失敗するだけで、データは変更しません。

初回の実行は約14万3千ファイルをすべてアップロードします。2回目以降は前回のビルドをキャッシュから復元するため、変更のあったファイルだけをアップロードします。S3 の内容とキャッシュがずれた疑いがあるときは、手動実行で `full_upload` を有効にすると、キャッシュを使わずに全ファイルをアップロードします。

公開リポジトリのスケジュール実行は、60日間リポジトリに動きがないと GitHub に無効化されます。`update.yml` の `keepalive` ジョブがスケジュール実行のたびにワークフローを有効化し直して、これを防ぎます。

### GitHub OIDC の `sub` の形式

リポジトリによって、OIDC の `sub` の形式が異なります。組織とリポジトリの ID が入った `repo:<組織>@<組織ID>/<リポジトリ>@<リポジトリID>:ref:refs/heads/main` の形式と、ID の入らない `repo:<組織>/<リポジトリ>:ref:refs/heads/main` の形式があります。実際の形式は次のコマンドの `sub_claim_prefix` で確かめ、`github_oidc_subjects` に指定します。

```sh
gh api repos/<組織>/<リポジトリ>/actions/oidc/customization/sub
```

### 1つのリポジトリから複数の環境へ配備する

GitHub Environments（例: `production`、`staging`）を作り、環境ごとに上記の変数を設定します。`update.yml` の `update` ジョブに次を追加します。

```yaml
strategy:
  matrix:
    target: [production, staging]
environment: ${{ matrix.target }}
```

Environment を使うと OIDC の `sub` の末尾が `:environment:<環境名>` に変わります。各環境の `github_oidc_subjects` もこの形式に変えて `apply` し直してください。

キャッシュのキー（`dist-api-`）は `dist-api-${{ matrix.target }}-` のように配備先ごとに分けます。共有すると、一方の配備先で同期に失敗したときに、もう一方が保存したキャッシュで差分が消え、失敗した側へ再アップロードされなくなるためです。

## クレジット

- このプロジェクトは [ttskch/jp-postal-code-api](https://github.com/ttskch/jp-postal-code-api)（MIT License）の設計と変換規則を TypeScript に移植したものです。レスポンス形式も同プロジェクトの v1 に合わせています。
- ttskch/jp-postal-code-api は [madefor/postal-code-api](https://github.com/madefor/postal-code-api) に着想を得たプロジェクトです。両プロジェクトに敬意を表します。
- 郵便番号データは日本郵便株式会社が公開しているものです。

## ライセンス

[MIT](LICENSE)。郵便番号データの利用条件は[データの出典と利用条件](#データの出典と利用条件)を参照してください。

## English summary

**jp-postal-code-api** serves Japanese postal code data as static JSON files: `https://postal-code-api.porta-gate.jp/api/v1/{7-digit postal code}.json`. Responses are compatible with [ttskch/jp-postal-code-api](https://github.com/ttskch/jp-postal-code-api) v1 (`postalCode`, `addresses[]` with `prefectureCode` and `ja` / `kana` / `en` notations). CORS is open to any origin, and unknown codes return `404` with a JSON body.

- A GitHub Actions workflow downloads Japan Post's data every day at 03:00 JST (UTF-8 address data, romaji data and large-business codes), builds one JSON file per postal code with TypeScript, syncs them to a private S3 bucket and invalidates CloudFront.
- The infrastructure is a reusable Terraform module (`infra/modules/postal-code-api`): S3 + CloudFront with OAC, optional custom domain (ACM in us-east-1 + Route 53), and an IAM role for GitHub Actions OIDC. See the section above for deploying it to your own AWS account.
- Development: Node.js 26+, pnpm 12, `pnpm build:data`, `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- Japan Post states that it does not claim copyright on this postal code data and that it may be redistributed freely.
- Ported from ttskch/jp-postal-code-api, which was inspired by madefor/postal-code-api. MIT License.
