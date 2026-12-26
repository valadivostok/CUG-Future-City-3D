"""Build the standalone before/after viewer from Chrome checks (default, --full, --official)."""
from pathlib import Path
from datetime import datetime, timedelta, timezone
import base64, json, sys
base=Path(__file__).resolve().parents[1]/'work'/'reviews'
sections=[
 ('service','正心楼 · 综合服务大厅','71590164','原先普通五层楼翼的位置改为三层退台。西端两层门洞内退，右侧设置独立坡道。'),
 ('zhengxin','正心楼 · 东入口','71590136','橘色侧墙折入三层通高的门厅。树木避开主入口，玻璃能映出中轴另一侧的楼面。'),
 ('zxRoof','正心楼 · 退台','71507207','北部高翼围成天井，南翼屋面露台保留条形绿带。植被分布仅据航拍估计。'),
 ('energy','能源中心','72430210','西北入口处改用带缺角的三层建筑。东侧宽窄窗与红褐百叶成组，北侧为大窗。'),
 ('northwest','西北门','71590156','延伸内街至校外道路。新增围栏、门柱和中央值班岗亭。'),
 ('liDoor','崇理楼 · 西门','71590134','从院石面向门厅，右侧深色附翼呈弧形转角。确认实景背向为崇信楼。'),
 ('inscription','材化学院 · 院石','71590134','按近景核对石上题字与外缘。表面矿物纹理根据照片色调生成。'),
 ('chongxin','崇信楼 · 东立面','71590149','调整主入口朝向。通高门厅下部凹入，浅色挑梁留有一排竖缝。'),
 ('yu','崇宇楼','71590132','参考西区航拍第 34.5 秒，重建南翼天井、斜廊、架空层与北翼屋面。'),
 ('parking','北侧停车区','71507207','按航拍区分窄车位、长车位、树池和停车棚。车位数量及边界未实测。'),
 ('jjy','集锦园 · 教工食堂','71590148','补齐原先缺失的入口平台、外阶与骑行道。主门两侧楼翼的体量、格栅和窗墙分别处理。'),
 ('dormRoof','宿舍屋顶与低廊','71590160','高连墙改为低位有顶步廊，屋顶区分朝阳斜板、背坡和设备槽。'),
 ('ren','至仁苑 · 入口','71590160','新增中间斜坡和两侧台阶，侧墙封闭，步行高度随坡度变化。'),
 ('cheng','至诚苑 · 端台','71649360','转角侧以窄立窗、外挑小阳台与独立支柱区别于其他楼翼。'),
 ('decks','镜湖 · 一级池','71472799','按折线岸边铺设木栈道、石台和临水步级。浅水区加入挺水草与浮叶。'),
 ('wetland','栈道近水视角','71590139','木板铺装与分层石台共用同一条边线。湖面反射按当前镜头刷新。'),
 ('pond','镜湖 · 三级池','71472801','校正半岛外形，补建两处斜柱廊架、临水木座与绳栏。'),
 ('bridge','至善桥望图书馆','72430209','细化近景植被、玻璃反射和天空照明。桥面通行和展廊止步位置已复测。'),
 ('campus','全校俯瞰','71507207','对比西北科研区、生活区屋顶和两侧湖岸。局部米制网格仍未实测配准。')]
expanded='--full' in sys.argv
official='--official' in sys.argv
if expanded and official:
    raise SystemExit('请分别执行 --official 和 --full。')
if expanded:
    sections[0:0]=[
      ('shi','崇实楼 · 深色窗带','71590138','以南段五列通长窗界定门洞。北端留出内收露台，墙顶退让一层。'),
      ('shiDoor','崇实楼 · 入口','71590138','加深两层高的门厅，调整两侧分层花池、台阶和六列支撑的玻璃雨棚。'),
      ('hui','崇慧楼 · 遮阳板','71590152','三组白色竖板横跨两层，门厅靠近北翼，另一侧为浅石材基座和架空柱列。'),
      ('huiDoor','崇慧楼 · 1 号门','71590152','宽阶通向主门，玻璃映出对面的教学楼。前景树池避开入口。'),
      ('fireTop','实验区 · 消防车道','72430208','恢复通向西侧校园街道的支路。黄色禁停标记在中间，两侧为停车线、浅拱车棚与树篱。'),
      ('labsRoof','中轴西侧两院','71507207','打开崇慧楼西侧院口。崇实楼两翼分为坡屋面和长条机房，崇慧楼增加屋顶平台。'),
      ('zhi','崇智楼 · 西门','71590147','北侧水平遮阳与南侧三列深窗夹出通高玻璃门厅，屋脊围绕小中庭。'),
      ('zhiSign','崇智楼 · 门旁小景','71590147','门旁低矮字牌、两级踏步和侧坡道按入口全景对位。'),
      ('lattice','聚英苑 · 北面','71590161','将外层格栅与竖板分离，保留右侧咖啡露台的蓝色遮阳伞。'),
      ('sunken','聚英苑 · 下沉入口','71590161','从平地改为带挡墙的楼梯，地形开槽并同步漫游高度。2.4 米深度为影像估算。'),
      ('corner2','荟萃苑 · 转角','72430207','红色遮阳栅连贯转过街角，浅色挑框和侧廊退后。未见实景的背面暂按近似轮廓保留。'),
      ('tree3','静思广场以西 · 林下','71590140','比较近景枝杈、透光叶片和草地。树种和具体株位为示意。'),
      ('libSteps','图书馆 · 西坡','TJAD 18','窄阶与宽阶按约三比一分组，补铺地、灯具、条形花圃和石材分缝。'),
      ('libSouth','图书馆 · 南门','TJAD 01','门厅退到斜撑后方。补回南侧石球、内廊和纵向深色铺地图案。'),
      ('libCorner','图书馆 · 转角露台','TJAD 12','分层石材改成分块铺贴，露台内侧补低矮石墙及木地面，玻璃按视角变色。'),
      ('duskAtrium','图书馆 · 至善桥黄昏','TJAD 30','切到黄昏可见阅览窗的冷白色灯光。受光强弱与窗格单独变化，未模拟室内使用情况。'),
      ('duskLake','图书馆 · 临湖暮色','TJAD 33','从镜湖西侧观察阅览窗、坡地和水面。晚霞与反射从实际网页复拍。')
    ]
if official:
    sections=[
      ('guanWalk','观水桥 · 通往教学区','71590151','从桥上看向公共教学楼。暖色条石沿桥面错缝铺设，两侧灰色边道通向桥头的三头灯。'),
      ('guan','观水桥 · 水道入口','71472801','从三级池望向桥侧，桥身横跨两岸，浅水区补入低矮石列。桥位与坡高按现有水道估算。'),
      ('guanJamb','观水桥 · 石柱与钢栏','71590151','钢栏以方框套菱形分格，栏段之间嵌入浅色石柱。柱面纹样只作近似处理。'),
      ('guanWillow','观水桥 · 垂柳','71590151','从桥心侧望，观察低垂枝叶、沿岸步道和教学楼橘色窗墙的位置。'),
      ('guanTop','观水桥 · 两岸引道','71472801','俯看桥与弯曲水道的夹角。两端引道分别接向教学区和东南园路。'),
      ('pond','镜湖三级池 · 临水半岛','71472801','从水面上方观察斜柱长廊、临水座椅与岸边草带，远处白色拱廊属于体育馆。'),
      ('pergola','镜湖三级池 · 廊下步道','71472801','沿廊架望向半岛尽端，核对木座、铺装和顺岸转折的双层绳栏。'),
      ('hyDoor','弘雅堂 · 南门','71590144','主入口由西面移到面向宿舍的南面。红色门框嵌进斜幕墙，上方保留横向窄窗。'),
      ('hyCourt','弘雅堂 · 露天剧场','72430205','原先木阶的升高方向相反，旧模型在这个机位遮住了镜头。调整后可以从北侧看到宽阶和玻璃连桥。'),
      ('hyEast','志行活动中心 · 东侧通道','72430206','从东侧路边可以穿过白柱之间的架空层，直达露天剧场。上部窗带沿长翼延伸。'),
      ('hyRoof','弘雅堂 · 舞台与院落','71507207','移除缺少影像依据的整排屋面板，抬高北侧舞台，重新安排礼堂和活动中心之间的院落。'),
      ('yiApron','崇义楼 · 门前广场','72430212','从前坪看向内退门厅。黄色作业区边线、低翼前的树篱与玻璃雨棚分隔出入口空间。'),
      ('yiDoor','崇义楼 · 玻璃门厅','72430212','门厅内侧保留橘色墙，幕墙竖梃之间加入斜撑。右侧两层水平遮阳板绕过折角。'),
      ('yiEast','崇义楼 · 东立面','72430212','从运动场一侧观察分层窗带、红褐色窗裙和低翼侧面，比较窄窗和连续玻璃的比例。'),
      ('yiRoof','崇义楼 · 内院与低翼','71507207','环形主楼围合内院，南侧低翼独立挑出，屋顶保留狭长绿带。设备尺寸据影像估计。'),
      ('jsRoof','静思广场 · 环形台阶','71590140','从湖上方回望广场。内盘缩小，四座石球移向圆心，外侧留出扇形水池和临湖步道。'),
      ('jsStep','静思广场 · 地图铺装','71590140','从西侧台阶俯看略低于周围铺地的嵌图。海岸轮廓和石球上的古地理图案均为示意。'),
      ('jsLake','静思广场 · 地球演化','71590140','四座石球按现场铭牌排列，从埃迪卡拉纪到古近纪。背后可见喷柱和对岸图书馆。'),
      ('jsPano','静思广场 · 廊下坐阶','71590140','弧廊分为两段，格栅由方钢柱支撑。两端踏步与树池错开，保留通往湖边的路径。'),
      ('gymApproach','体育馆 · 西侧主入口','71590153','三跨白色门廊在柱身和腰线处形成转折，中央玻璃门退到拱券之后。'),
      ('gymSide','体育馆 · 南侧拱廊','71590133','从侧面观察连续拱券的出挑深度、门前台基和竖向格栅的层次。'),
      ('gymSouth','体育馆 · 南门','71590133','两个相邻拱口共用三级台阶，主门设在右跨。近处可辨门廊和场地之间的高差。'),
      ('gymRoof','体育馆 · 弧顶与网球场','71472800','屋面深色板沿弧度分组布置。三片球场之间保留桁架，机组与板材用途尚未核实。'),
      ('tcScreen','公共教学楼 · 橘色连廊','72430208','从中轴看向两院之间的连廊，比较橘色面板的横缝、端部竖肋和顶层开口。'),
      ('tcFacade','公共教学楼 · 西侧窗墙','72430208','浅色立柱和层间横梁围出深窗格，红褐色窗裙与入口玻璃幕墙分开处理。'),
      ('tcCorner','公共教学楼 · 入口转角','72430208','从连廊边缘斜看向北翼，观察深色幕墙竖梃、浅石墙面和窗洞的进退关系。'),
      ('tcLake','公共教学楼 · 临水立面','71590151','从观水桥上方望向两院，端墙窄窗与橘色窗框交替出现，中央留出贯通视线。'),
      ('tcPass','公共教学楼 · 廊下望中轴','72430208','沿架空通道向西看，比较连廊底部、通道铺地以及中轴两侧的楼群。'),
      ('tcRoof','公共教学楼 · 双院屋面','71507207','从南侧俯看南北两院和连接部位，核对坡屋面分段、天井开口与教室窗列。')
    ]
def jpg(path):
    return 'data:image/jpeg;base64,'+base64.b64encode(path.read_bytes()).decode()
def capture_time(path):
    # The browser writes the JPEG at capture time. A run may cross midnight.
    return datetime.fromtimestamp(path.stat().st_mtime,timezone(timedelta(hours=8))).strftime('%Y.%m.%d %H:%M')

rows=[]
metrics={}
for name,title,pano,note in sections:
    if official:
        before,after='official-before','official-final'
    else:
        before=next(d for d in ['sunrise-before','sunrise-extra','original-library','original-axis','reflections'] if (base/d/(name+'.jpg')).exists())
        after='sunrise2' if expanded else 'sunrise'
    pair=[]
    times=[]
    for phase in (before,after):
        if phase not in metrics:
            metrics[phase]=json.loads((base/phase/'metrics.json').read_text(encoding='utf-8-sig'))
        path=base/phase/(name+'.jpg')
        if name not in metrics[phase] or not path.is_file():
            raise SystemExit(f'缺少 {phase}/{name} 的截图或相机记录，请复拍这一组。')
        m=metrics[phase][name]
        if m.get('warm',0)!=int(name.startswith('dusk')):
            raise ValueError(f'{phase}/{name} 光照模式不一致')
        pair.append([m['camera'],jpg(path)])
        if official:
            times.append(capture_time(path))
    if pair[0][0]!=pair[1][0]:
        raise ValueError(f'{name} 修订前后相机位置或朝向不一致')
    rows.append([title,note,pano,pair[0][1],pair[1][1]] + (times if official else [before=='reflections']))

if official:
    output=base.parents[1]/'dist'/'同机位对照.html'
    heading='<span>同机位对照</span>'
    labels="""el('#a').textContent='修订前\\n'+rows[i][5]
 el('#b').textContent='修订后\\n'+rows[i][6]"""
    extra_css='@media(max-width:600px){b{padding:4px 7px;white-space:pre-line;font-size:10px}}'
else:
    output=base/('深化模型对照.html' if expanded else '清晨模型对照.html')
    heading='<span>2026.12.20　清晨复核</span>'
    labels="el('#a').textContent=later?'食堂修改前':'凌晨版'"
    extra_css=''
doc="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>未来城校区 · 同机位复核</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#153d39;background:#eff4f1;font:16px/1.55 system-ui,"Microsoft YaHei",sans-serif}
main{max-width:1220px;margin:0 auto;padding:26px 4vw 32px}header,nav,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between}
header{font-weight:650;font-size:13px;letter-spacing:.08em;color:#356760;border-bottom:1px solid #c4d8d0;padding-bottom:14px}
h1{font-size:clamp(22px,3.2vw,36px);letter-spacing:-.03em;margin:15px 0 9px}select,button{font:inherit;background:white;border:1px solid #c9dad4;color:inherit;border-radius:9px;padding:8px 13px;cursor:pointer}
nav{justify-content:start;margin:14px 0}select{flex:1;min-width:145px}button:hover{background:#e0efe8}#n{font-variant-numeric:tabular-nums}
figure{position:relative;margin:0;border-radius:13px;overflow:hidden;aspect-ratio:1.6;background:#183e3c}
img,input,#bar{position:absolute;inset:0;width:100%;height:100%;margin:0}input{opacity:0;cursor:ew-resize;touch-action:pan-y}
figure:focus-within{outline:3px solid #168576}#bar{background:white;width:2px;left:50%;box-shadow:0 0 4px #0005;pointer-events:none}
#bar:after{content:"↔";display:grid;place-items:center;position:absolute;top:50%;width:37px;height:37px;background:white;border-radius:50%;transform:translate(-50%,-50%);font-size:23px}
#old{clip-path:inset(0 50% 0 0)}b{position:absolute;top:4%;background:#102f32d9;color:white;font-size:13px;padding:4px 11px;border-radius:8px}
#a{left:3%}#b{right:3%;background:#08735e}p{margin:8px 0 14px}footer{font-size:13px;color:#45635e;margin-top:12px}a{color:#08735e}
@media(max-width:540px){main{padding:15px}nav{gap:5px}select,button{font-size:13px;padding:7px}p{font-size:14px}b{font-size:11px}}
EXTRA_CSS</style><main><header><span>中国地质大学（武汉） · 未来城校区</span>HEADING</header>
<nav><button id="prev" aria-label="上一组">←</button><select id="sel" aria-label="选择对照地点"></select><button id="next" aria-label="下一组">→</button><span id="n"></span></nav>
<figure><img id="now" alt="修订后"><img id="old" alt="修订前"><b id="a">修订前</b><b id="b">修订后</b><div id="bar"></div><input aria-label="拖动分隔线" type="range" min="0" max="100" value="50" step=".1"></figure>
<h1></h1><p></p><footer><span>拖动白线比较两次 Chrome 实拍，使用方向键微调。</span><span id="ref"></span></footer></main>
<script>
const rows=DATA,el=q=>document.querySelector(q),select=el('select'),range=el('input')
rows.forEach((r,i)=>select.add(new Option(r[0],i)))
const slide=()=>{el('#old').style.clipPath='inset(0 '+(100-range.value)+'% 0 0)';el('#bar').style.left=range.value+'%'}
function go(i){
 i=(i+rows.length)%rows.length
 const [title,note,pano,old,now,later]=rows[i]
 select.value=i;el('h1').textContent=title;el('p').textContent=note;el('#n').textContent=(i+1)+' / '+rows.length
 el('#old').src=old;el('#now').src=now;el('#ref').textContent=pano.startsWith('TJAD')?'同济设计资料 '+pano:'校方全景编号 '+pano
 LABELS
 range.value=50;slide()
}
select.onchange=()=>go(+select.value);range.oninput=slide;el('#next').onclick=()=>go(+select.value+1);el('#prev').onclick=()=>go(+select.value-1);go(0)
</script></html>"""
doc=doc.replace('EXTRA_CSS',extra_css).replace('HEADING',heading).replace('LABELS',labels)
output.parent.mkdir(parents=True,exist_ok=True)
output.write_text(doc.replace('DATA',json.dumps(rows,ensure_ascii=False)),encoding='utf8')
print('Matched camera pairs',len(rows))
