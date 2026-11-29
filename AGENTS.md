# Mochi Quest 開発ガイド

Mochi Quest 2 は、ゲーム本体のこのリポジトリと、非公開の [設計Wiki `ishida-konbu/mochi-quest-design`](https://github.com/ishida-konbu/mochi-quest-design) を使って開発する。世界設定・物語・仕様・開発ロードマップ・検版記録の正本は設計Wikiに置く。

## 着手前

1. 両リポジトリの対象ブランチと参照したコミットを確認する。ローカルではゲームの外に `mochi-quest-design` を別にチェックアウトする。別の worktree などで見つからなければ、認証済みの GitHub 接続から参照する。必要な Wiki を読めない場合は、実装を始める前に不足しているアクセスを報告する。
2. Wiki の [AGENTS.md](https://github.com/ishida-konbu/mochi-quest-design/blob/main/AGENTS.md)、[索引](https://github.com/ishida-konbu/mochi-quest-design/blob/main/wiki/index.md)、[設計決定](https://github.com/ishida-konbu/mochi-quest-design/blob/main/wiki/decisions.md)、[実装ロードマップ](https://github.com/ishida-konbu/mochi-quest-design/blob/main/wiki/implementation-roadmap.md) を読む。該当する設定・仕様と受け入れ条件をたどり、ゲームのコード・データ・テストと照合する。
3. セッションでのユーザーの最新指示を優先する。ロードマップに沿って進める依頼では、該当フェーズと完了条件に従う。設定や既存挙動との食い違いは、ユーザーが決めた内容と実装で観察した事実を区別して Wiki に記録する。

## 変更と完了

- 同じ開発作業で、本体の実装・データ・テストと、Wiki の該当ページを対応させる。設定・仕様は所有ページ、優先順位・進み具合はロードマップに反映する。仕様の変更がない実装でも、Wiki の変更ログに本体の変更、対象版、検証結果、未検証点を残す。設計のみの依頼でも本体を調べ、Wiki に照合した版と実装への影響を記録する。
- 両リポジトリの差分と参照リンクを確認し、両方の変更先と残作業を報告する。片側の反映が残る場合はその状態を明示する。
- 公開リポジトリには実装・実行時に必要なゲーム内データ・プレイヤー向け手引き・ライセンス等を置く。非公開の設計本文、制作中の資料、検版記録は Wiki 側で管理し、公開側のコミット・PR・配信物への転載を避ける。
