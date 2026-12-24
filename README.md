<p align="center">
  <img src="cocami.png" alt="趴在汉堡上的像素柯基" width="112" height="112">
</p>

<h1 align="center">cocami</h1>

<p align="center"><strong>在同一个 Mac 窗口里用 GPT、Gemini 和 Claude 写代码。</strong></p>

<p align="center">One macOS workspace for GPT, Gemini and Claude. Talk directly to the agent writing your code.</p>

cocami 的布局借鉴了 Codex。左侧选项目，右下角切模型。你可以先和 Gemini 讨论方案，再在同一条对话里让 Codex 动手。想改个细节，点开右上角的 **E1**，直接和写代码的 Executor 聊。主对话仍然留给 Planner。

**已经在用 Codex？** [构建并打开 cocami](#在-mac-上运行) 后，到 **服务器 → 本机** 查看是否已经列出 GPT 模型。如果能看到，就可以直接选项目开始。想接入 Gemini 和 Claude，再配置 Antigravity CLI（`agy`）。

![cocami 示例。中间是 Gemini 的计划和阶段验收，右边是用户直接向 GPT 执行者 E1 追问链接分享行为](preview.png)

*这是用虚构项目和演示数据生成的界面截图。中间和右边是同一个任务里的两段对话。*

## 用起来是什么样的

**自己指定模型。** GPT 通过 Codex 接入，Gemini 和 Claude 通过 Antigravity 接入。单模型和协同模式可以中途切换。可用模型取决于账号和当前主机。

**本机或 SSH。** 每个项目关联一个本机文件夹或远程目录。在「服务器」里可以查看各台机器检测到了哪些客户端。

**Executor 有自己的对话。** Planner 负责拆解任务、检查进度和验收。你可以直接给 Executor 补充要求、问实现细节，或者让它再试一种写法。完成一个阶段后，它会留在原来的对话里待命。点击 E1 才会展开右侧对话，可以拖动分隔线调整宽度。

## 比如，给阅读清单加一个「稍后读」

我会先跟 Gemini 讨论一个细节。

> 从列表中间打开一篇文章再返回，我想回到刚刚读到的位置。这个状态应该放在哪儿？

方案定了，点 **直接交接**，选一个 GPT 模型。确认权限后点击发送，E1 会带着刚才的讨论开始实现。想先让 Planner 列出步骤和验收标准，也可以选 **协同模式**。

这时我突然想到另一个问题。点开右上角的 **E1**，直接问写代码的那个模型。

> 如果我把链接发给朋友，他也会跳到我读的那一篇吗？

E1 可以结合刚写的代码解释，链接里只保存筛选条件，阅读位置留在当前标签页。接下来我可以直接让它补一条分享链接的测试，再回到主对话看 Planner 的验收结果。

这只是我喜欢的用法。你可以让 Claude 做 Planner，也可以只开一个模型，从讨论一直做到交付。

<details>
<summary>「常驻」会一直占用客户端吗？</summary>

E1 保留自己的编号和对话。完成阶段任务后，它会待命，后续分工可以继续交给它。整体验收通过且没有排队消息时，它会转为已完成。如果希望它继续待命，点右侧顶部的图钉即可。

待命期间不会主动请求模型。空闲进程有数量和轮次上限，进程回收后会用最近的会话记录恢复上下文，较长的记录会截取。执行中给 E1 的消息可能排队，等当前批次结束后再处理。

</details>

## 在 Mac 上运行

当前提供源码预览版，界面为中文。已在 Apple 芯片的 macOS 15 上构建，离线测试覆盖 Node.js 24 和 25。

1. 安装 Xcode Command Line Tools 和带有 `node:sqlite` 的 Node.js 24 或更高版本。
2. 准备至少一个已登录的客户端。cocami 会优先查找 Mac 上 ChatGPT 或 Codex 应用内置的 `codex`，再从 `PATH` 查找。如果本机没有可用客户端，可以安装 [Codex CLI](https://developers.openai.com/codex/cli/) 或 [Antigravity CLI](https://antigravity.google/docs/cli)。在两家服务间交接需要两个客户端都可用。
3. 下载源码，在源码目录执行以下命令。无需 `npm install`。

```sh
node --no-warnings check.mjs
./build.sh
open build/cocami.app
```

第一条命令使用模拟客户端和临时数据库，不会向模型发送消息。构建得到的是本机签名的应用。

首次打开可在左侧 **服务器 → 本机** 检查命令路径和可用模型。如果 Finder 启动后找不到 Node.js，请确认它位于 `~/.local/bin`、Homebrew 的 bin 目录或 `/usr/local/bin`。远程项目需要已信任、可非交互登录的 SSH 主机。

## 第一次交接前

- **先看权限。** 新对话默认只读。需要写代码时选择「允许编辑项目」。开启「完全访问」后，单模型和 Executor 可以运行命令并改动项目外的文件，当前对话会记住该选择。Planner 仍使用 Codex 的只读模式或 Antigravity 的沙箱计划模式。具体限制由对应 CLI 执行。
- **确认谁会看到什么。** 切换模型、分工和验收可能把相关对话、文件内容或执行结果传给另一家服务商。「直接交接」会附带最近约 1.6 万字符的主对话。使用本机 Antigravity 处理 SSH 项目时，读取的远程内容也会传给所选模型。请先确认这些内容可以共享。
- **使用自己的账号和额度。** 本地会话记录保存在 `~/Library/Application Support/cocami/desk.sqlite`，数据库未单独加密。模型服务各自处理收到的数据。点击停止不会撤销已写入的文件，建议先用测试项目试一下。

## 一起试试

你会把哪些事交给 Planner，又会在哪一刻直接点开 E1？欢迎在 Issues 里分享你实际用过的一段流程。贴截图或日志前，请先去掉私人对话、路径、主机名和登录信息。

---

cocami 是独立项目，使用 [Codex App Server](https://developers.openai.com/codex/app-server/) 和 [Antigravity CLI](https://antigravity.google/terms/)。仓库不分发这些客户端或模型。

项目采用 [MIT 许可](LICENSE)。随附的 [markdown-it](./markdown-it.min.js) 保留了原作者的 MIT 许可声明。
