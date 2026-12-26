"""Local only. Reference photos stay in work/references. No remote requests."""
import json
from pathlib import Path
import sys
project=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]
work=project/'work'
out=Path(sys.argv[2]) if len(sys.argv)>2 else work/'reviews'
out.mkdir(exist_ok=True,parents=True)
entries=[
 ('71472798','libWalk','图书馆北门','注意主入口与上层窗带的相对尺度。'),
 ('72430209','bridge','至善桥','中央绿篱在模型中略向东偏，以保留默认漫游路线。'),
 ('library/tjad/01.jpg','libSouth','图书馆南门','观察斜撑、内退门洞和广场的石球。'),
 ('library/tjad/18.jpg','libSteps','图书馆西坡','比较两种台阶与坡地，踏步尺寸按照片估计。'),
 ('library/tjad/33.jpg','duskTower','图书馆暮色','对照阅览窗与中庭的亮度差异，光照按画面近似。'),
 ('71590138','shiDoor','崇实楼','门厅两侧有分层花池。'),
 ('71590152','huiDoor','崇慧楼','宽阶向上直达两层高的门厅。'),
 ('72430208/b','fireTop','实验区消防通道','观察两侧车棚、黄线及通道尽端，未复刻临时停放车辆。'),
 ('71590147','zhi','崇智楼','对照横向遮阳板、中央玻璃和右侧三列窗。'),
 ('71590136','zhengxin','正心楼','观察橘色墙、独立小窗和通高入口。'),
 ('71590164','service','综合服务大厅','核对偏西的门洞与右侧坡道。'),
 ('72430210','energy','能源中心','关注首层深色基座、上层窗带和转角。'),
 ('71590156','northwest','西北门','门柱、岗亭和后方楼翼的相对方位。'),
 ('71590134','liDoor','崇理楼','近看材化学院入口与院石。'),
 ('71590149','chongxin','崇信楼','观察门厅和横向窗组。'),
 ('72430208','gallery','公共教学楼','关注跨越街道的橘色连廊和两翼间距。'),
 ('72430211','crossing','崇善楼','观察柱廊、坡地和下方门厅。'),
 ('72430212','geo','崇义楼','横向遮阳板与红色折墙。'),
 ('71590144','foyer','弘雅堂','观察门前尺度与遮阳结构。'),
 ('71590153','arches','体育馆','对照下层拱口与上层曲面窗。'),
 ('71590139','wetland','镜湖湿地','岸边木栈道、挺水植物和石台。'),
 ('71590140','plaza','静思广场','关注沿弧线展开的钢廊和广场地面。'),
 ('71590161','lattice','聚英苑','对照密格栅、独立竖板及下沉入口。'),
 ('72430207','corner2','荟萃苑','关注转角红栅和白色框梁。'),
 ('71590148','bike','集锦园外街','比较机动车道和红色骑行段。'),
 ('aerial/teaching/t60_6.png','labsRoof','中轴实验区航拍','用屋顶、院落开口和中轴方向定位。'),
 ('aerial/roof/t58_5.png','axis','校园中轴航拍','核对实验楼和教学楼相对关系。')
]
items=[]
for ref,cam,title,note in entries:
    lib=work/'references'
    if ref[0].isdigit():
        n,*side=ref.split('/')
        path=next((lib/'official').glob('*/*'+n+'*/'+(side or ['f'])[0]+'.jpg'))
        source='校方全景 · '+ref
    else:
        path=lib/ref
        source=('同济设计 · 图 '+path.stem) if ref.startswith('library') else '本地航拍 · '+path.stem[1:].replace('_','.')+' 秒'
    model=work/'reviews'/'sunrise2'/(cam+'.jpg')
    assert path.is_file() and model.is_file(), (path,model)
    items.append([title,note,source,path.as_uri(),model.as_uri(),cam])
doc="""<!doctype html><html lang=zh-CN><meta charset=utf-8>
<meta name=viewport content="width=device-width, initial-scale=1">
<title>未来城校区 · 实景与模型</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:3vw;max-width:1550px;background:#eff3f1;color:#143932;font:16px/1.6 system-ui,'Microsoft YaHei',sans-serif}
nav,section,header{display:flex;align-items:center;gap:12px}header{justify-content:space-between;border-bottom:1px solid #bfd8d0;padding-bottom:12px;font-size:14px}
h1{font-size:clamp(23px,2.7vw,39px);margin:14px 0}button,select{color:inherit;background:white;font:inherit;border-radius:10px;padding:7px 12px;border:1px solid #bbd3cd;cursor:pointer}select{flex:1;min-width:60px}
button:hover{background:#dbeee5}figure{margin:16px 0 0;flex:1;min-width:0}img{display:block;width:100%;height:clamp(270px,41vw,64vh);object-fit:contain;background:#182927;border-radius:10px;cursor:zoom-in}
figcaption,footer{font-size:14px;margin-top:7px;color:#476562}a{color:#146e64}#count{font-variant-numeric:tabular-nums}
@media(max-width:720px){section{display:block}img{height:33vh}nav{gap:6px}header{font-size:12px}select{font-size:14px}figure{margin-top:10px}}
</style><header>中国地质大学（武汉） · 未来城校区<span id=count></span></header>
<h1>实景与模型</h1><nav><button aria-label=上一组>←</button><select aria-label=选择建筑></select><button aria-label=下一组>→</button></nav>
<section><figure><a target=_blank><img alt=参考实景></a><figcaption></figcaption></figure><figure><a target=_blank><img alt=三维网页实拍></a><figcaption></figcaption></figure></section>
<p></p><footer>点击图片查看原图。两侧机位、视场和拍摄时间存在差异，仅用于核对外观和位置。此页从本机项目的 work 目录读取影像，原图权利归原作者所有。</footer>
<script>
const all=DATA,sel=document.querySelector('select'),images=document.querySelectorAll('img'),caps=document.querySelectorAll('figcaption')
all.forEach(([title],i)=>sel.add(new Option(title,i)))
function go(i){
 i=(i+all.length)%all.length
 const [name,note,source,a,b,cam]=all[i]
 sel.value=i
 document.querySelector('p').textContent=note
 document.querySelector('#count').textContent=(i+1)+' / '+all.length
 images.forEach((im,j)=>{im.parentElement.href=im.src=j?b:a;caps[j].textContent=j?'三维网页实拍 · '+cam:source})
}
document.querySelector('button').onclick=()=>go(+sel.value-1)
document.querySelector('button:last-child').onclick=()=>go(+sel.value+1)
sel.onchange=()=>go(+sel.value)
go(0)
</script></html>"""
(out/'校园实景复核.html').write_text(doc.replace('DATA',json.dumps(items,ensure_ascii=False)),encoding='utf8')
print(len(items),'local references')

