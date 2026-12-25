"""概念の地図の唯一の元。map.jsonld と workbench.html（操作盤と地図）、作品 index.html、比べた別の版 alt/flow.html を作る（python3 tools/build.py）。番号は論文の PDF（paper/main.aux）の番号。"""
import json, pathlib, re, sys
# id, 表示名, 種類, x(段), y, 説明
N = [
 ("maker","作り手","Agent",-1.75,-0.92,"規則が決めないことを決める人。"),
 ("V","感情価 V","Input",-1.75,0.62,"入力。-1 から 1。"),
 ("A","覚醒度 A","Input",-1.75,-0.02,"入力。-1 から 1。"),
 ("s","振幅 s","Parameter",-1.05,0.92,"起伏の深さ。0.06 から 0.30。"),
 ("gamma","冪 γ","Parameter",-1.05,0.36,"起伏を整形する符号つきの冪。0.9 から 2.6。"),
 ("f","周波数 f","Parameter",-1.05,-0.2,"領域 1 つあたりの波の数。3 から 7。"),
 ("eps","平滑化 ε","Decision",-1.05,-0.78,"ゼロの線の近くを丸める幅。"),
 ("H","起伏 H","Surface",-0.3,0.3,"高さの地図。画面の面と、鳴っている音の元。"),
 ("scale","共通の尺度","Decision",-0.3,-0.92,"全作品で 1 つにそろえた高さの尺度。"),
 ("minmax","min-max の書き出し","Operation",-0.3,0.95,"1 枚ごとに最小を 0、最大を 1 にそろえる。"),
 ("grid","格子 N","Measurement",0.42,-0.3,"面を何点で計算するか。"),
 ("edge","領域の端","Measurement",0.42,-0.86,"f が整数でも半整数でもないと、継ぎ目に段差ができる。"),
 ("slope","最も急な傾き","Descriptor",1.05,0.36,"面の傾きの最大値。"),
 ("C","周波数の重心","Descriptor",1.05,-0.2,"振幅で重みを付けた周波数の平均。重みをパワーにすると、格子ではほとんど動かない。"),
 ("Cb","帯域を決めた重心","Descriptor",1.05,-0.78,"重みを 2 乗にし、決めた周波数までで測る重心。"),
 ("Sq","粗さ Sq","Descriptor",1.05,0.92,"高さの標準偏差。"),
 ("acc","分類の精度","Descriptor",1.75,0.5,"2 つの群の面を分類器が見分ける割合。"),
 ("feel","人の感じ方","Outside",1.75,-0.6,"どの線もつながっていない。論文は人での実験をしておらず、何も述べていない。"),
]
D,E,M="決める","消す","測る"
R = [
 ("V",D,"s","定義","式 (1)","s = 0.06 + 0.24 q、q = (1 − V)/2。V だけが s を決める。"),
 ("V",D,"gamma","定義","式 (1)","γ は V と A の両方で決まる。V の重みは 0.35。"),
 ("A",D,"gamma","定義","式 (1)","γ は V と A の両方で決まる。A の重みは 0.65。"),
 ("A",D,"f","定義","式 (1)","f = 3 + 4p、p = (A + 1)/2。"),
 ("f",D,"gamma","定理","命題 1","f と s を選ぶと γ は決まる。母数は 3 つ、自由度は 2 つ。"),
 ("s",D,"gamma","定理","命題 1","f と s を選ぶと γ は決まる。母数は 3 つ、自由度は 2 つ。"),
 ("s",D,"H","定義","節 2","高さは s · sign(F)|F|^(1/γ)。"),
 ("gamma",D,"H","定義","節 2","高さは s · sign(F)|F|^(1/γ)。"),
 ("f",D,"H","定義","式 (3)","場 F は周波数 f の正弦の積からできる。"),
 ("minmax",E,"s","定理","命題 2","1 枚ごとにそろえると s はちょうど約分で消える。"),
 ("Sq",M,"s","定理","命題 A.4","粗さは s に比例する。"),
 ("Sq",M,"gamma","定理","命題 A.4","標本の値が 0 について対称なら、粗さは γ とともに減らない。"),
 ("slope",M,"grid","定理","命題 A.2","γ > 1 では、最も急な傾きは N^(1−1/γ) の速さで増える。格子によらない値はない。"),
 ("eps",E,"grid","定理","命題 A.3","丸めると、傾きの上限が格子によらなくなる。代わりに形が最大 ε^(1/γ) 変わる。"),
 ("C",M,"f","定理","定理 A.8 (iii)","1 次元で γ = 1、f が整数で N > 2f なら、重心はちょうど f。"),
 ("C",M,"grid","定理","定理 A.8 (i)","1 次元で γ > 1、位相 0 なら、重心は N^(1−1/γ) の速さで増える。"),
 ("C",M,"grid","予想","予想 1","4 オクターブを重ねた面では、γ < 1 でも重心は格子とともに増え続ける。証明はない。"),
 ("C",M,"edge","定理","系 A.9","1 次元で γ = 1、継ぎ目に段差があると、重心は N / log N の速さで増える。"),
 ("C",M,"edge","計算","表 2 の行 4","4 オクターブを重ねた面でも、f が整数でないと γ ≤ 1.25 で増え方が速くなる（N ≤ 4096）。"),
 ("Cb",E,"grid","定理","命題 4","周期的で帯域が限られた面なら、値は格子によらない。"),
 ("Cb",E,"edge","計算","表 2 の行 4","帯域を決めて 2 乗で重み付けすると、端による増え方は小さくなる。無くなるわけではない。"),
 ("acc",M,"Sq","実験","表 1","意図した違いが粗さに届いたかを確かめる。向きと順序は小さな失敗を除いて予測どおり。"),
 ("acc",M,"C","実験","表 1","意図した違いが重心に届いたかを確かめる。面が感情を伝えるかは確かめない。"),
 ("maker",D,"eps","作り手の決定","節 6","ε は、作れる最小の形の大きさなどから作り手が選ぶ。"),
 ("maker",D,"scale","作り手の決定","節 6","尺度を選ぶことは、連作がどの深さの違いを残すかを選ぶこと。"),
 ("maker",D,"Cb","作り手の決定","節 6","どの周波数までを「面の周波数」と呼ぶかを選ぶ。"),
]
ids={n[0] for n in N}
assert len(ids)==len(N) and all(r[0] in ids and r[2] in ids for r in R)
assert not any("feel" in (r[0],r[2]) for r in R)
doc={"@context":{"@vocab":"urn:affective-relief-map:","label":{"@id":"http://www.w3.org/2000/01/rdf-schema#label","@language":"ja"},
  "note":{"@id":"http://www.w3.org/2000/01/rdf-schema#comment","@language":"ja"},
  "subject":{"@type":"@id"},"object":{"@type":"@id"},"source":{"@type":"@id"}},
 "@id":"urn:affective-relief-map:sound-v0","source":"https://doi.org/10.5281/zenodo.23760676",
 "@graph":[{"@id":"urn:affective-relief-map:"+i,"@type":t,"label":l,"note":d,"x":x,"y":y} for i,l,t,x,y,d in N]+
 [{"@id":f"urn:affective-relief-map:r{k+1}","@type":"Relation","subject":"urn:affective-relief-map:"+a,"relation":r,
   "object":"urn:affective-relief-map:"+b,"basis":g,"ref":ref,"statement":st} for k,(a,r,b,g,ref,st) in enumerate(R)]}
ROOT=pathlib.Path(__file__).resolve().parent.parent
t=(ROOT/"web/template.html").read_text()
core=(ROOT/"web/core.js").read_text()
words={k:json.loads((ROOT/f"web/words.{k}.json").read_text()) for k in ("ja","en")}
def keys(x,p=""):
    if isinstance(x,dict): return {q for k,v in x.items() if (p or k!="map") for q in keys(v,p+"."+k)}
    if isinstance(x,list): return {q for i,v in enumerate(x) for q in keys(v,f"{p}.{i}")}
    return {p+" "+" ".join(sorted(set(re.findall(r"{\w+}",x))))}
assert keys(words["ja"])==keys(words["en"]),keys(words["ja"])^keys(words["en"])
assert set(words["en"]["map"])=={n[0] for n in N}|{f"r{k+1}" for k in range(len(R))}
for mark,body in (("/*MAP*/null",json.dumps(doc,ensure_ascii=False)),("/*WORDS*/null",json.dumps(words,ensure_ascii=False)),("/*CORE*/",core)):
    assert t.count(mark)==1,mark
    assert "</script" not in body
    t=t.replace(mark,body)
out={"map.jsonld":json.dumps(doc,ensure_ascii=False,indent=1)+"\n","workbench.html":t}
piece=(ROOT/"web/piece.html").read_text();whole="\n".join((ROOT/f"web/{k}.js").read_text() for k in ("core","voice","score"))
assert "</script" not in whole and piece.count("/*CORE*/")==1 and piece.count("/*NAME*/")==1
PATH={"abyss":"index.html","flow":"alt/flow.html"}  # 作品は深淵版。流れ版は比べたときの別の版
(ROOT/"alt").mkdir(exist_ok=True)
for k in ("flow","abyss"): out[PATH[k]]=piece.replace("/*CORE*/",whole).replace("/*NAME*/",k)
if sys.argv[1:]==["--check"]:
    sys.exit("組み立て直していない: "+", ".join(old) if (old:=[k for k,v in out.items() if not (ROOT/k).exists() or (ROOT/k).read_text()!=v]) else 0)
for k,v in out.items(): (ROOT/k).write_text(v)
print(len(N),"nodes",len(R),"relations")
