<h1 align="center">ふち</h1>

<p align="center">線が起伏を渡り、その切り口が鳴る。ブラウザで動く 2 分の作品。<br>三浦尊統、2026 年。Yuusuke Harada の規則にもとづく。</p>

<p align="center"><a href="README.md">English</a> | <b>日本語</b></p>

<p align="center"><a href="https://mikotomiura.github.io/what-the-rule-leaves-open/"><img alt="作品を 9 倍の速さにした動画。音はない" src="media/piece.gif" width="720"></a></p>
<p align="center"><sub>9 倍の速さ。音はない。</sub></p>

> 心の奥底に横たわる深淵と、行き場のない強い衝動。それらは外の世界へ連れ出された瞬間、現実という輪郭によって無残に削ぎ落とされる。私は自らの身を粉にしてその鋭さを丸め、この世界が受け止められる形へと押し込めなければならない。

## 見る・聞く

| | |
|---|---|
| [作品](https://mikotomiura.github.io/what-the-rule-leaves-open/) | 何もしなくても 2 分で流れ、また始めに戻る。触れると、線はそこへ寄り、形はへこみ、音が返る。音は一度触れると出る。`f` で全画面。 |
| [録画と音の例 6 本](https://mikotomiura.github.io/what-the-rule-leaves-open/recordings.html?lang=ja) | 作り手の言葉、作品と操作盤の録画、選択ごとの切り口の音。頁の中で日本語と英語を切り替えられる。 |
| [操作盤](https://mikotomiura.github.io/what-the-rule-leaves-open/workbench.html?lang=ja) | 下の 3 つの選択を 1 つずつ変えて確かめる頁。 |
| [前の版](https://mikotomiura.github.io/what-the-rule-leaves-open/alt/flow.html) | 点の数が 2 倍ずつ増える 10 本の帯から始まる。 |

どの頁も 1 つのファイルで、通信しない。WebGL2 と浮動小数の描画先が使えるパソコンのブラウザが要る。ヘッドホンか、低い音の出るスピーカーがよい。手元で開くときは、保管庫を落として `index.html` を開く。

## 規則が決めないこと

規則は、感情の 2 つの座標（快さと高ぶり）から起伏を作る。しかし、いくつの点で計算するか（格子）、傾きに上限がない所を丸めるか（丸め）、高さをどの尺度で書き出すか（書き出し）は決めていない。どれも、見えるものと聞こえるものを変える。

<p align="center"><img alt="操作盤の 5 つの状態の比べ" src="media/choices.png" width="820"></p>

## 版

1.2.0 で、作品の題を「ふち」（英題 *Brink*）とし、動きをなめらかに、絵を細かくした。触れずに流したときの音は前と同じ。1.0.0 と 1.1.0 の題は「規則が決めないこと」で、この題は保管庫の所在と報告の題に残る。

ファイルの説明と作り直し方は [README.md](README.md) にある。

## 作り方

主題、言葉、見て聞いて残すものを決めることは三浦が行った。コード、音の合成、英訳は、三浦の指示のもとで生成 AI（Claude）が書いた。場面の形の提案、値の計算、図も Claude による。コードの確認には Codex も使った。規則は Yuusuke Harada による（[10.21203/rs.3.rs-8696852/v1](https://doi.org/10.21203/rs.3.rs-8696852/v1)）。その数学は [10.5281/zenodo.23760676](https://doi.org/10.5281/zenodo.23760676) で調べた。

## 利用条件

コードは MIT（`LICENSE`）。作品の見え方と音、画像、録画、文は CC BY 4.0（`LICENSE-art`）。引用は `CITATION.cff` を見る。
