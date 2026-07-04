# LLM 事前学習の可視化 (llm-pretraining-viz)

[bbycroft/llm-viz](https://github.com/bbycroft/llm-viz)(日本語版: `../llm-visualization`)の姉妹アプリ。
llm-viz が「推論時にモデル内部で何が起きるか」を可視化するのに対し、こちらは
**モデルがどうやって作られるか = 事前学習パイプライン** をステップごとに解説付きで可視化する学習教材。

## ステップ構成

1. イントロ(次トークン予測とは)
2. データ収集
3. クリーニングとフィルタリング
4. トークン化 (BPE)
5. バッチ作成(入力と 1 トークンシフトした正解)
6. 順伝播
7. 損失計算(交差エントロピー)
8. 逆伝播
9. パラメータ更新(勾配降下・学習率スケジュール)
10. 学習ループと損失曲線
11. スケーリング則とポストトレーニングへの接続

## 起動

```bash
npm install
npm run dev   # http://localhost:3003 (llm-viz 日本語版は 3002)
```

## 技術構成

- Next.js 14 (App Router) + TypeScript + Tailwind CSS
- ビジュアルはすべて SVG + requestAnimationFrame(`lib/useTime.ts`)によるアニメーション
- 各ステップの図: `components/visuals.tsx` / 解説文: `components/stepsData.tsx`

個人学習用・非公開。
