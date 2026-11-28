# 更新日志

本文件记录本插件的所有重要变更，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [1.4.0] - 2026-11-28

### 新增

- **模型设置支持逐模型勾选「支持识图」**：设置页「下拉中的模型 → 设置」面板新增「支持识图（图片输入）」勾选框，支持按模型覆盖识图能力并持久化保存，模型主行同步展示「识图」标识，点「恢复默认」可一并恢复窗口、最大输出与识图默认值。
- **默认开启已实测视觉模型**：真机实测确认 `deepseek-flash`、`kimi-k3`、`sensenova-6.8-flash`、`sensenova-6.8-flash-lite` 均支持图片输入，默认勾选识图并防止上游 `/v1/models` 漏报 `input_modalities` 时被覆盖为关闭。

### 修复

- **修复所有 DSH 版本下带图请求必失败**：向 `PiAiAdapter` 传入宿主 `resolveAttachments` 与 `resolveImageAccess`，不再在组装带图请求时抛出 `pi-ai image input requires the durable attachment service (UNSUPPORTED_CONTENT)`。
- **修复 DSH 0.2.3+ 带图请求报 `INVALID_ATTACHMENT_REF`**（[#7](https://github.com/Phoeky/dsh-sensenova-pool/issues/7)）：补全跨 `0.2.2` / `0.2.3+` 兼容的 `REQUEST_IMAGE_BUDGETS` 字段（`maxImageBytes`、`requestImageBudgetCount: 14`、`maxRequestImages`、`imageOffloadCountQuantum`），避免缺少除数产生 `NaN`。
- **加固目录模态解析**：上游 `/v1/models` 省略 `input_modalities` 或 `supported_features` 时回退到内置基线，不再误将视觉/推理模型重置为 `false`。

## [1.3.0] - 2026-11-27

### 新增

- **生图与 `/v1/*` 通用接口透传**：本地回环接口不再只处理 `/v1/chat/completions`，现已支持将 `sensenova-u1.5-lite` 等生图模型使用的 `/v1/images/generations`、`/v1/images/edits`、`/v1/images/variations` 及其他合法 `/v1/*` 端点透传至上游。
- **原样请求体与多格式兼容**：透传路径直接转发原始字节与 `Content-Type`，同时兼容商汤 JSON（`images/image_url`、`watermark`、`prompt_extend` 等）与 `multipart/form-data` 二进制表单上传，不经对话请求体清洗。
- **完整复用多 Key 轮换池**：透传请求同样自动替换真实上游 Key，遇 `429` / `5xx` 自动换 Key 重发，全池限流继续对外屏蔽为 `503 + Retry-After`。
- **生图独立超时保护**：`/v1/images/*` 默认单次上游请求超时至少为 180 秒（支持 `imageRequestTimeoutMs` 覆盖），避免高分辨率出图被对话默认 60 秒超时误杀。
- **路径安全边界校验**：严格校验拼接后的上游 URL 同源且不越出基准路径，拦截 `..`、`%2e%2e`、`//` 等路径遍历与非 `/v1/` 路由。

## [1.2.0] - 2026-11-20

### 修复

- **中国站 / 国际站双站隔离**：设置页 Tab 只切换管理视图，不再修改共享实例上游。两站同时工作，可同时进行对话和处理外部请求。
- 分别注册 `sensenova-pool`（商汤日日新 · 中国站）与 `sensenova-pool-intl`（商汤日日新 · 国际站），会话 provider 决定请求归属，不受当前 Tab 影响。
- 两站分别维护 Key 池、模型目录、隐藏模型、上下文窗口 / 最大输出覆盖、本地外部接口及其 API Key、冷却 / 失效 / RPM 状态；切换 Tab 不重置或串用另一站状态。
- 旧配置中的自定义 `baseUrl` 只作用于配置 `endpoint` 所属站，另一站仍使用自己的官方地址，避免向错误上游发送 Key。

### 迁移与兼容性

- 旧共享凭据仅迁移到旧记录 `endpoint` 所属站；旧记录缺少该字段时按旧配置 `endpoint` 判断，缺省中国站。旧 Key、隐藏模型、窗口设置和外部密钥不复制到另一站，另一站从空 Key 池和默认模型设置开始。
- 两站迁移后使用各自独立凭据记录；保留旧记录供回退，不删除或覆盖旧记录。
- **旧国际站会话必须重新选择国际站 provider**（`sensenova-pool-intl`）及对应模型：旧 `sensenova-pool` 现在固定属于中国站，切换设置 Tab 不会修改会话 provider。
- 修复 [#6](https://github.com/Phoeky/dsh-sensenova-pool/issues/6) 反馈的跨站模型选择混乱，感谢 @zuosus 提供反馈。

## [1.1.0] - 2026-11-19

### 新增

- **端点选择：中国站 / 国际站**。设置卡片顶部新增「上游端点」区，一键在
  `https://token.sensenova.cn/v1`（中国站，默认）与 `https://token.sensenova.ai/v1`（国际站）之间切换，
  无需重启 DSH。所选端点随 key 一起存进凭据库，重启后仍然记得（[#5](https://github.com/Phoeky/dsh-sensenova-pool/issues/5)）。
- **国际站模型目录**：国际站的内置基线覆盖上游 `/v1/models` 列出的全部 5 个模型，
  包括两个生图模型（`sensenova-u1-fast`、`sensenova-u1.5-lite`）。
- **按端点的限流额度**：本地 RPM 预限流按站分开计算（默认中国站 2、国际站 3），
  配置项 `rpmLimit` 新增 `-1` 表示「按端点取默认值」（即现在的默认行为）。
- 新增配置项 `endpoint`（`cn` / `intl`），只决定**默认**端点；卡片里的选择优先。
- 设置卡片显示当前实际上游地址，并提示 baseUrl 是否被配置文件固定。

### 变更

- 切换端点会连带重置模型目录、RPM 额度与 key 的冷却/失效标记。两个站的 key 互不通用，
  带着旧站的「已失效/冷却」标记切过去，会让刚切换的几分钟内一把 key 都用不了。
- **模型目录不再按输出模态过滤**：上游 `/v1/models` 列什么就收什么（此前会静默剔除生图模型）。
  不想要的模型可在设置页取消勾选，可见性会持久化。
- 单把 key 探活的默认模型改为取自当前端点的目录（此前写死 `deepseek-v4-flash`，
  在国际站上必然 404）。
- `baseUrl` 配置项默认值改为空（表示「用所选端点的官方地址」）；仍可显式填写以走自建网关，
  此时切端点只换目录与额度，不改请求地址。

### 修复

- 端点切换后模型选择器不再残留另一个站独有的模型（例如国际站上出现 `deepseek-v4-flash`）。

### 兼容性

- 未切换过端点的老用户**行为完全不变**：默认端点仍是中国站，地址与限流额度不变。
- 凭据记录只新增了一个可选字段 `endpoint`，旧记录照常读取。

## [1.0.0]

商汤日日新多 Key 轮换池的稳定版：遇 429 自动切换 key、本地 RPM 预限流、
OpenAI 兼容本地接口、模型可见性与窗口自定义。

## [0.2.2]

- 思考档位改为**按模型维护实测词表**（[#3](https://github.com/Phoeky/dsh-sensenova-pool/issues/3)）：
  `glm-5.3` 只认 `low / high / max`，单一映射表无论怎么调都会踩到某一头。
  模型选择器里只显示该模型真实支持的档位。

## [0.2.1]

- 请求体清洗层：把「Agent 合法、商汤网关不认」的写法语义等价地规范化
  （`developer`→`system`、`content: null`→`""`、`arguments` 对象→JSON 字符串、
  `off`→`none`、摘掉 `logprobs` / `metadata` 等），修复 [issue #2](https://github.com/Phoeky/dsh-sensenova-pool/issues/2) 的 400。
- 新增 `debugRequestOn400`，400 时把实际发出的请求体写进日志。

## [0.2.0]

- 支持逐模型自定义上下文窗口与最大输出（[#4](https://github.com/Phoeky/dsh-sensenova-pool/issues/4)）。
- 用实测值覆盖上游把 `sensenova-6.8-flash` 报小 4 倍的 `context_length`。

## [0.1.3]

- 修复**启动期凭据竞态**：改为等凭据服务真正就绪后再装载，不再出现
  「重启电脑后 Key 池为空」（[#1](https://github.com/Phoeky/dsh-sensenova-pool/issues/1)）。

## [0.1.1]

- 修复凭据记录写成 `api-key` + `payload` 导致整机 DSH 无法启动的问题（必须用 `grant`）。

## [0.1.0]

首个可用版本：多 Key 轮换池、429 自动切换、设置页管理 key。
