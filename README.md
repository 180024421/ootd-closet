# OOTD Closet

本地衣橱 + 随机今日穿搭 + 虚拟试穿 + 小红书竖版分享卡

**状态：** v2 已完成（虚拟试穿、备份、穿搭记录、自动标签）

## 文档

| 文档 | 路径 |
|------|------|
| v1 设计规格 | [docs/superpowers/specs/2026-08-11-ootd-closet-design.md](docs/superpowers/specs/2026-08-11-ootd-closet-design.md) |
| v1 实现计划 | [docs/superpowers/plans/2026-08-11-ootd-closet.md](docs/superpowers/plans/2026-08-11-ootd-closet.md) |
| v2 试穿设计 | [docs/superpowers/specs/2026-08-12-virtual-tryon-design.md](docs/superpowers/specs/2026-08-12-virtual-tryon-design.md) |

## 受众

小红书向轻工具：好看、可截图、可种草；本机优先，默认不上云。

## v2 功能

- **试穿 Tab** — 上传自拍，点四个点标一次身体（左肩/右肩/腰胯/脚踝），之后挑衣服就能看到穿上的样子
  - 衣服图自动去背景，按肩宽、腰线、脚踝线缩放摆放，并跟随肩线倾角
  - 正面 / 背面视角切换；单品可另存一张背面图
  - 「大小 / 左右 / 上下」三个滑块微调，调好后这件衣服会记住
  - 效果说明：本机是**贴图预览**，看版型和配色够用，褶皱光影不是真实上身
- **云端高保真试穿（可选，默认关闭）** — 在「我的」填自己的 Gemini 图像模型 API Key 才出现入口；点了才会把自拍和衣服图上传，不填则完全离线
- **备份** — 导出 / 导入单个 JSON（含图片），支持覆盖或按 id 合并；备份文件不含 API Key
- **记录 Tab** — 收藏成套搭配；月历标记哪天穿了哪套
- **自动颜色标签** — 入库时识别主色并预选，用户可改

## v1 功能

- **衣橱 Tab** — 添加/浏览/编辑标签/删除单品；品类（上装/下装/鞋/外套）、季节、颜色多选标签
- **今日 Tab** — 按季节/颜色筛选，按品类随机一套；空槽位跳过并提示「还没有…哦」；筛选后无法组成时禁用随机
- **分享卡** — 竖版 PNG（约 1080×1440）；可编辑文案 + 可选水印
- **我的 Tab** — 关于说明 + 清空全部数据
- **图片压缩** — 入库前最长边约 1200px
- **IndexedDB** — 本地存储，无账号
- **PWA** — 可添加到主屏幕，离线查看已有衣橱
- **Tauri 2** — Windows 桌面壳，与网页功能一致
- **视觉** — 软雾灰底 + 雾霾蓝点缀

## 仍然不做

- 账号 / 云同步 / 社交 / 天气联动 / 支付
- 自动搭配推荐
- 端上跑扩散模型试穿（权重几 GB，手机浏览器扛不住；要照片级效果走自带 Key 的云端）

## 隐私

照片和标签存在本机 IndexedDB，没有账号、没有服务端。唯一会联网的是「云端高保真试穿」：
只有你自己填了 API Key 并主动点那个按钮时，这次的自拍和所选衣服才会发到你配置的服务；
Key 存在本机 settings 里，不进备份文件。

## 技术约定

- 前端：Vite + React + TypeScript
- 手机：PWA（可添加到主屏幕、离线可用）
- 桌面：Tauri 2 包同一套 Web UI
- 数据：IndexedDB（v2 含 `items` / `avatars` / `outfits` / `settings`）；不做账号/云同步
- 试穿：canvas 抠图 + 身体锚点贴图合成，纯本机、无模型下载

## 系列仓库

| 仓库 | 说明 |
|------|------|
| ootd-closet | 衣橱 / OOTD（优先实现） |
| wish-envelope | 愿望攒钱 |
| skincare-timer | 护肤打卡 |
| cute-pomodoro | 番茄钟 / 倒计时 |

## 本地开发

```powershell
npm install
npm run dev      # 开发服务器 http://localhost:5173
npm test         # Vitest 单元测试
npm run build    # 生产构建（tsc + vite build）
npm run preview  # 预览构建产物
```

## 桌面（Tauri 2）

Windows 上跑原生壳需要：

- **Rust**（`rustup` / `rustc`，建议稳定版）
- **Visual Studio Build Tools**（含 C++ 桌面开发 / MSVC 工具链）
- **WebView2**（Windows 10/11 通常已预装；否则安装 [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)）

```powershell
npm install
npm run desktop:dev    # Vite + Tauri 开发窗口
npm run desktop:build  # 生产构建并打包安装包
```

`desktop:dev` 会先跑 `npm run dev`（`http://localhost:5173`），再打开标题为 **OOTD Closet** 的窗口加载同一套 UI。

## 验收

v1：

- [ ] 手机 Chrome/Safari：添加单品、随机穿搭、导出 PNG
- [ ] PWA 安装后可离线打开已有衣橱
- [ ] Windows Tauri 与网页行为一致
- [ ] `npm test` 与 `npm run build` 通过

v2：

- [ ] 上传自拍并标定后，选衣服能看到贴上身的效果
- [ ] 平铺白底衣服图能自动去背景；复杂背景会提示并退回原图
- [ ] 微调滑块保存后重开仍生效
- [ ] 导出备份 → 清空 → 导入，衣橱、自拍、搭配都回来
- [ ] 不填 API Key 时全程离线，试穿页没有云端按钮
