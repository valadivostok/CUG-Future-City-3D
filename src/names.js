// Shared by map search, aerial pins and the film. Older official panorama
// spellings remain searchable. Do not assign an institute without a source.
export const aliases={
 '崇善楼':'环境学院','崇义楼':'地理与信息工程学院','崇智楼':'计算机与智能学院',
 '崇理楼':'材料与化学学院','崇实楼':'地质过程与矿产资源国家重点实验室',
 '崇慧楼':'生物地质与环境地质国家重点实验室','崇信楼':'经济管理学院',
 '正心楼':'教学服务中心','崇宇楼':'科教楼六','公共教学楼':'致知楼、宗道楼',
 '图书馆':'未来图书馆','体育馆':'未来体育中心','主运动场':'田径场',
 '学生食堂':'聚英苑 · 学生一食堂','汇萃园':'学生二食堂','集锦园':'教工食堂',
 '志行活动中心':'学生活动中心','至仁苑':'宿舍一组团','至礼苑':'宿舍二组团',
 '至诚苑':'宿舍三组团','至德苑':'宿舍四组团','至真苑':'宿舍五组团',
 '明德广场':'勘探队员雕像','三级池':'镜湖三级池','露天剧场':'弘雅堂露天剧场'
}
export const fullName=name=>aliases[name]?name+'（'+aliases[name]+'）':name
