# アイドル運営の達人 — MyWife!

アイドルグループ **「MyWife!」** のプロデューサーとして、2026年から毎年の経営判断を下し、ファン数と団結力のバランスを取りながらグループを頂点へ導く運営シミュレーションゲームです。

## ファイル構成（GitHub Pages 対応）

```text
.
├── index.html          # メインHTML（OGP・レスポンシブ対応）
├── style.css           # ダークステージ＆シャンパンゴールドUI＋合成レイヤーCSS
├── app.js              # ゲームロジック・レイヤー合成アバター・Web Audio BGM/SE
├── .nojekyll           # GitHub Pages 静的配信設定
└── assets/
    ├── hero-stage.jpg
    ├── member-mizuki.jpg
    ├── member-rin.jpg
    ├── member-kotone.jpg
    ├── member-nanako.jpg
    ├── event-marketing.jpg
    ├── event-scout.jpg
    ├── event-scandal.jpg
    ├── event-management.jpg
    ├── awakening-bg.jpg
    └── parts/                  # 追加メンバー用 透過PNG合成パーツ
        ├── hair-ponytail.png
        ├── hair-twintail.png
        ├── hair-wave.png
        ├── hair-short.png
        ├── hair-bun.png
        ├── acc-tiara.png
        ├── acc-ribbon.png
        ├── acc-sparkle.png
        └── acc-frame.png
```

## GitHub Pages での公開手順

1. `assets/` および `assets/parts/` にそれぞれの画像を配置します。
2. GitHub で新しいパブリックリポジトリを作成します。
3. このフォルダの中身をすべてアップロード（または `git push`）します。
4. リポジトリの **Settings > Pages** を開き、Source を `Deploy from a branch`、Branch を `main` / `/ (root)` にして **Save** をクリックします。
5. 1〜2分待つと `https://<ユーザー名>.github.io/<リポジトリ名>/` で公開されます。
