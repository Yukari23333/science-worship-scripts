# Science Worship Scripts

Science Worship 角色卡的远程界面脚本。仓库：`Yukari23333/science-worship-scripts`。

## 首次发布（网页操作）

1. 将 ZIP 解压后的文件及目录上传到仓库 main 分支根目录（不要把外层文件夹或 ZIP 本身上传）。保留 `src/`、`dist/`、`tools/`、`loaders/` 的目录结构。原 README 可以覆盖；若网页提示同名文件冲突，可直接编辑原 README。
2. 在仓库右侧 Releases → Draft a new release（或 [新建发布](https://github.com/Yukari23333/science-worship-scripts/releases/new)）中，选择创建新标签 `1.0.0`（不要加 v），目标 main，标题 `1.0.0`，发布。
3. 验证下列三个地址能够打开，确认不是错误页面。首次发布可能有缓存延迟。
   - https://cdn.jsdelivr.net/gh/Yukari23333/science-worship-scripts@1.0.0/dist/release.json
   - https://cdn.jsdelivr.net/gh/Yukari23333/science-worship-scripts@1.0.0/dist/status-bar.js
   - https://cdn.jsdelivr.net/gh/Yukari23333/science-worship-scripts@1.0.0/dist/opening.js
4. 导入单独提供的远程托管版角色卡；已有相同 V3 角色卡及存档，可在酒馆助手内分别用 `loaders/status-bar-loader.txt`、`loaders/opening-loader.txt` 替换对应脚本。不要同时启用旧正文脚本。MVU、变量结构、世界书及开场白保持原样。

## 目录

- `src/`：可编辑源码。当前基线：状态栏 V7 / 开局 V3。
- `dist/`：正式发布文件与 SHA-256 清单，不手改。
- `loaders/`：构建生成的酒馆助手加载器。
- `tools/build.py`：构建脚本（Python 3.9+，可选 Node.js 进行语法检查）。
- `tools/publish.py`：在已登录 Git 的本地克隆内构建、提交、推送新标签、验证 CDN，再更新渠道。
- `channels.json`：各大版本最新兼容版本；`latest` 仅供展示。

## 后续更新

在本地克隆仓库，修改 `src/`。例如发布 `1.0.1`：

```sh
python tools/publish.py 1.0.1
```

如需纯网页发布，先本地运行 `python tools/build.py 1.0.1`，上传修改后的 `src/`、`dist/`、`loaders/`，提交 main，再创建同名标签。确认 CDN 文件完整后，再将 `channels.json` 中 `1` 和 `latest` 改为 `1.0.1`。如自动脚本在 CDN 校验阶段失败，确认标签已经推送后执行 `python tools/publish.py 1.0.1 --promote-only`。

新功能如果仍兼容旧卡，使用 1.x；变量结构不兼容时，发布 2.x，并为新版卡生成 2.x 加载器，保留 `channels.json` 的 `1` 项。已经发布的标签不得重写。回滚应使用更高的新版本重新发布稳定源码，而不是改旧标签。

## 加载与诊断

同一张卡的两个加载器必须来自同一次构建。1.0.11 起的新版加载器在每次完整刷新时先查询 GitHub Raw 最新渠道（绕过浏览器缓存），仅在直连失败时使用 CDN 渠道的最高有效版本；结合本地已验证版本，优先尝试最高兼容版本。两个脚本都下载成功并校验后才执行；失败则整组回退至已验证缓存版本或卡内保底版本。此前已导入的角色卡内嵌旧加载器，需一次性同时替换 `loaders/status-bar-loader.txt` 与 `loaders/opening-loader.txt` 才能使用新版更新机制，无需重新导入角色卡或删除存档。下载清单验证文件标识、UTF-8 长度，安全上下文中额外验证 SHA-256。支持三个 jsDelivr 镜像及 GitHub Raw。脚本运行时抛错不会自动重跑其他版本。浏览器主窗口控制台可查看 `window.__SW_REMOTE_V1__.loaded`。浏览器 CSP、iframe 沙箱或网络策略可能阻止远程模块执行，需要实际环境验证。

## 权限与安全

远程脚本以酒馆助手脚本权限执行，请保护仓库账号和发布权限。不要上传聊天存档、API 密钥或私人信息。开局脚本保留了原卡内嵌图片；公开发布前请确认原卡及素材的再分发授权。清单哈希用于文件一致性检查，不是独立的发布者签名；它不能防止仓库本身遭篡改。

### 手动检查与更新

1.0.12 起，状态栏「设置 → 更新与维护」显示当前运行版本与最新兼容版本。点击「检查更新」刷新渠道信息；发现新版本后可点击「立即更新」，整组下载校验通过并确认后刷新页面应用。若下载失败，不替换正在运行的脚本。保留原有清除缓存入口。
命运建档首页也提供同样的版本显示和手动更新入口，与状态栏共享版本服务，不需额外替换加载器。
