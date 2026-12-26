"""Build a portable, local panorama/model review page from scripts/review.mjs.

python scripts/official-pairs.py [phase] [--before official-before] [--check]
Example: python scripts/official-pairs.py official-final
Keep the work/reviews and work/references/official directory layout together.
No network access, no processing or copying of photographs, no runtime fetch().
"""
import argparse
import json
import os
import re
from pathlib import Path
from urllib.parse import quote

# Row format: model camera, official scene/cube face, label, detail to compare.
# Append rows here after registering new cameras in scripts/review.mjs. Missing
# camera JPGs are skipped. Face letters follow the local cube, not compass north.
GROUPS = [
    ("镜湖与桥岸", [
        ("guan", "71472801/f", "观水桥 · 三级池回望", "从水面向教学楼看，找出桥侧题字、桥下水道与桥前的浅滩石列。实景中的桥在画面偏左处。"),
        ("guanWalk", "71590151/b", "观水桥 · 通往教学区", "对照桥面暖色条石、两侧灰色边道与桥头灯柱。远处教学楼可辅助判断朝向。"),
        ("guanFront", "71590151/f", "观水桥 · 通往园路", "看栏杆尽端的三头灯与暗色引道。桥面高程和坡度按现有地形估算。"),
        ("guanRail", "71590151/l", "观水桥 · 临水栏杆", "比较方框内的菱形、浅石压顶和石柱间距。实景石柱有浮雕，模型以近似花叶纹表现石板凹凸。"),
        ("pond", "71472801/l", "三级池 · 临水长廊", "体育馆在左侧作为方向参照。比较伸入池面的岸段、两组斜柱廊架和矮绳栏。"),
        ("pergola", "71472801/l", "三级池 · 斜柱和条座", "实景是空中远望，模型在廊边。沿木台看斜柱落点、座面分段和挡墙的关系。"),
        ("decks", "71472799/l", "镜湖一级池 · 折线岸台", "沿图书馆向静思广场辨认石台转折、木铺边界和水生植物带。"),
        ("wetland", "71590139/r", "镜湖一级池 · 低岸湿地", "从木板边缘望向图书馆，检查水草、浮叶和湖岸的层次。两侧季节与水位可能不同。"),
    ]),
    ("教学楼、运动场与广场", [
        ("tcScreen","72430208/f","公共教学楼 · 橙色连廊","面向东侧看折板下沿、两侧条窗及柱间净空。坡屋面结合本地航拍约束。"),
        ("tcFacade","72430208/r","公共教学楼 · 南翼入口","对照底层门厅、可开启的幕墙窗、上部橙色竖板及树池。"),
        ("tcCorner","72430208/l","公共教学楼 · 北翼入口","观察西侧玻璃入口、深窗和长向铺地。"),
        ("tcLake","71472801/f","公共教学楼 · 面向三级池","东面红褐色墙上的成排窄窗不同于连廊的西面折板。"),
        ("gardenBank","71472801/r","三级池 · 北岸缓坡","对照弯道、坡地与崇义楼的相对位置。两级曲线和高差为近似。"),
        ("gymApproach","71590153/f","体育馆 · 连拱入口","对照白色收腰拱券和暗色幕墙翅片。"),
        ("gymSide","71590133/f","体育馆 · 南侧双拱","公寓全景能看到体育馆南门侧面，重点对照台阶和花箱。"),
        ("jsPano","71590140/f","静思广场 · 圆弧踏步","钢柱与格栅位于上层平台，弧形踏步延伸至两侧。"),
        ("jsLake","71590140/b","静思广场 · 地球雕塑","透过四座地球雕塑看向图书馆。地质图形仅为近似表现。"),
        ("gateWest","71464667/f","北大门 · 门扇和石框","比较折面装饰和白色门柱。雕刻线条没有逐一照摹。"),
        ("northPond","71507207/r","校区东北部 · 天际线","从教学区上方看运动场和北侧住宅，外围楼群仅为远景。"),
    ]),
    ("礼堂与活动中心", [
        ("hyDoor", "71590144/f", "弘雅堂 · 南门", "比较暗红入口框、向外倾斜的首层玻璃和上方单道横窗。观察主门与宿舍侧道路的相对位置。"),
        ("hyCourt", "72430205/f", "露天剧场 · 宽阶与连桥", "从低处看阶面尽端的玻璃连桥，两边分别是白墙与红色舞台翼。台阶级数尚未实测。"),
        ("hyEast", "72430206/f", "志行活动中心 · 东侧", "从道路看向底层过廊。比较圆柱、浅色横向楼翼与停车区边界。"),
        ("hyUnder", "72430205/l", "露天剧场 · 廊下通道", "灰石基座内的通道通往道路。比较过廊净空和右侧台阶的侧缘。"),

    ]),
    ("崇义楼", [
        ("yiDoor", "72430212/f", "崇义楼 · 主入口", "左侧橙色内壁与右侧水平遮阳翼夹出深门厅。比较雨棚、入口台阶及前坪黄线。"),
        ("yiEast", "71590131/f", "崇义楼 · 球场侧立面", "对照实景左半部的上层窄窗、内收的暗色玻璃带和下部宽窗。球场上空拍摄高度有差别。"),
        ("geo", "72430212/f", "崇义楼 · 前坪", "以前坪为参照，检查幕墙上缘、门洞退距和浅色低翼的转角。"),
    ]),
    ("图书馆与实验区", [
        ("libWalk", "71472798/f", "图书馆 · 北立面", "先核对中部幕墙与两翼宽度，再看横窗错位。实景为高位镜头，模型为广场仰视。"),
        ("bridge", "72430209/f", "至善桥 · 图书馆方向", "比较桥面绿带、过街位置与图书馆前大台阶的衔接。模型与实景的观察轴线略有偏移。"),
        ("shiDoor", "71590138/f", "崇实楼 · 门厅", "观察两侧花池、玻璃雨棚和右端墙体弧形转角。"),
        ("huiDoor", "71590152/f", "崇慧楼 · 门厅", "观察宽阶、门厅玻璃和右侧深灰基座，与崇实楼的入口尺度对照。"),
        ("fireTop", "72430208/b", "实验区 · 消防通道", "核对两翼间隙、停车带和通道轴线。临时停放车辆未建模。"),
        ("zhi", "71590147/f", "崇智楼 · 退进门厅", "对照门厅、浅色悬挑墙与方格窗。近景设备和标牌位置为估计。"),
        ("crossing", "72430211/f", "崇善楼 · 入口", "查看灰石基座、宽台阶与上层窄窗。两幅图的水平观察方向有偏差。"),
        ("liDoor", "71590134/f", "崇理楼 · 院石与门厅", "院石是前景参照，右侧深色翼楼的转角与玻璃入口错开。"),
        ("chongxin", "71590149/f", "崇信楼 · 东立面", "对照入口上部挑梁、立柱和浅色楼翼的退进。全景中的门洞偏左。"),
        ("service", "71590164/f", "综合服务大厅", "从前坪看偏西门洞，确认右侧坡道、栏杆及玻璃入口。"),
        ("zhengxin", "71590136/f", "正心楼 · 东入口", "比较橘色侧墙、窄窗和玻璃门厅的高宽关系。"),
    ]),
    # Further teaching, gym and plaza viewpoints can be added to this group.
    ("教学区与公共空间", [
        ("gallery", "72430208/f", "公共教学楼 · 连廊", "按教学楼两翼定位橙色连廊。全景为高位，模型从中轴望向连廊下方。"),
        ("arches", "71590153/f", "体育馆 · 西侧拱廊", "对照连续拱口、深色上层玻璃与白色收腰立柱。"),
        ("plaza", "71590140/f", "静思广场 · 弧形构架", "比较弧形台阶、立柱与檐下格栅。实景位于环内，模型从外侧望向广场。"),
        ("lattice", "71590161/f", "聚英苑 · 遮阳屏", "比较浅色密格、三根竖向构件和下沉入口。"),
        ("corner2", "72430207/f", "荟萃苑 · 红色转角", "比较红色竖栅、白色挑框与首层柱廊。"),
    ]),
]

# x and y are fractions of the original square photograph in percent. Scale
# is relative to the initial 16:10 crop. Only CSS changes the framing.
FRAMING = {
    "tcScreen":(50,65,1),"tcFacade":(25,61,1.6),"tcCorner":(79,59,1.75),
    "tcLake":(56,50,1.65),"gardenBank":(50,54,1.52),"jsLake":(52,49,1),
    "jsPano":(50,51,1),"gymApproach":(50,43,1),"gateWest":(43,47,1.15),
    "northPond":(50,62,1.22),
    "guan": (45, 55, 2.1), "guanWalk": (54, 52, 1.07),
    "guanRail": (54, 56, 1.12), "guanFront": (55, 53, 1.06),
    "pond": (45, 57, 1.36), "pergola": (39, 58, 2.2),
    "decks": (53, 68, 1.03), "wetland": (56, 59, 1),
    "hyDoor": (53, 44, 1), "hyCourt": (50, 49, 1),
    "hyEast": (48, 45, 1.04), "hyUnder": (42, 49, 1.16),
    "yiDoor": (50, 43, 1),
    "yiEast": (29, 54, 1.7), "geo": (50, 43, 1),
    "libWalk": (50, 39, 1), "gallery": (50, 64, 1),
    "arches": (50, 41, 1), "fireTop": (50, 60, 1),
    "lattice": (50, 42, 1), "chongxin": (38, 45, 1.28),
    "huiDoor": (50, 44, 1), "shiDoor": (50, 44, 1),
}

def metrics(folder):
    path = folder / "metrics.json"
    return json.loads(path.read_text(encoding="utf-8-sig")) if path.is_file() else {}


def create(root, phase="official-final", before="official-before"):
    reviews = root / "work" / "reviews"
    ref = root / "work" / "references" / "official"
    for name in (phase, before):
        if not re.fullmatch(r"[\w.-]+", name) or name in {".", ".."}:
            raise ValueError(f"Expected a review directory name, got {name!r}")
    target, earlier = reviews / phase, reviews / before
    if not target.is_dir():
        raise FileNotFoundError(f"请先运行 node scripts/review.mjs {phase}")
    index = json.loads((ref / "index.json").read_text(encoding="utf-8-sig"))
    scenes = {str(s["scene"]): s for s in index["scenes"]}
    prev, now = metrics(earlier), metrics(target)
    def url(path):
        return quote(Path(os.path.relpath(path, target)).as_posix(), safe="/.-_")
    rows, missing = [], []
    for group, items in GROUPS:
        for key, code, title, note in items:
            model = target / (key + ".jpg")
            if not model.is_file():
                missing.append(key)
                continue
            scene, face = code.split("/")
            item = scenes[scene]
            source = ref / item["images"][face]["file"]
            if not source.is_file():
                raise FileNotFoundError(f"{code} 缺少全景面 {source}")
            old = earlier / model.name
            a, b = prev.get(key, {}), now.get(key, {})
            same = (earlier != target and old.is_file() and a.get("camera")
                    and a["camera"] == b.get("camera")
                    and a.get("warm", 0) == b.get("warm", 0))
            rows.append(dict(group=group, key=key, code=code, title=title, note=note,
                photo=url(source), model=url(model), old=url(old) if same else None,
                framing=FRAMING.get(key, (50, 48, 1)),
                pano=url(ref / "index.html") + "#" + scene if (ref / "index.html").is_file() else None))
    if not rows:
        raise ValueError("未找到可配对的浏览器 JPG。请检查复拍目录、相机名称及官方影像索引。")
    data = json.dumps(rows, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    return target / "实景对照.html", PAGE.replace("__ITEMS__", data), rows, missing


PAGE = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>实景对照 · 地大未来城校区</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f2f5f3;color:#193734;font:15px/1.65 system-ui,"Microsoft YaHei",sans-serif;accent-color:#096e61}
main{width:min(95%,1640px);margin:auto;padding:28px 0}
header,nav,.line,.meta,footer,#tools{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{flex-wrap:wrap;margin-bottom:19px}
small,#counter{font:600 13px/1.5 system-ui,sans-serif;color:#47736e;letter-spacing:.04em}
h1{font-size:clamp(22px,2vw,32px);margin:3px 0 0}
button,select{height:43px;font:inherit;border:1px solid #c4d4cd;border-radius:7px;background:white;color:inherit;cursor:pointer}
button{width:43px;font-size:20px}
button:hover{background:#14594e;color:white}
select{padding:0 9px;flex:1;min-width:0}
nav{gap:7px;max-width:100%;width:385px}
#counter{font-variant-numeric:tabular-nums;white-space:nowrap}
aside{margin:0 0 20px;border-left:4px solid #157268;background:#e1eee7;padding:10px 14px}
#note{margin:3px 0 0}
section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
figure{margin:0;min-width:0;background:white;border:1px solid #dbe3df;border-radius:10px;overflow:hidden}
figcaption,.meta{padding:10px 14px}
.frame{display:block;position:relative;aspect-ratio:1.6;overflow:hidden;background:#152826}
img{display:block;position:absolute;width:100%;height:100%;object-fit:contain}
#photo:not(.whole){height:auto;left:var(--x);top:var(--y);width:var(--w)}
#old{clip-path:inset(0 var(--cut) 0 0)}
#split{position:absolute;top:0;bottom:0;left:calc(100% - var(--cut));border-left:2px solid #fff;box-shadow:0 0 6px #123a}
.meta,footer{color:#567069;font-size:13px;flex-wrap:wrap}
.meta{min-height:51px}
a{color:#09695c;text-underline-offset:3px}
input{vertical-align:middle;cursor:pointer}
label{cursor:pointer}
#tools{gap:7px;flex:1;white-space:nowrap}
input[type=range]{min-width:50px;flex:1;width:80px}
[hidden]{display:none!important}
footer{border-top:1px solid #cddbd5;padding-top:14px;margin-top:22px}
@media(max-width:900px){section{grid-template-columns:1fr}main{width:94%;padding-top:18px}header{gap:9px}nav{width:100%}aside{font-size:14px}footer{gap:3px}}
</style>
</head>
<body>
<main>
<header>
  <div><small>中国地质大学（武汉） · 未来城校区</small><h1>实景与模型对照</h1></div>
  <nav aria-label="浏览机位">
    <button id="prev" aria-label="上一处">←</button>
    <select id="views" aria-label="选择机位"></select>
    <button id="next" aria-label="下一处">→</button>
  </nav>
</header>
<aside aria-live="polite">
  <div class="line"><strong id="subject"></strong><span id="counter"></span></div>
  <p id="note"></p>
</aside>
<section>
  <figure>
    <figcaption class="line"><b>校方全景</b><small id="code"></small></figcaption>
    <a class="frame" id="source" target="_blank" rel="noopener" title="打开实景原图"><img id="photo"></a>
    <div class="meta">
      <label><input type="checkbox" id="whole"> 显示完整方图</label>
      <a id="pano" target="_blank" rel="noopener">浏览离线全景 ↗</a>
    </div>
  </figure>
  <figure>
    <figcaption class="line"><b id="render">本轮模型</b><small id="key"></small></figcaption>
    <a class="frame" id="shot" target="_blank" rel="noopener" title="打开本轮截图"><img id="model"><span id="split"></span></a>
    <div class="meta">
      <span id="tools">修改前<input id="wipe" aria-label="拖动查看同机位修改前后" type="range" value="100">本轮</span>
      <span id="single">暂无可比的同机位旧截图</span>
      <a id="prior" target="_blank" rel="noopener">旧图 ↗</a>
    </div>
  </figure>
</section>
<footer>
<span>实景来自未来城校区管理办公室校园漫游。全景裁切与模型视角近似，不能据此量测尺寸。</span>
<span>方向键切换机位 · 点击图片查看原图</span>
</footer>
</main>
<script>
const rows=__ITEMS__;
const get=id=>document.getElementById(id), select=get('views'), wipe=get('wipe');
const old=new Image();
old.id='old';
let group;
rows.forEach((row,i)=>{
  if(group?.label!==row.group){
    group=document.createElement('optgroup');
    group.label=row.group;
    select.append(group);
  }
  group.append(new Option(row.title,String(i)));
});
function update(){
  const p=Number(wipe.value);
  get('shot').style.setProperty('--cut',p+'%');
  get('split').hidden=p===100||p===0;
  get('render').textContent=p===100?'本轮模型':p===0?'修改前模型':'左侧修改前 · 右侧本轮';
}
function show(i){
  i=(i+rows.length)%rows.length;
  const row=rows[i];
  select.value=String(i);
  get('counter').textContent=(i+1)+' / '+rows.length;
  get('subject').textContent=row.group+'　/　'+row.title;
  for(const name of ['code','key','note'])get(name).textContent=row[name];
  get('photo').alt=row.title+' 校方全景面';
  get('photo').src=get('source').href=row.photo;
  get('pano').hidden=!row.pano;
  if(row.pano)get('pano').href=row.pano;
  const [x,y,s]=row.framing, style=get('photo').style;
  style.setProperty('--x',Math.min(0,Math.max(100-100*s,50-x*s))+'%');
  style.setProperty('--y',Math.min(0,Math.max(100-160*s,50-y*s*1.6))+'%');
  style.setProperty('--w',100*s+'%');
  get('model').src=get('shot').href=row.model;
  get('model').alt=row.title+' 本轮模型';
  get('tools').hidden=get('prior').hidden=!row.old;
  get('single').hidden=!!row.old;
  if(row.old){
    old.alt=row.title+' 修改前模型';
    old.src=get('prior').href=row.old;
    get('split').before(old);
  }else old.remove();
  wipe.value=100;
  update();
  history.replaceState(null,'',location.href.split('#')[0]+'#'+row.key);
}
function fromHash(){show(Math.max(0,rows.findIndex(row=>'#'+row.key===location.hash)))}
get('whole').onchange=e=>get('photo').classList.toggle('whole',e.target.checked);
wipe.oninput=update;
select.onchange=()=>show(+select.value);
get('next').onclick=()=>show(+select.value+1);
get('prev').onclick=()=>show(+select.value-1);
addEventListener('keydown',e=>{
  if(e.target.matches('input,select')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    show(+select.value+(e.key==='ArrowLeft'?-1:1));
  }
});
addEventListener('hashchange',fromHash);
fromHash();
</script>
</body></html>
"""


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="按拍摄目录生成离线实景与模型对照页")
    parser.add_argument("phase", nargs="?", default="official-final")
    parser.add_argument("--before", default="official-before")
    parser.add_argument("--check", action="store_true", help="仅检查可配对的文件")
    args = parser.parse_args()
    output, html, rows, missing = create(Path(__file__).resolve().parents[1], args.phase, args.before)
    print(f"实景对照 {len(rows)} 组，其中 {sum(bool(r['old']) for r in rows)} 组可对照同机位旧图")
    if missing:
        print("本次未复拍", ", ".join(missing))
    if not args.check:
        # Never silently overwrite a prior review.
        with output.open("x", encoding="utf-8") as page:
            page.write(html)
        print(output)

