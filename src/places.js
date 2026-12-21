import guan from '../photos/guan.jpg'
import theatre from '../photos/theatre.jpg'
import activity from '../photos/activity.jpg'
import staff from '../photos/staff.jpg'
import service from '../photos/service.jpg'
import zhengxin from '../photos/zhengxin.jpg'
import energy from '../photos/energy.jpg'
import li from '../photos/li.jpg'
import xin from '../photos/xin.jpg'
import yu from '../photos/yu.jpg'
import reeds from '../photos/reeds.jpg'
import shelter from '../photos/shelter.jpg'
import overview from '../photos/overview.jpg'
import library from '../photos/library.jpg'
import gate from '../photos/gate.jpg'
import bridge from '../photos/bridge.jpg'
import lake from '../photos/lake.jpg'
import stadium from '../photos/stadium.jpg'
import classroom from '../photos/classroom.jpg'
import statue from '../photos/statue.jpg'
import dorm from '../photos/dorm.jpg'
import gym from '../photos/gym.jpg'
import hall from '../photos/hall.jpg'
import square from '../photos/square.jpg'
import environment from '../photos/environment.jpg'
import geo from '../photos/geo.jpg'
import canteen from '../photos/canteen.jpg'
import shi from '../photos/shi.jpg'
import hui from '../photos/hui.jpg'
import zhi from '../photos/zhi.jpg'
import second from '../photos/second.jpg'
import south from '../photos/south.jpg'
import de from '../photos/de.jpg'
import ren from '../photos/ren.jpg'
import li2 from '../photos/li2.jpg'
import cheng from '../photos/cheng.jpg'
import zhen from '../photos/zhen.jpg'
import {aliases,fullName} from './names.js'
import {hall as dining,southGate,sw} from './southwest.js'
const xyz=([x,z],y)=>[x,y,z]

// Each bookmark carries a ground position and an independent aerial composition.
// The marker coordinates also drive the map so the three views cannot drift apart.
export const places=[
  ['校园全景',overview,null,[-81,53,-119],[-10,18,-11],[2,-114,0,13,0],'map'],
  ['图书馆',library,[0,51,0],[45,32,-118],[0,21,-4],[0,-81,0,18,0],'book'],
  ['镜湖',lake,[-84,1,-44],[-182,47,-61],[-51,12,-39],[-99,-86,-69,6,-15],'waves'],
  ['至善桥',bridge,[0,2.5,-63],[-63,17,-77],[0,6,-61],[0,-89,0,12,-14],'bridge'],
  ['北大门',gate,[0,2.25,-319],[-6,16,-365],[0,6,-298],[-4.8,-330,-1,2.5,-318],'gate'],
  ['主运动场',stadium,[263.5,-.5,-252],[314,69,-170],[249,-1,-247],[249,-218,215,.1,-259],'flag'],
  ['公共教学楼',classroom,[30.71,16.7,-160],[-6,14,-160],[27,10.8,-160],[6,-159,32,8,-160],'school'],
  ['明德广场',statue,[0,6.45,-159],[4,48,-235],[0,6,-154],[0,-174,0,4,-159],'pin'],
  ['体育馆',gym,[264,23,-130],[160,43,-81],[247,9,-128],[203,-130,224,5.3,-130],'gym'],
  ['弘雅堂',hall,[132,24,-15],[92,35,48],[138,8,-18],[131,29,131,6.5,9],'hall'],
  ['学生宿舍',dorm,[62,23,102],[8,62,174],[56,8,94],[47,73,70,7,93],'dorm'],
  ['静思广场',square,[-123,1.8,-12],[-105,20,6],[-128,1.3,-12],[-131,-12,-120,1.28,-12],'pin'],
  ['崇善楼',environment,[-166,30,-116],[-80,46,-59],[-164,11,-110],[-212.0395,-134.0706,-197.1871,8,-125.7998],'school'],
  ['崇义楼',geo,[136,29,-287],[99,34,-218],[136,11,-286],[123,-241,126,6.3,-268],'school'],
  ['学生食堂',canteen,[0,17,123],[-8,43,45],[0,7,111],[-7,77,-7,6,103],'food'],
  ['正心楼',zhengxin,[-54,25,-288],[-3,25,-262],[-43,10,-283],[-20,-282,-40,7,-282],'school'],
  ['综合服务大厅',service,[-67.8,13.7,-258],[-76,10,-237],[-64,5.2,-259],[-67.8,-246,-67.8,4.2,-261],'pin'],
  ['能源中心',energy,[-285.4,12.8,-308],[-247,19,-340],[-286,5,-303],[-266.7,-325,-288,6,-304],'gate'],
  ['崇理楼',li,[-124,28,-197],[-183,32,-174],[-133,12,-200],[-166,-197,-147,6,-194],'school'],
  ['崇信楼',xin,[-247,28,-210],[-177,26,-186],[-246,11,-212],[-199,-211,-224,7,-211],'school'],
  ['崇宇楼',yu,[-253,23,-151],[-211,39,-90],[-254,10,-137],[-227,-112,-249,7,-131],'school'],
  ['镜湖栈道',reeds,[-89,.38,1.1],[-108,23,-33],[-86,0,1],[-104,2.4,-80,2,-5],'waves'],
  ['三级池',shelter,[162,5,-133],[129,31,-183],[160,1,-139],[157.55,-142.3,162,2,-123],'waves'],
  ['集锦园',staff,[230,14,-50],[177,29,-34],[231,5,-50],[202,-49,215,4,-51],'food'],
  ['崇实楼',shi,[-39,25,-200],[-3,15,-168],[-29,9,-199],[-10,-194.3,-26,5.45,-194.3],'school'],
  ['崇慧楼',hui,[-39,25,-120],[3,15,-156],[-28,10,-123],[-10,-125.7,-26,5.3,-125.7],'school'],
  ['崇智楼',zhi,[54,23,-285],[3,20,-264],[41,10,-284],[18,-278,37,6,-279],'school'],
  ['汇萃园',second,xyz(dining,19),[-196,32,105],xyz(dining,7),[...sw(-26,9),...xyz(dining,6)],'food'],
  ['观水桥',guan,[99.5,1.05,-149.5],[136,8,-162],[102.5,1.2,-146.5],[104.6,-144.4,86,2.8,-163],'bridge'],
  ['露天剧场',theatre,[155.25,5,-26],[149,29,-61],[155,4,-32],[155,-53.8,155,4.6,-31],'hall'],
  ['志行活动中心',activity,[172,14,-49],[211,20,-74],[167,6,-44],[190,-49,170,4.4,-49],'hall'],
  ['南门',south,xyz(southGate,6),[-216,21,124],xyz(southGate,3),[...sw(0,97),...xyz(southGate,3)],'gate'],
  ['至德苑',de,xyz(sw(-69,55),22),[-246,39,97],[-254,9,16],[...sw(-67,38),...xyz(sw(-77,22),7)],'dorm'],
  ['至仁苑',ren,[-60,23,90],[-116,48,168],[-67,9,94],[-60,73,-60,7,90],'dorm'],
  ['至礼苑',li2,[116,23,136],[123,42,209],[95,8,115],[105,115,112,7,136],'dorm'],
  ['至诚苑',cheng,[235,23,67],[187,43,126],[222,8,48],[225,81,235,6,67],'dorm'],
  ['至真苑',zhen,[286,26,34],[336,47,91],[284,8,16],[262,30,286,7,34],'dorm']
].map(([name,img,anchor,eye,at,walk,icon],id)=>({id,name,img,anchor,eye,at,walk,icon,alias:aliases[name],full:fullName(name)}))
