# 山海经·灵怪图卷（Shanhaijing 3D）

依据《山海经》（晋·郭璞传）十八卷原文，精选代表异兽与神祇，以 **Three.js 交互式 3D + 图文 + 视频** 形式呈现的纯静态站点，可直接部署于 **GitHub Pages**。

## 在线访问

- 仓库：https://github.com/iyxsh/shanhaijing-3d
- 站点：https://iyxsh.github.io/shanhaijing-3d/

## 内容收录（首批 12 则）

| 名称 | 出处 | 分类 |
| --- | --- | --- |
| 九尾狐 | 南山经·青丘之山 | 山经 |
| 精卫 | 北山经·发鸠之山 | 山经 |
| 毕方 | 西山经·章莪之山 | 山经 |
| 陆吾 | 西山经·昆仑之丘 | 山经 |
| 西王母 | 西山经·玉山 | 山经 |
| 帝江（混沌） | 西山经·天山 | 山经 |
| 刑天 | 海外西经 | 海外经 |
| 夸父 | 海外北经 | 海外经 |
| 相柳 | 海外北经 | 海外经 |
| 烛龙（烛阴） | 大荒北经·钟山 | 大荒经 |
| 夔牛 | 大荒东经·流波山 | 大荒经 |
| 应龙 | 大荒东经·凶犁土丘 | 大荒经 |

## 技术栈

- **3D 渲染**：Three.js 0.160（WebGL），OrbitControls 拖拽旋转 / 滚轮缩放，自动旋转
- **页面**：原生 HTML + CSS + ES Module，无构建工具、无框架依赖
- **数据源**：`data/shanhai.json`（条目结构化数据，页面以 fetch 加载）
- **外部库**：jsDelivr CDN 引入 Three.js；字体走自托管镜像
- **部署**：GitHub Pages 静态托管，纯前端，无需后端 / 数据库

## 目录结构

```
shanhaijing-3d/
├── index.html            # 入口页面（hash 路由：首页 / 条目详情）
├── css/
│   └── style.css         # 国风样式 + 响应式布局
├── js/
│   ├── main.js           # 路由、卡片渲染、详情渲染、筛选
│   └── scene.js          # Three.js 程序化风格化低模查看器
├── data/
│   └── shanhai.json      # 条目结构化数据
├── assets/
│   ├── img/              # 条目配图（WebP，按需生成）
│   └── video/            # 本地压缩短视频（单段 < 20MB）
├── docs/
│   └── 方案文档.md        # 可行性分析、选型对比、架构与实施路线
└── README.md
```

## 本地运行

无需安装依赖：

1. **本地静态服务器**（推荐，行为与线上一致）：

   ```bash
   cd shanhaijing-3d
   python3 -m http.server 8080
   # 浏览器打开 http://localhost:8080
   ```

2. 直接双击 `index.html` 亦可浏览；3D 库走 CDN，需联网。

## 部署到 GitHub Pages

1. 在 GitHub 新建公开仓库 `shanhaijing-3d`；
2. 推送本目录全部文件到 `main` 分支；
3. 仓库 **Settings → Pages → Build and deployment → Source: Deploy from a branch**，选择 `main` 分支、根目录 `/`，保存；
4. 等待一两分钟，通过 Pages 地址访问。

## 资源与体积策略（Pages 约束）

- 发布站点 ≤ **1 GB**；单文件 Git 推送 ≤ **100 MB**；推荐仓库 < 1 GB。
- **图片**：统一压缩为 WebP，首屏只加载当前条目，其余懒加载。
- **视频**：本地仅放压缩后的短片段（单段 < 20 MB）；长视频/多视频走外部嵌入（B 站 / YouTube iframe），不占用仓库体积。
- **3D 模型**：当前为程序化低模（零外部资产、加载快）；后续可替换为高精度 glTF/GLB，并做减面与纹理压缩。

## 扩充新条目

1. 在 `data/shanhai.json` 的 `entries` 中追加一条，字段参照现有条目；
2. 放入配图 `assets/img/<id>.webp`、（可选）视频 `assets/video/<id>.mp4`；
3. 提交并推送，Pages 自动更新。

## 说明

- 原文以《山海经》通行本为准，白话释义为辅助解读；
- 站点内 3D 形象与配图均为基于文献意象的**风格化再创作**，非考古复原；
- 程序化低模用于快速跑通全站，模型精度可在后续迭代中逐步替换。
