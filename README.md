# 影实（《想要成为影之实力者》）主题插件

**版本:** [0.0.2](VERSION) · [更新日志](CHANGELOG.md)

<p align="center">
  <img src="icon.svg" alt="影实月签" width="64">
</p>

DeepSeek Harness（DSH）插件。打开界面后，右侧会出现月签「影实」。当前可以按北京时间查看七影此刻在做什么、翻生日表，并和 17 位内置角色或自建角色进行全年龄单人对话。之后可能增加皮肤，以及影实主题的界面视觉元素。

非官方粉丝插件，与原作官方无关。含剧透。轻小说口径以文库版为准。

资料站：[影实资料](https://minger-hsxz.github.io/shadow-garden-pages/) · [shadow-garden-pages](https://github.com/minger-hsxz/shadow-garden-pages)

## 安装

需要 DSH `0.3.0` 系列。本仓库在桌面版 `0.3.0-rc.4` 上用过。网页端或桌面端都可以，只要能打开带界面的 profile。

桌面版 profile 一般是 `desktop`，命令行网页版一般是 `web`。装到哪个界面，就写哪个 profile。

从 GitHub 安装：

```text
dsh plugin --profile desktop add github:minger-hsxz/dsh-eminence
```

仓库根目录已经带有构建好的 `client.js`，安装时不用再跑构建。

从本地目录安装：

```text
dsh plugin --profile desktop add /path/to/dsh-eminence
```

Windows 路径含空格或中文时加上引号，例如：

```text
dsh plugin --profile desktop add "D:\path\to\dsh-eminence"
```

装好后重启 DSH。页面右侧应出现「影实」月签。

卸载：

```text
dsh plugin --profile desktop remove dsh-eminence
```

## 能做什么

- **个人房间**：暗影和七影的 24 小时作息。伽马、伊普西龙原表没有日程，这一栏会空着。
- **生日表**：内置 39 条影实生日；可在当前浏览器里另加角色，数据只存在本机。页面内按北京时间提醒，可提前一天。
- **找人聊天**：希德、七影，以及克莱尔、阿蕾克西娅、爱丽丝、萝兹、雪莉、奥罗拉、雪姬、贝阿特丽克斯、纽。角色睡着时会先问要不要叫醒。
- **转到 DSH 会话**：把当前角色和对话历史导入一个新的 DSH 会话，方便接着聊。

对话使用你在 DSH 里已经配置好的模型。插件自己不提供模型账号。默认按全年龄规则扮演，角色卡在 `cards/`。

DSH 会话里也可以用工具 `shadow_room` 查询此刻作息或内置生日表。这个查询不包含你在浏览器里另加的角色。

## 自定义角色和生日反应

在「找人聊天」顶部点「＋ 新增角色」，填写名字和角色 Prompt。生日可以留空，也可以填 MM-DD，保存后会加入生日表。已有同名生日记录会自动生效。修改自填日期请到「生日表」。同名的多个日期都会触发生日状态。

进入聊天点「角色设置」可以修改 Prompt。内置角色会保留原卡，清空追加内容即可恢复。自建角色使用你写的角色设定。移除自建角色会保留生日和聊天记录，以后用同名重建可继续聊天。

想提前庆生时，在「修改活动」旁点「🎂 开启生日对话」，下一条消息就会使用该角色的生日设定。没有登记生日的角色也能开启。点「恢复按日期判断」、切换对话或刷新主页面即可恢复自动判断。此开关只影响当前角色的这段对话，不改生日表和提醒。

生日当天名单显示 🎂。即使没有填写生日 Prompt，角色也知道今天是自己的生日。可以写一句「收到祝福时先小声道谢，再邀请对方分蛋糕」。插件按北京时间逐条消息判断，生日不会打断睡眠或覆盖临时活动。转到 DSH 后保留导入时的场景，后续日期不会自动更新。

## 数据放在哪

- 自建角色、Prompt、自定义生日、聊天记录保存在当前浏览器的本地存储里。清除站点数据后会消失。
- 发给模型的内容包括：通用规则、该角色卡和自定义设定、当天适用的生日提示、当前作息，以及该角色最近 12 轮对话。
- 「在 DSH 中打开」会把角色设定和完整对话写入新的 DSH 会话。之后在 DSH 里继续说的话，不会自动写回插件窗口。

## 目录

| 路径 | 内容 |
|------|------|
| `index.js` | 宿主侧：工具、命令、角色回复 |
| `client.js` | 浏览器侧界面，由 `build.js` 生成 |
| `core.js` / `panel.js` / `chat.js` | 作息、面板与对话界面源码 |
| `data.json` | 生日与个人房间作息 |
| `cards/` / `cards.json` | 通用规则和 17 张角色卡 |
| `locale/` | 界面文案 |
| `cordis.patch.yml` | DSH 插件入口 |
| [VERSION](VERSION) / [CHANGELOG.md](CHANGELOG.md) | 当前版本号与更新日志 |

## 从源码检查

```text
node import-cards.js
node build.js
node test.js
```

改完 `cards/` 里的提示词后，先跑 `import-cards.js`，再跑 `build.js`。只安装使用的话，不必执行这些命令。

## 许可

插件代码、自写提示词和结构化数据使用 [MIT](LICENSE)。角色、设定与商标归原权利方，见 [NOTICE.md](NOTICE.md)。
