# @local/dsh-advisor

顾问（Advisor）：把 MiniMax Code 的顾问功能搬到 DeepSeek Harness。主模型在动手前、卡住时、换方向前、收尾前，把完整对话交给另一个模型审阅，拿回建议再继续。顾问只读，不改文件、不跑命令。

GitHub：[ExplodingRDX/dsh-advisor](https://github.com/ExplodingRDX/dsh-advisor) · [Releases](https://github.com/ExplodingRDX/dsh-advisor/releases) · 功能、用法与已知差异见 [docs/DETAIL.md](docs/DETAIL.md)。

## 安装

要求 DSH **0.4.0-rc.1**（其他版本未验证；升级 DSH 后如提示不兼容，请先更新插件）。

### 从 GitHub 克隆后安装（推荐，方便更新）

1. 克隆仓库到本机任意位置（文件夹里直接就是 `package.json`）：

   ```sh
   git clone https://github.com/ExplodingRDX/dsh-advisor.git D:\dsh-advisor
   ```

2. 打开 DSH → 左侧 **插件** → 右上 **添加插件** → 填入这个文件夹的完整路径（例如 `D:\dsh-advisor`）→ 确认安装。

   也可以在 `dsh` CLI 已加入 PATH 时用命令行：

   ```sh
   dsh plugin --profile desktop add D:\dsh-advisor
   ```

### 直接让 DSH 从 GitHub 安装

```sh
dsh plugin --profile desktop add github:ExplodingRDX/dsh-advisor
```

这种方式安装的是默认分支的最新提交。它不属于 npm 发布版，DSH 的版本更新不会自动替换它；需要更新时请按下面的「更新」操作，或改用前面的克隆方式安装。

### 离线安装

从 [Releases](https://github.com/ExplodingRDX/dsh-advisor/releases) 下载对应版本的源码 ZIP 解压后，把 `dsh-advisor` 文件夹加入插件，方法和克隆方式第 2 步相同。

## 更新

- **克隆方式安装**：执行 `git -C D:\dsh-advisor pull` 拉取新代码，然后在 DSH 插件页把「顾问」关掉再打开（或重启 DSH），让 DSH 重新加载本地插件。
- **`github:` 方式安装**：先在插件页移除旧版，再重新添加 `github:ExplodingRDX/dsh-advisor` 获取最新提交。

## 快速开始

- 顾问**按对话启用、默认关**：打开任意对话 → 输入框右下角的**模型菜单** → 看到「顾问」开关 → 打开 → 在出现的「模型」里选一个顾问模型（可选思考强度）。每对话的选择存在该对话日志里，其他对话不受影响。
- 可选：**设置 → 顾问** 里只有一个全局「启用顾问」开关（默认开）。
- 之后正常对话即可：主模型会在关键节点**按需调用**顾问；系统提示会明确写出顾问是否已开启、用的模型与思考强度，也会提醒主模型在动手前、卡住时、换方向前、收尾前咨询。也可以在消息里直接说「先问问顾问」。
- 本插件**不做定期审阅**：不会按步数/时间自动触发顾问，也不会在收尾前自动追加一次审阅；只有主模型主动调用或你要求它调用时才会产生顾问请求。
- 按需咨询时对话里出现一行「咨询顾问 · 模型名」，完成后点开这一行看完整建议。

## 注意

- 每次咨询会把**完整对话（含工具结果、图片）**发给所选顾问模型的提供方，敏感对话请先确认提供方。
- 无单次超时：咨询会一直等到模型回复，或你点「停止」取消。

## 许可证与声明

本项目原创部分采用 [MIT + No Capture License (MITNC-1.1)](LICENSE)（`SPDX-License-Identifier: LicenseRef-MITNC-1.1`）。它是 **source-available** 许可证，不是 OSI 开源许可证；**NC 指 No Capture，不是 NonCommercial**，普通个人和公司的商用、修改、再分发不受限制。

- 顾问功能与交互设计参考 [MiniMax Code](https://github.com/MiniMax-AI/minimax-code) 的 Advisor（MIT）；本项目是面向 DSH 的独立实现，未包含 MiniMax 源代码。
- `client.js` 的部分界面样式与结构改写了 DeepSeek Harness（DSH）的客户端原语（MIT）；这些第三方 MIT 部分仍按原 MIT 许可，不随本项目改为 MITNC-1.1。
- 第三方版权与许可证全文见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 本项目是社区插件，与 DeepSeek、MiniMax 没有隶属或官方背书关系。
