# Glint 官方插件库

本仓库发布 Glint 插件，同时提供第三方插件仓库的格式与创建指南。Glint 默认绑定本仓库，打开插件商城时读取根目录 `registry.json`，展示可安装版本。用户点击安装或更新后，客户端下载对应清单，校验 SHA-256、清单字段和版本，确认安装后保存到本机。

视频解析与下载使用 Glint 宿主提供的功能，安装时会检查并准备 yt-dlp 和 FFmpeg。该插件需要支持视频插件的 Glint 版本。

插件目录可以放置 `icon.svg`、`icon.png`、`icon.jpg`、`icon.webp` 或 `icon.gif`，生成索引时会自动登记图标路径。商城展示仓库中的图标。

在线目录使用 HTTPS 直达链接，插件清单保持现有 JSON 格式。客户端扩展版本中的仓库功能随 Glint 发布后可用。

官方源地址为 `https://raw.githubusercontent.com/rispika/glint-plugins/main/registry.json`。

## 使用插件

1. 在 Glint 中打开工具中心，进入插件商城。
2. 等待目录刷新，点击插件的“安装”，在确认框中核对来源、版本和权限。
3. 点击“打开”，输入文本并运行，可复制输出结果。
4. 再次进入商城或点击“刷新插件”检查新版本，点击“更新至”完成更新。

每次更新均需用户确认。停用状态在更新后保留。仓库刷新失败时沿用本机缓存，已安装插件可离线运行。移除第三方仓库后，已安装插件继续保留，重新添加相同地址即可恢复更新检查。

## 创建第三方仓库

1. 在 GitHub 创建一个公开仓库，例如 `your-name/glint-plugins`，也可以 Fork 本仓库。
2. 复制 `scripts/build-registry.mjs`、`repository.json`、`examples/manifest.json` 和可选的 `.github/workflows/validate.yml`。Fork 后将 `plugins/` 中的示例替换为自己的插件。
3. 修改 `repository.json` 中的 `name`，作为商城展示的仓库名称，将 `official` 设置为 `false`，并为插件 ID 使用自己的前缀。该字段供生成脚本检查命名空间，客户端按预设的官方来源地址识别官方仓库。
4. 每个插件单独建立一个目录，保存为 `plugins/插件目录/manifest.json`。目录名使用英文字母、数字、下划线或短横线。
5. 使用 Node.js 22 或更高版本执行生成与校验命令，然后提交生成的 `registry.json` 及插件文件。

```bash
node scripts/build-registry.mjs
node scripts/build-registry.mjs --check
```

仓库通过 `.gitattributes` 将文本换行统一为 LF，Windows 和其他平台检出后均按相同字节计算哈希。创建第三方仓库时一并复制此文件。

目录结构如下。

```text
repository.json
registry.json
plugins/
  uppercase/
    manifest.json
scripts/
  build-registry.mjs
.github/
  workflows/
    validate.yml
```

在 Glint 插件商城点击“管理仓库”，添加 `https://github.com/your-name/glint-plugins` 即可。GitHub 首页地址默认使用仓库默认分支，也可以填写特定分支的文件地址，例如 `https://github.com/your-name/glint-plugins/blob/main/registry.json`。其他 Git 托管服务和静态站点可提供可直接访问的 HTTPS `registry.json` 地址。

地址须可公开读取，索引和插件下载地址直接返回 JSON，使用 HTTPS 直达链接。插件路径相对于索引文件所在目录解析。

## 编写插件

从 `examples/manifest.json` 开始修改。

```json
{
  "schemaVersion": 1,
  "id": "example.uppercase",
  "name": "大写文本",
  "description": "去除首尾空白并转为大写。",
  "version": "1.0.0",
  "permissions": ["text.input"],
  "steps": ["trim", "uppercase"]
}
```

| 字段 | 规则 |
| --- | --- |
| `schemaVersion` | 当前固定为整数 `1` |
| `id` | 2～4 段点分名称，每段以小写字母开头，可包含小写字母、数字和短横线，每段最多 30 字符 |
| `name` | 非空名称，最多 60 字符 |
| `description` | 非空说明，最多 240 字符 |
| `version` | 三段数字版本，例如 `1.0.0`，每段最多 6 位，只有数字 `0` 可以以零开头 |
| `permissions` | 当前固定为 `["text.input"]` |
| `steps` | 按顺序执行的操作列表，1～8 步 |

以上是当前完整清单字段。名称和说明须避免控制字符及双向文本控制字符。建议插件 ID 使用作者或组织前缀，例如 `alice.uppercase`，后续版本保持 ID 稳定。`glint.*` 由默认官方仓库使用，第三方使用自己的前缀。

### 文本步骤

| 步骤 | 处理行为 |
| --- | --- |
| `trim` | 去除文本首尾空白 |
| `uppercase` | 转大写 |
| `lowercase` | 转小写 |
| `remove-empty-lines` | 移除空白行，以换行符连接剩余行 |
| `unique-lines` | 去除完全相同的重复行，保留首次出现顺序 |

插件按 `steps` 顺序处理输入。例如 `["remove-empty-lines", "unique-lines"]` 会先移除空白行，再去重。输入上限为 10 万个 JavaScript 字符单元，输出上限为 30 万个字符单元。单个清单下载大小上限为 16 KiB。

当前插件能力由这些宿主文本操作组成。自定义页面、JavaScript、文件、网络和命令执行能力需要后续协议版本支持。

## 仓库索引协议

官方库和第三方库共用 `schemaVersion: 1` 索引。

```json
{
  "schemaVersion": 1,
  "name": "我的 Glint 插件库",
  "plugins": [
    {
      "id": "example.uppercase",
      "name": "大写文本",
      "description": "去除首尾空白并转为大写。",
      "version": "1.0.0",
      "manifest": "plugins/uppercase/manifest.json",
      "sha256": "替换为清单原始文件字节的64位小写SHA-256"
    }
  ]
}
```

`sha256` 使用完整清单文件原始字节计算，包括换行和空格。生成脚本会填入真实校验值。索引中的插件 ID、名称、说明和版本须与下载清单一致，名称及说明按去除首尾空白后的值比较。`manifest` 使用仓库内相对路径，仅包含字母、数字、下划线、短横线、斜线和点，以 `.json` 结尾，各路径段须有效。

单个索引最多 128 个插件，大小上限为 512 KiB，插件 ID 在同一仓库中唯一。客户端最多配置 20 个仓库，最多安装 64 个插件。多个仓库可以列出同名 ID，商城展示各自来源。已经安装的 ID 会绑定来源，切换来源可先卸载，再从目标仓库安装。

## 发布更新

1. 修改插件内容，同时增加 `version`，例如 `1.0.0` 升为 `1.1.0`。
2. 运行 `node scripts/build-registry.mjs`，更新目录和哈希。
3. 运行 `node scripts/build-registry.mjs --check`。
4. 一次提交上传插件文件和 `registry.json`。
5. 在 Glint 刷新目录，确认出现新版本并完成安装验证。

版本按主版本、次版本、修订版本的数字大小比较。相同版本或更低版本会被拒绝。为减少发布期间的缓存差异，可以为各版本保留独立清单路径，再更新索引指向新路径。客户端会在哈希或元数据不一致时提示重新刷新。

## 向官方库贡献

在本仓库创建 Pull Request，新增或更新 `plugins/` 下的清单，并提交重新生成的索引。说明插件用途和输入输出示例。官方维护者审核 ID、文案、处理步骤和版本后合并。仓库 CI 会检查清单与索引的一致性。第三方库维护者可沿用相同生成脚本与 CI。
