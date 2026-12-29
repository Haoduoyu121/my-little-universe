# MY LITTLE UNIVERSE

> **Make your memories into something you can keep.**
> 把你们的故事，做成一本只有你能定义的书。

一个 **Local-First** 的私人梦向档案与创意出版工作室。它不是一个后台，也不是 yearly report 生成器，而是一间只属于你的数字出版小书店：写梦向介绍、记录关系、整理时间线、制作年度特刊、年终总结与私人纪念册，再把它们排成一本精美的电子出版物。

- 不需要注册或登录
- 不需要云端数据库
- 所有作品、图片、字体、音乐、历史版本都只保存在当前浏览器的 IndexedDB 里
- 没有任何第三方数据上报

**在线版本（GitHub Pages）：** <https://haoduoyu121.github.io/my-little-universe/>

![MY LITTLE UNIVERSE 首页](docs/screenshots/home.png)

---

## 快速开始

环境要求：**Node.js 20+**、npm。

```powershell
cd D:\my-little-universe
npm install
npm run dev
```

打开 <http://localhost:3000>。

生产模式：

```powershell
npm run build
npm start
```

其他脚本：

```powershell
npm run typecheck   # TypeScript 检查
npm run lint        # ESLint 检查
```

> 建议使用最新版 Chrome / Edge。PDF 与图片导出依赖浏览器的 SVG 转图片能力，不同浏览器在超大画布上的表现会略有差异。

---

## 部署

### GitHub Pages（当前在线版本）

**在线地址：** <https://haoduoyu121.github.io/my-little-universe/>

仓库包含 [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)。每次 push 到 `main` 时，工作流会：

1. 使用 Node 20 执行 `npm ci`；
2. 以 `GITHUB_PAGES=true` 执行 `next build`，生成 `out/` 静态导出；
3. 上传并用 GitHub Pages Actions 部署。

GitHub Pages 的 Source 需要设置为 **GitHub Actions**。仓库已经按此配置，静态站点部署在 `/my-little-universe/` 子路径下。

GitHub Pages 是纯静态托管，因此构建时会自动进行以下适配：

- `basePath` 为 `/my-little-universe`，Next 资源自动带上同一前缀，`trailingSlash: true`；
- 编辑器与预览改为静态查询路由：`/studio/?project=<id>` 与 `/preview/?project=<id>&page=<pageId>`；
- 页面输出为目录形式的 `index.html`，并额外缓存 Next 的 RSC `index.txt`；
- `manifest.webmanifest` 使用相对 URL，Service Worker 从自身位置推导作用域，模板字体由 `layout.tsx` 按 `basePath` 输出；
- 浏览器安装与离线缓存都在 `/my-little-universe/` 作用域内工作。

本地普通 `npm run build` 仍然使用 Next.js 服务器模式，不受 GitHub Pages 构建逻辑影响。

### Vercel（可选）

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FHaoduoyu121%2Fmy-little-universe)

1. 用 GitHub 登录 Vercel。
2. 选择 `Haoduoyu121/my-little-universe`，保持 Next.js 默认构建设置。
3. 点击 **Deploy**。不需要配置环境变量。

部署后会得到 `https://<project>.vercel.app`。Vercel 默认提供 HTTPS，PWA、Service Worker 和离线缓存都会自动生效。每个访问者的作品、图片与设置仍然只保存在各自浏览器的 IndexedDB 里，不会上传到服务器，也不会在不同设备之间同步。

### 功能卡片（3:4）

`docs/social/` 内有五张 1080 × 1440 的就绪版功能卡片，按 01 → 05 的顺序可以直接发布：

- [01 总览 / 品牌数据](docs/social/01-overview.png)
- [02 统一编辑器](docs/social/02-editor.png)
- [03 图片工具与自由排版](docs/social/03-image-studio.png)
- [04 PWA 与 100vh](docs/social/04-pwa.png)
- [05 本地优先与导出备份](docs/social/05-local-first.png)

---

## 已实现的功能

### 六种创作入口

| # | 入口 | 内容 |
|---|---|---|
| 01 | **Dream Profile** | SIMPLE / COMPLETE（9 页）/ RELATIONSHIP / DREAM SELF / COMMISSION 五种结构 |
| 02 | **Relationship Archive** | OUR STORY、HOW WE LOVE、IN MY EYES、IN THEIR EYES、OUR FAVORITES、双人问答 |
| 03 | **Timeline** | 现实日期 + 故事日期双时间系统、事件分类、重要程度、纪念日自动计算 |
| 04 | **Year Recap** | 封面、年度数字、年度回忆、年度时间线、年度奖项、关系变化、一封信、下一年，共 8 页 |
| 05 | **My Year** | 个人中心的年度总结，包含生活、成长、遗憾、新开始与下一年 |
| 06 | **Letters & Memories** | 多封信件、照片、纪念日、特别回忆；六种信纸样式与自定义落款 |

所有入口都只是起点。创建后，每一页、每个字段、每个模块都可以自由增删、改名、隐藏、复制、排序与重写。

### 统一编辑器

- 三栏桌面布局：页面 / 模块目录 · 实时预览画布 · 当前内容或页面设置面板
- 移动端：顶部标题与保存状态，中央预览，底部工具栏（Pages / Edit / Add / Style / Export）
- 页面：添加、复制、删除、重命名、排序、隐藏、设置封面、背景色/图片、字体、标题/正文/强调色、宽度、最小高度、内边距、圆角、阴影、边框、间距、信纸样式、时间线展示形式
- **34 种内容模块**：标题、副标题、正文、引用、日期、数字、标签、手写、单图、双图、图片网格、相册、Polaroid、图文、资料卡、数据统计、问答卡、标签列表、时间线事件、纪念日卡片、排行榜、评分卡、分割线、贴纸、背景图案、邮票、胶带、爱心、星星、自定义 SVG、信件、自动目录、音乐、自定义模块
- 模块支持：添加、删除、复制、上移/下移、隐藏、改标题、改内容与独立样式（对齐、字体、字号、颜色、背景、宽度、旋转、不透明度、内边距、圆角、斜体、大写）
- **字号真正作用于模块文字**：字号控件只影响当前模块的主要文字（问答、资料、榜单、评分、标签、说明、图片说明、信件、目录、音乐名、自定义文本等），不会自动添加或修改模块底色
- **问答独立字号**：问答模块额外提供「问题字号」和「回答字号」；留空时跟随模块字号，再留空时使用当前主题默认值。问题和回答分别生效，不会改变 Q&A 卡片或页面背景
- **直接翻页**：画布顶部固定显示上一页 / 下一页按钮和 `PAGE 01 / 08` 指示；焦点不在输入框、下拉框、滑块，且没有打开对话框时，按 `←` / `→` 也能直接翻转页面
- **图片自动识别**：上传或选择图片时读取自然像素尺寸并存入素材元数据；旧素材在首次显示时自动补齐。编辑器显示原图尺寸与比例，主图 / 首张图可以自动适配原图比例
- **图片尺寸预设**：1:1、4:5、3:4、2:3、4:3、3:2、16:9、9:16；显示宽度提供 1/4、1/3、1/2、2/3、3/4、满宽等预设，同时支持滑块与精确数字输入
- **非破坏性裁剪 / 取景**：在相框里直接拖拽，或用滑块调整水平 / 垂直焦点与 1–3x 缩放；不会修改素材库里的原图。单图、Polaroid、图文、自定义模块、背景图案、时间线事件图片，以及双图 / 网格 / 相册里的每张图片都支持
- **自由定位与旋转**：任意模块可以切换为自由定位，脱离排版流并按页面百分比摆放。桌面端可直接拖动图片 / 模块，移动端使用左上角拖动柄；X / Y、层级、宽度和旋转（-180°–180°）都有滑块、预设与数字输入
- **所有数字样式都带预设 + 滑块**：字号、旋转、宽度、不透明度、内边距、圆角、自由位置、层级、页面宽度、页面最小高度、内边距、模块间距、页面圆角、裁剪位置与缩放
- **撤销 / 重做**，最多 50 步
- **自动保存**：防抖保存 + 手动保存；状态明确显示 `Saving…` / `Saved` / `Unsaved Changes` / `Save Error`
- **历史版本**：每次保存后自动留快照（最多 24 个），可手动保存快照并恢复
- 离开编辑器时会补一次保存；关闭标签页前如有未保存内容会提醒

![裁剪与取景](docs/screenshots/crop-dialog.png)

![自由定位、旋转与数字滑块](docs/screenshots/free-layout.png)

![问答模块问题字号与回答字号相互独立](docs/screenshots/qa-typography.png)

### 视觉主题

五套完整视觉系统，会同时改变纸张、字体、配色、卡片、图片框、分割线、装饰与页面细节：

- **01 Scrapbook**：复古拼贴 · 撕纸、胶带、Polaroid、打字机质感
- **02 Editorial**：简约杂志 · 大标题、留白、细线、网格
- **03 Kawaii**：可爱手账 · 粉蓝奶油、星星、爱心、圆润卡片
- **04 Archive**：人物档案 · 黑白灰、档案编号、标签、资料卡
- **05 Romantic**：浪漫纪念册 · 奶油色、柔粉、花朵、信纸

主题与内容是分离的：切换主题不会丢失任何文字、图片、页面顺序或模块设置。

![Year Recap 编辑器](docs/screenshots/studio.png)

### 素材库

- 图片：PNG、JPG、JPEG、WEBP、GIF
- 字体：TTF、OTF、WOFF、WOFF2
- 音乐：MP3、WAV、OGG、M4A
- 分类：Images / Fonts / Music / Stickers / Backgrounds
- 多文件上传、拖拽上传、搜索、收藏、重命名、重新分类、预览、删除
- 上传图片时自动读取并显示原始像素尺寸；旧素材在首次显示、选择或使用时于本地补齐
- 素材以 **Blob** 形式独立保存在 IndexedDB，不写进项目 JSON
- 用户字体通过 **FontFace API** 加载，可用于页面字体与模块字体
- 使用中的素材删除前会列出引用位置并二次确认
- 上传前检查浏览器存储配额与单文件大小

### 预览与导出

独立预览路由 `/preview/?project=<id>`：

- 上一页 / 下一页、键盘左右键、页面目录、全屏、返回编辑
- 只显示可见页面，隐藏页面不会出现
- 不包含任何编辑控件

导出（编辑器右上角 Export）：

| 格式 | 说明 |
|---|---|
| **PNG / JPG** | 当前页或全部页面，1x / 2x / 3x（可在设置里默认 2x–4x）；全部页面自动 ZIP 打包 |
| **PDF** | 按页面顺序与比例合成多页 PDF；使用高清页面渲染保证字体与效果 |
| **HTML** | 全屏竖向滚动离线阅读器：页面铺满窗口宽度、连续上下排列，内容超出页面即自然上下滚动；图片、字体、音乐全部内嵌；右下角提供全屏切换（也可按 `F`），不再有翻页栏和灰色衬底 |
| **ZIP 项目备份** | `project.json` + `assets/images`、`assets/fonts`、`assets/music`，可完整恢复 |
| **JSON** | 只包含内容数据（不含素材文件） |

导出的 PNG / JPG / PDF 与离线 HTML 会按照当前裁剪、旋转和自由位置渲染；项目 ZIP 备份会保留图片尺寸、裁剪、自由位置与页面最小高度等新字段。

HTML 导出会把每个可见页面按窗口宽度缩放后连续排列：页面之间没有灰色背景或分页栏；页面比屏幕高时直接上下滚动。背景使用当前视觉主题的纸张/背景层，全屏按钮固定在右下角。

HTML 读者页截图：

![离线 HTML 导出](docs/screenshots/offline-html.png)

### PWA / 安装到主屏幕

- **完整 Web App Manifest**：`standalone` 独立显示、主题色、192 / 512 图标、maskable 图标、Apple Touch Icon、iOS 独立模式 meta、应用快捷方式
- **Service Worker 离线外壳**：生产构建中注册。预缓存首页、Projects、Templates、Assets、Settings、Studio 与 Preview 的静态外壳、对应 RSC `index.txt`、字体、图标、manifest 和离线兜底页
- **离线可继续使用**：Studio / Preview 是静态查询路由，项目数据全部来自 IndexedDB；断网后可以直接重载当前作品、从书架点击作品进入编辑器、在 Studio 与 Preview 之间切换。未缓存的路由会显示 `/offline.html`
- **安装入口**：Chrome / Edge 提供安装 prompt 时，顶部导航会出现 **Install**；Settings 的「安装到主屏幕」里会显示安装按钮、iOS Safari 的添加步骤与离线缓存状态
- **PWA 外壳统一 100vh**：`html`、`body`、`#app-shell`、`.app-frame`、`.app-scroll`、`.home-root` 使用 `100vh`；页面内容在 `.app-scroll` 中滚动，壁纸留在固定的 100vh 外层并使用 `background-size: cover`
- **不再混用 `100dvh`**：Studio、Preview、AppProviders、Loading / Error 状态和移动端底部面板全部使用 `100vh`；也不再依赖固定 `body`
- **安全区适配**：`viewport-fit=cover`；顶部安全区应用到站点头部、Studio 顶栏与 Preview 顶栏，底部安全区应用到移动 dock、Preview 底栏和站点页脚
- **主题同步**：`theme-color` 会随 Cream / Midnight / Meadow 三套界面主题更新；安装图标、manifest 与离线兜底页保持同一套奶油色 / 深棕 / 星光视觉
- **缓存说明**：作品、图片、字体、音乐和历史始终在 IndexedDB，Service Worker 只缓存应用外壳；开发模式不注册 Service Worker

![PWA 安装、离线状态与 100vh 外壳](docs/screenshots/pwa-settings.png)

![移动端 100vh PWA 外壳](docs/screenshots/pwa-mobile.png)

### 数据保护与设置

Settings 页面：

- 三套应用界面主题：Cream / Midnight / Meadow
- 默认视觉主题、默认字体、默认正文色与强调色
- 自动保存开关与延迟
- 紧凑编辑器布局、页码显示
- 默认导出格式与清晰度
- 本地存储占用与浏览器配额
- 申请持久存储
- **安装到主屏幕**：Install prompt、iOS 添加主屏幕步骤、独立显示与离线缓存状态
- **导出完整备份**（全部项目、素材、字体、设置与历史版本）
- **从完整备份恢复**（会二次确认并替换当前数据）
- **清除本地数据**（破坏性操作，二次确认）
- 单项目 ZIP 的导入入口在 **My Projects → 导入备份**

> 重要：数据在浏览器里，清除浏览器数据或更换浏览器后不会自动出现。请定期在 Settings 导出完整备份。推荐把备份 ZIP 放到网盘或移动硬盘。

![Midnight 主题设置](docs/screenshots/settings-midnight.png)

---

## 数据模型

Dexie 数据库名：`my-little-universe`，当前 schema 版本 `2`。

```
Project
└── Document
    └── Pages
        └── Content Blocks

Asset (Blob)  ←通过 assetId 被不同项目复用
Template      ←内置模板记录
Settings      ←应用设置
History       ←历史快照
```

表：`projects`、`documents`、`pages`、`contentBlocks`、`assets`、`templates`、`settings`、`history`。

- 页面样式：`PageRecord.style`（包含 `minHeight` 等）
- 模块内容：`ContentBlock.data`（包含图片 `crop`、`aspectAuto` 等）
- 模块样式：`ContentBlock.style`（包含 `width`、`rotate`、`positionMode`、`freeX`、`freeY`、`zIndex` 等）
- 图片尺寸：`AssetRecord.width` / `AssetRecord.height`，以及多图条目的 `BlockItem.crop`
- 主题：`DocumentRecord.themeId`（+ 项目 `themeId`）
- 字体：`fontFamily: "user:<assetId>"`

版本 2 引入了 `history` 表；版本 1 的数据可以直接升级使用。图片尺寸、裁剪与自由定位字段都是非索引字段，不需要再次升级 Dexie schema。

---

## 项目结构

```
src/
  app/
    page.tsx                    首页 / 创作工作台
    projects/                   My Projects + 单项目 ZIP 导入
    templates/                  六种内容结构与五套主题
    assets/                     素材库
    settings/                   设置、备份与恢复
    studio/page.tsx + StudioClient.tsx     Document Editor（静态查询路由）
    preview/page.tsx + PreviewClient.tsx   独立预览（静态查询路由）
    error.tsx / not-found.tsx
  components/
    AppFrame.tsx                导航与页脚
    publication/                页面与模块渲染（App、HTML 导出、预览共用）
    editor/                     编辑器、检查器、导出、历史、时间线工具
                                （含 ImageCropDialog、ImageToolsBox、NumberSliderField）
    assets/                     素材详情
    home/                       首页 Hero 与入口卡片
    ui/                         按钮、Modal、确认框、空状态
    providers/                  Settings / Toast / PWA / 字体加载 / DB 守卫
  hooks/
  lib/
    db.ts                       Dexie schema
    repository.ts               CRUD、项目复制、历史
    scaffolds.ts                六种创作入口的初始内容
    blockCatalog.ts             34 种模块与默认值
    themes.ts                   五套主题与字体解析
    images.ts                   图片比例、尺寸预设与裁剪辅助
    assets.ts                   上传校验、配额、图片尺寸读取
    dates.ts                    日期与纪念日计算
    export/                     images / pdf / html / backup / fonts / stage
    svg.ts                      SVG 白名单清洗
    basePath.ts                 GitHub Pages basePath 辅助
    routes.ts                   Studio / Preview 查询路由
public/
  manifest.webmanifest          PWA manifest（standalone、图标、快捷方式）
  sw.js                         Service Worker（预缓存 + 离线兜底）
  offline.html                  未缓存路由的离线页面
  icons/                        PWA / Apple Touch 图标
  fonts/                        内置字体
```

---

## 快捷键

| 快捷键 | 行为 |
|---|---|
| `Ctrl/Cmd + S` | 立即保存 |
| `Ctrl/Cmd + Z` | 撤销（输入框内保留浏览器原生文字撤销） |
| `Ctrl/Cmd + Shift + Z` | 重做 |
| `←` / `→` | 预览与编辑画布翻页（输入框、数字滑块、下拉框聚焦或对话框打开时不会触发） |
| `/` | My Projects 页面聚焦搜索 |

编辑画布顶部的上一页 / 下一页按钮在其他设备上始终可用。裁剪对话框里的方向键会保留给数字输入框，不会翻页。

---

## 验证记录

完成时已进行：

- `npm run typecheck` ✅
- `npm run lint` ✅
- `npm run build` ✅
- 浏览器端流程测试（Playwright + 本机 Chrome，生产构建）：
  - 创建六种类型作品，确认预置页数：Complete Profile 9 页、Relationship 7 页、Timeline 3 页、Year Recap 8 页、My Year 9 页、Letters 7 页
  - 逐一手动添加全部 34 种可选模块，页面无报错
  - 修改文字 → 切换五种主题 → 刷新，确认内容仍在
  - 添加/复制/隐藏/删除页面，设置封面，页面排序
  - 添加/复制/隐藏/删除/撤销模块；撤销与重做
  - 上传图片、字体与 WAV 音乐；在编辑器中复用；字体应用到页面
  - 素材收藏、重命名、分类、删除确认
  - 时间线纪念日新增、展示形式切换、跨项目导入年度事件
  - 预览当前页、上一页/下一页、目录
  - PNG/JPG 导出、多页图片 ZIP、多页 PDF、独立 HTML、项目 ZIP、JSON
  - 单项目 ZIP 导入、完整备份导出与完整恢复、清除本地数据
  - 移动端 390 × 844：Pages / Edit / Add / Style / Preview 全部可操作
  - 深色 Midnight 主题与模板页、设置页
  - 新增区域专项验证（Playwright + 本机 Chrome）：
    - 画布顶部按钮与键盘 `←` / `→` 翻页、首尾页禁用状态
    - 上传 1600×900 图片后自动读取尺寸、自动切换 16:9 画框并保留原图比例开关
    - 新建图片网格并上传 1080×1350 与 1600×900 两张图片：首图自动设为 4:5，后续图片不改变统一画框比例，逐张裁剪生效
    - 裁剪对话框拖拽预览、滑块修改焦点和缩放、保存后在画布中应用
    - 宽度 / 旋转 / 页面宽度 / 页面最小高度预设与滑块
    - 开启自由定位后桌面端直接拖动图片，以及移动端触摸拖动左上角手柄
    - 刷新后自动保存的数据仍在；预览、PNG 导出与离线 HTML 渲染正确
    - 项目 ZIP 在全新浏览器配置中导入后，图片尺寸、裁剪、自由位置、宽度、旋转、页面最小高度均保留
    - 移动端 430 × 900：画布翻页按钮、自由定位手柄与底部编辑面板可用，页面无横向溢出
  - 模块文字与 HTML 导出专项验证（Playwright + 本机 Chrome，生产构建）：
    - 关系档案的问答模块：问题字号设为 32、回答字号设为 24 后，问题与回答文字分别变为 32px / 24px；重新打开页面仍保留
    - 调整字号前后，模块 `style.background` 保持为空、`getComputedStyle(block).backgroundColor` 仍为透明，Q&A 卡片背景未被改动
    - 导出的 HTML：7 页全部连续排列，每个 `.pub-page` 宽度等于窗口宽度；页面高度之和大于视口，`document.documentElement.scrollHeight` 为 15293px，滚动后 `scrollY` 变为 14293px
    - HTML 中不再包含页面切换栏；保留右下角固定全屏按钮，点击后进入全屏；移动端 390 × 844 无横向溢出
    - HTML 导出侧复现了问答字号 32px / 24px；正文使用当前主题背景，没有旧版灰米色外衬底
  - PWA / 100vh 专项验证（Playwright + 本机 Chrome，生产构建）：
    - Chrome DevTools Protocol 的 `Page.getInstallabilityErrors` 为空；manifest 无解析错误；顶部 Install 按钮在浏览器提供安装 prompt 时出现
    - Service Worker 控制页面，核心路由、字体、图标、manifest 与 offline 页面已预缓存
    - 断网后重载 Studio 成功；断网访问 Home、Projects 成功；断网点击已缓存作品进入编辑器成功；未缓存路由回退到 `/offline.html`
    - `html`、`body`、`#app-shell`、`.app-frame`、`.app-scroll` 与首页的 `.home-root` 的计算高度都等于视口高度；Studio shell 与 Studio root 为 100vh
    - `.app-frame` 的壁纸为 `background-size: cover`；移动端 390 × 844 外壳高度为 844px，无横向溢出，底部背景为当前主题色而非白色
    - 切换 Midnight / Cream 时 `theme-color` 同步更新；Settings 中 PWA 卡片显示离线缓存 ready
    - 真实 iPhone / iPad 上的 Home Indicator 最终视觉效果未在本次环境中验证；以上结论来自 Chromium 生产构建与 390 × 844 响应式模拟

> 当前仓库不包含自动化测试脚本与测试生成的临时文件；以上为交付前实际执行过的验证记录。

---

## 设计说明与边界

- **Local first**：Next.js 仅用于提供本地页面与资源；作品数据不经过服务端。服务端不会收到你的图片或文字。
- **内容与视觉分离**：主题切换只改 `themeId` 与渲染层，不改任何内容数据。
- **PDF**：采用高分辨率页面图合成 PDF，保证任何字体、胶带、贴纸与阴影都与预览一致；PDF 里的文字不是可搜索文本。
- **音乐**：不会自动播放；预览、编辑器与 HTML 导出的播放按钮都需要读者主动点击。
- **隐藏页面**：在编辑器里仍可查看和继续编辑，但不会进入预览、页码、目录与任何导出文件。
- **素材丢失**：删除正在使用的素材会给出引用位置警告；删除后对应位置会显示“素材已丢失”，不会崩溃。
- **裁剪是框内取景**：保存的是焦点与缩放，不生成新的图片文件，也不改动素材库原图；同一个素材在其他页面或位置不受影响。
- **多图组合**：双图 / 网格 / 相册共用一个画框比例，整体作为一个模块移动；组合里的每张图片可以在各自的取景对话框里单独调整焦点与缩放。需要每张图片独立拖动时，请使用单张图片模块分别添加。
- **自由定位**：模块脱离排版流，不参与页面内容高度计算；如果图片需要摆到页面更下方，请在「页面设置 → 版式与尺寸」里调高页面最小高度。位置用页面百分比存储，因此换设备或缩放页面时保持相对位置。
- **PWA 外壳高度**：外层统一用 `100vh`，主要针对添加到主屏幕后的 standalone 模式；普通 Safari 标签页的地址栏 / 工具栏仍可能改变视觉可视区，这是本次按“优先修复 iOS PWA 底部白边”的取舍。
- **离线范围**：核心页面以及 Studio / Preview 的静态外壳与 RSC 查询外壳都会预缓存，项目数据从 IndexedDB 读取，因此已经在本机的作品在首次打开应用后即可离线进入。Service Worker 会在常规生产构建和 GitHub Pages 静态构建中注册；开发模式不注册。
- **iframe**：本应用内部不使用 iframe。如果未来把应用嵌入外部 iframe，请让 iframe 宿主容器也使用 `100vh`，并保留本应用根节点的 100vh 高度。
- **v1.0 未包含**：云同步、账号体系、多人协作、原生移动 App、用户自定义模板保存与云端 AI 功能。`templates` 表已为后续扩展准备好。
- 图片导出分辨率由 1x / 2x / 3x 选择决定；页面比例来自页面样式本身，不做额外裁剪。

---

## 技术栈

- **Next.js 15** App Router + React 19 + TypeScript
- **Tailwind CSS 3**
- **Dexie 4 / IndexedDB**
- **Service Worker + Web App Manifest**（PWA 独立窗口与离线外壳）
- **html-to-image**（PNG/JPG/PDF 页面渲染）
- **JSZip**（图片打包、ZIP 项目备份、完整备份）
- **jsPDF**（多页 PDF）
- **FontFace API**（用户上传字体）
- **lucide-react**（界面图标）
- 本地打包字体：Playfair Display、DM Sans、Caveat、IBM Plex Mono（SIL Open Font License）

---

## License

This is a personal creative tool project. Add your preferred license before distributing it publicly.
Bundled fonts and icon sets remain under their respective open-source licenses.
