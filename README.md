# OOTD Closet

本地衣橱 + 随机今日穿搭 + 小红书竖版分享卡

**状态：** 开发中（第一版）

## 受众

小红书向轻工具：好看、可截图、可种草；本机优先，不上云。

## 技术约定（全系列）

- 前端：Vite + React + TypeScript
- 手机：PWA（可添加到主屏幕、离线可用）
- 桌面：Tauri 2 包同一套 Web UI
- 数据：默认本地（IndexedDB）；第一版不做账号/云同步

## 系列仓库

| 仓库 | 说明 |
|------|------|
| ootd-closet | 衣橱 / OOTD（优先实现） |
| wish-envelope | 愿望攒钱 |
| skincare-timer | 护肤打卡 |
| cute-pomodoro | 番茄钟 / 倒计时 |

## 本地

```powershell
cd D:\project\ootd-closet\.worktrees\ootd-v1
npm install
npm run dev      # 开发服务器 http://localhost:5173
npm test         # Vitest 冒烟测试
npm run build    # 生产构建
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
