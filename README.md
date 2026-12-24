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
  <strong>换个模型接着聊，找写代码的 Agent 接着改。</strong><br>
  Switch models in one conversation. Talk directly to the agent that wrote your code.
</p>

**CoCaMi** 是一款开源 Mac 应用，让你在熟悉的 Codex 风格界面里一起使用 **GPT、Claude 和 Gemini**。

- **🖥️ 打开项目就能聊。** 左侧选本地文件夹或 SSH 项目，右下角选模型。只用一个模型也能开始，随时可以切到协同模式。
- **💬 换模型，保留讨论。** 想听听另一个模型的意见？它能接着最近的讨论往下聊，省去跨窗口复制方案、重讲背景的工夫。
- **🧭 谁规划，谁执行，你来定。** 让 Planner 拆解任务、跟进进度、检查结果。已经想好怎么做了，也可以直接交给 Executor。
- **📌 直接和执行者聊。** 点开写代码的 Executor（E1），就能单独追问、补要求、让它改代码。把常用模型和 E1 固定在输入框上方，验收后还能找原来的 E1 继续。

<p align="center">
  <a href="#quick-start"><strong>快速开始</strong></a>　·　
  <a href="#workflow">协作方式</a>　·　
  <a href="#playground">更多玩法</a>　·　
  <a href="#faq">常见问题</a>　·　
  <a href="https://github.com/BryceRosky/cocami/releases/download/demo-pixel-tree/cocami.mp4">下载演示视频 ↗</a>
</p>

https://github.com/user-attachments/assets/44647192-748d-42cc-b2f9-9869797650c7

<p align="center"><sub>37 秒演示 · 三个模型协作实现像素树动画。留意第 20 秒，验收已经通过，用户又点开了同一个 E1。画面使用演示数据。</sub></p>

## Quick start

**只装了 Codex？可以直接用它开始。** CoCaMi 会查找已有的 Codex 客户端。需要 Gemini 和 Claude 时，再接入 Antigravity。

当前提供源码版。构建需要 macOS 15+、Xcode Command Line Tools 和带 `node:sqlite` 的 Node.js 24+，无需 `npm install`。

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

> 帮我读一下这个项目。它从哪个文件启动？如果要改一个界面上的按钮，我应该先看哪里？给我文件路径，先别改代码。

## Workflow

### 从一个模型开始，按需加入其他成员

| 你想做什么 | 在 CoCaMi 里怎么做 |
| :-- | :-- |
| 💬 **换个角度讨论** | 在右下角切换模型，沿着同一条主对话继续。 |
| 🧭 **把讨论变成代码** | 切到协同模式，选好 Planner 和 Executor。主对话保留方案，点 E1 可以看执行进度、直接发消息。 |
| ⚡ **方案已定，直接开工** | 点「直接交接」，选执行模型。它会带上最近的主对话，跳过本轮规划。 |
| 📌 **固定常用成员** | 在主对话的模型菜单里点模型旁的图钉。在 E1 面板顶部点图钉，让它在验收后继续待命。 |

在输入框上方，点模型名切换主对话的回复者，点 **E1** 打开右侧独立对话。两边各自保留草稿。常驻名单按对话保存，可以随时取消固定。

<details>
<summary><strong>查看双栏界面</strong> · 左边和 Planner 讨论，右边直接追问 E1</summary>

![CoCaMi 的阅读清单示例。主对话保留筛选方案，右侧 E1 解释分享链接时如何处理阅读位置。](preview.png)

右侧面板按需展开，拖动分隔线就能调整宽度。截图使用虚构项目和演示数据。

</details>

## Playground

下面是几种搭配。模型和分工都可以自由选择。

<details>
<summary><strong>🐛 排查故障 · 让两个模型的分歧变成一条测试</strong></summary>

假设搜索结果偶尔不对。GPT 怀疑防抖时间太短，Claude 认为旧请求的结果覆盖了新结果。谁说得对？

> 交给 E1。先别改业务代码。让搜索 `ca` 的请求比 `cat` 晚返回 300 毫秒，看看输入框里是 `cat` 时，列表里显示的是谁的结果。

如果能复现，再让同一个 E1 修复并重跑测试。回到主对话，问 Planner 一个更难的问题——用户清空输入框后，迟到的请求还会把列表填回来吗？

</details>

<details>
<summary><strong>🔬 科研协作 · 两次准确率都是 84%，下一轮该试什么？</strong></summary>

这次让 Claude 一起想点子，Codex 跑实验，Gemini 把结果讲清楚。三个成员都固定在这条对话里。以下数字仅作演示。

#### 讨论假设

> **我问 Claude**　多给模型几段参考资料，它会答得更准吗？如果只能跑两组实验，你会怎么设计？

Claude 提出两种可能。多出的段落能补上关键证据，也可能引入干扰。我们决定固定模型、提示词和检索排序，只改变送入模型的段落数，并保留逐题结果。

#### 交给 Codex 执行

在原对话切到协同模式，选 Claude 做 Planner，Codex 做 Executor，允许编辑项目。

> 复用评估脚本，在开发集同一批 1,000 道题上比较 top-3 和 top-8。保存每道题的 ID、预测和对错，附上命令和结果路径。

两组各答对 840 道。点开刚才写脚本的 E1 追问，**两次答对的是同一批题吗？**

> 先别重跑。用已有结果按 ID 对齐，检查缺失和重复，按项目里的长短题分组统计。

| 开发集 | 给 3 段时答对 | 给 8 段时答对 | 错 → 对 | 对 → 错 |
| :-- | --: | --: | --: | --: |
| 短题 · 800 道 | 720 | 704 | 8 | 24 |
| 长题 · 200 道 | 120 | 136 | 20 | 4 |
| **合计** | **840** | **840** | **28** | **28** |

#### 让 Gemini 讲清楚，再和 Claude 想下一步

带着表格回到主对话，点 Gemini，问「组会上怎么用两句话讲清楚这个结果？」

> **Gemini**　总分没变，答对的题却换了 28 道。多给五段资料后，长题多答对了 16 道，短题少答对了 16 道，正好抵消。

点回 Claude 讨论下一轮。题目长短只是线索，能不能**只在前三段证据不足时继续检索**？先让同一个 E1 抽几道题，列出两版答案和新增资料，核实原因后再决定要不要跑新实验。

</details>

<details>
<summary><strong>🧪 做消融实验 · 先确认两个版本真的只差一个变量</strong></summary>

准备给论文补一组消融实验。你本来只想关掉一个模块，复制配置时却可能连学习率和数据增强也改了。

> 先别提交训练任务。对比两条启动命令、配置继承关系和命令行覆盖项。除了目标模块，还有哪些参数的最终值不同？无法确定的请标出来。

再让 E1 把这次排查变成下次能复用的检查。

> 写一个只读的配置对比脚本，允许两边的模块开关和输出目录不同。其他差异逐项列出，附上来源。

</details>

<details>
<summary><strong>🧩 接手陌生仓库 · 让写代码的人带你读代码</strong></summary>

先在主对话里让 Planner 画出「点击保存」到「写入数据库」的调用链。请 E1 修复其中一步并补一条回归测试，再点开它问。

> 如果把你刚才改的那一行恢复，哪个断言会先失败？先给我一个提示，等我猜完再解释。

主对话可以继续梳理整个项目。右边这段对话，留给你真正想弄懂的那几行代码。

</details>

<details>
<summary><strong>🎛️ 调交互 · 看到第一版之后，才知道自己想要什么</strong></summary>

比如做一个命令面板，功能已经验收通过，自己用起来却觉得慢。点开固定过的 E1。

> 保留快捷键、搜索和布局。只把打开动画从 240 毫秒改成 120 毫秒，给我一个能来回切换的本地对比。

等手感调好，再回到主对话，请 Planner 检查键盘焦点、Esc 关闭和减少动态效果设置。你决定哪一种更顺手，模型帮你检查有没有漏掉的行为。

</details>

### 如果由你设计下一步

下面是想和社区一起探索的问题。它们还没有定论，也不代表已经提供的功能。

| 设计问题 | 一个具体的选择 |
| :-- | :-- |
| ↔️ **谁该知道这次改动？** | 你在右边让 E1 把动画放慢一倍，左边的 Planner 还按「3 秒内播完」验收。E1 应该立即提醒它，还是等你点一下「同步到计划」？ |
| 🧠 **什么值得记住？** | 「这个仓库用 pnpm」和「这次先跳过动画」应该记多久？下次开新对话时，你想先看到哪些将被带入的决定？ |
| ✂️ **交接时带走什么？** | 换模型前，如果能预览交接内容，你会保留整段讨论，还是只勾选已确认的结论、相关文件和失败测试？ |
| 🔍 **怎样才算做完？** | 修复一个故障，你想看测试由红变绿。改一个交互，你可能想看两版并排运行。哪一步必须等你亲自试过才能结束？ |
| 💤 **E1 什么时候可以退场？** | 一周后重开项目，代码已经变了几十次。你希望原来的 E1 先读一遍差异，还是让新成员接手一份简短的交接记录？ |
| ⏱️ **第二个模型值不值得叫？** | 如果多一次复核要等半分钟，哪些任务值得等？哪些任务你更希望一个模型直接做到底？ |

**你在哪一刻想亲自接过对话？** 欢迎在 [Issues](https://github.com/BryceRosky/cocami/issues) 留下一个具体片段。写三句就够了——当时在做什么、你插了哪句话、结果发生了什么变化。请先隐去项目和账号信息。

## FAQ

<details>
<summary><strong>固定三个成员，会同时调用三个模型吗？</strong></summary>

固定操作不会发起模型推理。单模型模式下，只有你选中的模型回复。协同模式下，Planner 可以按任务调用 Executor。直接发给 E1 的消息进入它的独立对话，执行中的消息可能排队。

CoCaMi 在本地保存常驻名单、对话和 E1 编号。空闲客户端可以回收，再次唤起时会使用最近的相关记录。长对话会截取部分内容，模型是否可用取决于当前主机和账号。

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

运行 `node --no-warnings check.mjs` 使用模拟客户端和临时数据库测试，不会向模型发送消息。提交截图或日志前，请移除聊天、账号、路径和登录信息。

CoCaMi 是独立开源项目，使用 [Codex App Server](https://developers.openai.com/codex/app-server/) 和 [Antigravity CLI](https://antigravity.google/terms/)。仓库不分发这些客户端或模型。

[MIT License](LICENSE) · 随附的 [markdown-it](markdown-it.min.js) 保留了原作者的许可声明。
