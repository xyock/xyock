# XYOCK — AIで学び、作り、成長する

<div align="center">

**コーディングと学習のための AI ワークスペース**

<a href="https://xyock.github.io/xyock/">
  <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="xyock 公式バッジ" width="260">
</a>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![GitHub](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)

[XYOCKを開く](https://xyock.github.io/xyock/) · [ヘルプ](https://xyock.github.io/xyock/help.html)

</div>

---

## 概要

XYOCKは、プログラミング、技術学習、アイデアの検討を支援するブラウザベースのAIチャットサービスです。シンプルなダークテーマのインターフェースと会話コンテキスト機能を備えています。

## 主な機能

- **AIチャット** — 質問やアイデアの検討、プログラミングのサポートに利用できます。
- **コード支援** — 複数のプログラミング言語でコードの作成や説明を依頼できます。
- **会話コンテキスト** — 以前のメッセージをもとに会話を続けられます。
- **設定の記憶** — 保存した設定をブラウザーに保存し、後のリクエストに利用できます。
- **シークレットチャット** — 通常の会話履歴とは分離されたチャットセッションを提供します。
- **会話履歴** — 認証とバックエンドの設定に応じて会話を保存し、再び開けます。
- **GitHubツール** — リポジトリ関連の作業をサポートします。
- **モデル選択** — サービスに設定されたAIモデルから選択できます。

## 使用技術

- HTML、CSS、JavaScript
- [Supabase](https://supabase.com/) — バックエンドとEdge Functions
- [Kilo AI](https://kilo.ai/) — モデルゲートウェイ
- [GitHub Pages](https://pages.github.com/) — フロントエンドのホスティング

## ローカルでの開発

リポジトリをクローンします。

```bash
git clone https://github.com/xyock/xyock.git
cd xyock
```

フロントエンドはブラウザーで `xyock.html` を開くか、ローカルの静的ウェブサーバーで実行できます。

### macOS ローカルコードエディターと実行環境

このリポジトリにはPistonベースのコード実行環境が含まれています。Docker DesktopとPython 3を用意し、リポジトリのフォルダーで次を実行してください。

```bash
chmod +x start-xyock.command
./start-xyock.command
```

起動後、`http://127.0.0.1:8000/` でローカルエディターを利用できます。信頼できないコードは実行しないでください。

## バックエンドのデプロイ

バックエンド関数は `supabase/functions/`、データベースマイグレーションは `supabase/migrations/` にあります。別のプロジェクトへデプロイする場合は、Supabaseプロジェクトと認証設定を自分の環境に合わせて構成してください。

**非公開APIキーやSupabaseのservice-roleキーをフロントエンドコードに含めないでください。** サーバー側シークレットと適切なRow Level Securityポリシーを使用してください。

## プライバシーとセキュリティ

- 保存した設定は現在のブラウザーの `localStorage` に保存され、他のデバイスへ自動同期されません。
- シークレットチャットはエンドツーエンド暗号化ではありません。パスワードや金融情報などの機密情報を入力しないでください。
- 会話履歴の利用可否は、設定された認証とデータベースポリシーに依存します。
- AIが生成したコードは、使用前に確認してテストしてください。

## プロジェクトの状態

XYOCKは開発を継続しているプロジェクトです。一部の連携機能やアカウント機能は実験的であり、利用可能かどうかは設定や開発状況によって変わる場合があります。

## コントリビューション

バグ報告、機能の提案、Pull Requestを歓迎します。問題を報告する際は、期待した動作、実際の動作、再現手順、使用しているブラウザーとOSを記載してください。

## ライセンス

現在、このリポジトリにはライセンスが指定されていません。ライセンスが追加されるまでは通常の著作権規則が適用され、再利用が自動的に許可されるわけではありません。

---

<div align="center">

<details>
  <summary>🌐 Languages / 言語を選択</summary>

  <p>
    <a href="./README.md">🇺🇸 English</a> ·
    <a href="./README.ko.md">🇰🇷 한국어</a> ·
    <a href="./README.ja.md">🇯🇵 日本語</a> ·
    <a href="./README.zh-CN.md">🇨🇳 简体中文</a>
  </p>
  <p>
    <a href="./README.es.md">🇪🇸 Español</a> ·
    <a href="./README.fr.md">🇫🇷 Français</a> ·
    <a href="./README.de.md">🇩🇪 Deutsch</a> ·
    <a href="./README.pt-BR.md">🇧🇷 Português (Brasil)</a>
  </p>
</details>

</div>
