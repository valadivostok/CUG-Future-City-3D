# 中国地质大学（武汉）未来城校区 · 三维校园

用 Three.js 浏览校园，在楼间步行，或沿一条约 3.46 km 的黄昏 FPV 航线穿越校园。支持导出 GLB 和离线逐帧渲染。非官方项目，仅供个人学习使用。

![南门、汇萃园和至德苑](screenshots/southwest.jpg)

## 快速开始

安装 Node.js 22 或 24，在项目根目录执行

```sh
npm ci
npm run build
npm run dev
```

访问 http://127.0.0.1:5186/ ，也可离线打开 dist/index.html 或 dist/fpv.html。使用支持 WebGL 2 的现代桌面浏览器，建议启用硬件加速。

- 校园漫游支持鼠标环绕、滚轮缩放、WASD 步行。M 打开地图，/ 搜索建筑或学院。
- FPV 自动飞行支持章节跳转、调速、空格暂停、R 重播和 F 全屏。自由飞行使用鼠标拖动、WASD、Q/E 和 Shift。
- 默认无音轨。若有使用权，可在本地根目录放入 music.mp3 并重新构建。航线时长约 119 秒，建议配乐至少等长。生成的网页会内嵌音乐，请勿分发无权使用的内容。

## 修改与导出

| 目标 | 文件或命令 |
| --- | --- |
| 修改建筑、地形、道路 | src/buildings.js、src/terrain.js、src/ground.js |
| 修改地点与学院别称 | src/places.js、src/names.js |
| 调整 FPV 镜头 | scripts/fpv/plan.py，修改后在根目录执行 python scripts/fpv/plan.py，再重新构建 |
| 修改实时字幕范围 | src/fpv/locations.js |
| 导出校园模型 | npm run export |
| 预览及 4K 渲染 | npm run fpv:preview、npm run fpv:render |
| 回归检查 | npm test、node scripts/fpv/check-locations.mjs |

导出、测试和渲染使用本机 Chrome。视频还需要 FFmpeg 在 PATH 中及支持 H.264 编码的 WebCodecs。Python 脚本使用 NumPy 和 SciPy。导出 GLB 后可运行 python scripts/fpv/check-gallery.py 检查底层连廊。路线参数和采样结果在 output/fpv 下。所有缩略图均由模型渲染。

## 数据与许可

参考[校园总平面图](https://www.cug.edu.cn/info/10847/97498.htm)、[校方全景](https://visitfcc.cug.edu.cn/map/?scene_id=71472800)、[可视化门户](https://map.cug.edu.cn/?uuid=5fcd9fa2e107bac7#/)及[同济设计项目资料](https://www.gooood.cn/library-of-china-university-of-geosciences-wuhan-future-city-campus-tjad.htm)。采用以图书馆为原点的局部米制坐标，Y 向上。建筑、地形和景观按公开资料近似还原，不适用于测绘、现实飞行或安全导航。

原创代码采用 [MIT](LICENSE)，自制模型和渲染图采用 [CC BY 4.0](LICENSE-ASSETS.md)。第三方库见 [THIRD-PARTY.txt](THIRD-PARTY.txt)。学校名称、标志和参考资料权利归各自权利人所有。项目不代表校方。

欢迎通过 Issues 提交位置、外观和路线修正。提交 PR 请附对比图与资料出处，避免提交音乐、未获授权的素材或本地生成文件。
