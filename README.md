<p align="center">
  <img src="CoCaMi.svg" width="100%" alt="CoCaMi · 通过 Codex 和 Antigravity 在 Mac 上使用 GPT、Gemini 和 Claude">
</p>

<p align="center">
  <a href="#quick-start"><img alt="macOS 15+" src="https://img.shields.io/badge/macOS-15%2B-747F9B?style=flat-square&amp;logo=apple&amp;logoColor=white&amp;labelColor=1C2133"></a>
  <a href="./cocami.swift"><img alt="Swift · AppKit" src="https://img.shields.io/badge/Swift-AppKit-F67547?style=flat-square&amp;logo=swift&amp;logoColor=FF774E&amp;labelColor=1C2133"></a>
  <a href="./engine.mjs"><img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-399B72?style=flat-square&amp;logo=nodedotjs&amp;logoColor=74D997&amp;labelColor=1C2133"></a>
  <a href="#faq"><img alt="SQLite · local" src="https://img.shields.io/badge/SQLite-local-5485C4?style=flat-square&amp;logo=sqlite&amp;logoColor=8EC5FF&amp;labelColor=1C2133"></a>
  <a href="./LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-8B7EDD?style=flat-square&amp;logo=opensourceinitiative&amp;logoColor=C1B4FF&amp;labelColor=1C2133"></a>
</p>

<p align="center">
  <strong>一个对话框，三个模型。谁写的代码，就找谁改。</strong><br>
  GPT, Gemini and Claude in a familiar Codex layout. Talk directly to the agent writing your code.
</p>

<p align="center">
  <a href="#quick-start"><strong>快速开始</strong></a>　·　
  <a href="#workflow">协同模式</a>　·　
  <a href="#faq">常见问题</a>　·　
  <a href="https://github.com/BryceRosky/cocami/releases/download/demo-pixel-tree/cocami.mp4">下载演示视频 ↗</a>
</p>

https://github.com/user-attachments/assets/44647192-748d-42cc-b2f9-9869797650c7

<p align="center"><sub>37 秒演示 · GPT 推导螺线，Claude 检查遮挡，Gemini 规划，Codex 写 Swift。项目、对话与额度为演示数据。</sub></p>

## Quick start

**只装了 Codex？从一个模型开始就够了。** CoCaMi 是一个 macOS 桌面应用，布局借鉴了 Codex。左侧打开本机项目，右下角选模型，在输入框里直接提问。用到多模型协作时，再接入另一个客户端。

### 从源码运行

需要 macOS 15+、Xcode Command Line Tools 和带 `node:sqlite` 的 Node.js 24+。无需 `npm install`。

```sh
git clone https://github.com/BryceRosky/cocami.git
cd cocami
./build.sh && open build/cocami.app
```

在 **服务器 → 本机** 查看已经识别的客户端和模型。使用你自己的登录和额度，下面两项任选一项即可起步。

| 已有客户端 | 可用模型 | 如何接入 |
| :-- | :-- | :-- |
| [Codex](https://developers.openai.com/codex/cli/) | **GPT** | 优先检测 ChatGPT 或 Codex 桌面应用内置的 `codex`，再从 `PATH` 查找。 |
| [Antigravity](https://antigravity.google/docs/cli) | **Gemini** · **Claude** | 安装并登录 `agy`。右下角的模型列表按当前主机和账号显示。 |

第一次可以在只读模式里试试这句话。

> 从哪里启动这个项目？找出入口文件，解释第一屏是怎么渲染的。

## Workflow

### 一个项目，一条主对话

视频里，第一版已经通过验收。直到看到 116 颗灯一起亮，才知道还想改哪里。

> 别一次全亮。让灯从下往上逐圈亮，星星最后亮。

点开右上角的 **E1**，直接把这句话发给刚写完渲染代码的 Executor。它可以沿用第一版的灯珠位置，只改点亮顺序。关掉右侧面板，Gemini 的方案和验收记录仍在主对话里。

| 你想做什么 | 在 CoCaMi 里怎么做 |
| :-- | :-- |
| 💬 **换个模型听听意见** | 在输入框右下角从 GPT 切到 Claude，接着刚才的问题聊。 |
| 🧭 **让一个模型规划，另一个写代码** | 选 **协同模式**，指定 Planner 和 Executor。Planner 给出计划、分派任务并验收结果。 |
| ⚡ **方案已定，直接开工** | 点 **直接交接**，选执行模型。它会带上最近的主对话，跳过本轮规划。 |
| 📌 **留住写过这段代码的 E1** | 在 E1 面板顶部点图钉。即使整项验收通过，它也会继续待命，点原来的编号就能接着聊。 |

<details>
<summary><strong>查看双栏界面</strong> · 左边和 Planner 讨论，右边直接追问 E1</summary>

![CoCaMi 的阅读清单示例。主对话保留筛选方案，右侧 E1 解释分享链接时如何处理阅读位置。](preview.png)

右侧面板按需展开，拖动分隔线就能调整宽度。截图使用虚构项目和演示数据。

</details>

## FAQ

<details>
<summary><strong>常驻的 Executor 会一直消耗额度吗？</strong></summary>

待命期间不会主动请求模型。CoCaMi 保留的是 E1 的编号和对话，空闲客户端会回收。再次唤起时会使用最近的会话记录，过长的上下文会被截取。执行中的补充消息可能排队，等当前批次结束后再处理。

</details>

<details>
<summary><strong>可以只用一个 Executor，或者让多个同时工作吗？</strong></summary>

默认由一个 Executor 连续完成多个步骤。在协同设置中开启「允许并行」后，Planner 可以把互不依赖、修改范围不重叠的工作分给多个 Executor。点击各自的编号即可单独交流。

</details>

<details>
<summary><strong>我的项目在 SSH 服务器上，模型在哪台机器运行？</strong></summary>

通过左侧的「添加 SSH 项目」选择已信任、可非交互登录的主机和远程目录。「服务器」会分别显示每台机器上的 Codex 和 Antigravity。优先使用远端客户端。若选择标有「本机接入 → SSH」的模型，本机 Antigravity 会收到远程文件内容和命令结果。

</details>

<details>
<summary><strong>启动后找不到模型或 Node.js？</strong></summary>

先看「服务器 → 本机」里的命令路径和登录状态。如果终端可以运行、Finder 启动却失败，请检查 `~/.local/bin`、Homebrew 的 bin 目录或 `/usr/local/bin`。也可以从模型菜单刷新模型和额度。

</details>

## 权限与数据

- **新对话默认只读。** 写代码前选择「允许编辑项目」。完全访问允许单模型和 Executor 修改项目外文件，当前对话会记住该权限。Planner 仍使用受限模式，具体限制由对应客户端执行。
- **切换模型会传递上下文。** 相关对话、文件内容和执行结果可能发送给另一家服务商。「直接交接」最多附带最近约 1.6 万字符的主对话。请先确认项目内容可以共享。
- **本地记录** 保存在 `~/Library/Application Support/cocami/desk.sqlite`，数据库未单独加密。停止执行不会撤销已经写入的文件。

## 开发与贡献

[Swift 窗口](cocami.swift) · [WebKit 界面](index.html) · [Node.js 协作逻辑](engine.mjs) · [离线测试](check.mjs)

运行 `node --no-warnings check.mjs` 使用模拟客户端和临时数据库测试，不会向模型发送消息。欢迎在 [Issues](https://github.com/BryceRosky/cocami/issues) 分享你的工作方式。提交截图或日志前，请移除聊天、账号、路径和登录信息。

CoCaMi 是独立开源项目，使用 [Codex App Server](https://developers.openai.com/codex/app-server/) 和 [Antigravity CLI](https://antigravity.google/terms/)。仓库不分发这些客户端或模型。

[MIT License](LICENSE) · 随附的 [markdown-it](markdown-it.min.js) 保留了原作者的许可声明。
