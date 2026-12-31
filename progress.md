# 项目目标

- 主工作区：`D:\github\qq-farm-2.3.x-rebuild`。
- 旧版参考项目：`D:\github\qq-farm-2.3.1`。查旧功能、接口行为、文案和流程时先对照它，但不要机械复刻旧 UI。
- 目标是把 QQ 农场自动化工具整理成前后端更易维护、容易排查、方便扩展的结构。
- 重构方向：统一目录和模块边界，减少冗余和历史代码味道，降低阅读/修改成本，逐步解耦架构与依赖。
- 非目标：不做无关大改，不一次性全站格式化，不把“复刻 2.3.1 UI”当成目标。

# 当前状态

- TSDK/ACE 安全链路已升级到 2026-09-24 本机官方展开包中的
  `v3.9.0.1790160550` WASM（161081 字节，SHA-256
  `2c9e377ecc9a4fd9019f12191b589d543a60d6654580eb3e237b35f1fa5b1cb7`）。
  静态检查确认 22 个 imports、61 个 exports、17 个 mergewasm 数据段及解密密钥
  均与现有 Node 宿主兼容；默认运行文件已切换为
  `tsdk-v3.9.0.1790160550.wasm`，保留旧版本化 WASM 用于回退。
  登录与心跳请求已按 `1.14.0.4_20260911` 官方抓包逐字节锁定；自定义设备
  协议仍保留扩展设备字段，受控在线验收待完成。
  语法检查、定向 ESLint 和 TSDK/网关协议测试通过；完整后端测试 360/360 通过。
  调用映射和内存所有权见 `core/docs/tsdk-ace-runtime.md`；受控在线 5/30 分钟好友
  操作仍需测试账号实测。
- WASM 后续更新已标准化：新增 `core/scripts/inspect-tsdk-update.js` 和
  `npm run inspect:tsdk`，可静态输出 SHA-256、imports、exports、active data
  segments、解密高频常量、`game.js` 版本/关键标记及基线兼容性；完整发现、快照、
  差异分级、更新、离线/在线验收和回退流程见
  `core/docs/tsdk-update-runbook.md`。
- 宠物页已支持通用手工激活：后端复用 `DogService.ActivateDog` 及同一串行化校验，
  以服务端 `field_6` 或背包中未锁定的同 ID 宠物卡判断可激活；worker/provider/API/
  Pinia/页面入口已贯通，激活后会刷新宠物快照。
- 技术栈：后端 `core` 是 Node.js/CommonJS + Express + Socket.IO；前端 `web` 是 Vue 3 + Vite + TypeScript + Pinia + UnoCSS。
- 最新快速体检结果：`web/src` 全量 ESLint 通过，`web` 生产构建通过；`core/src/**/*.js` 全量 `node --check` 通过。源码扫描未发现真实替换字符类乱码、孤立 `undefined` 行或 `_v###` 反编译变量残留；`core` ESLint 因本地 `core/node_modules` 缺少 `@antfu/eslint-config` 未作为源码失败处理。
- UTF-8 源码扫描未发现 `core/src`、`web/src` 存在真实替换字符类乱码；PowerShell 仍可能把中文显示成乱码，不能据此改源码。
- 已完成第一批低风险前端规范清理：背包空态分支、主题读取空块、确认框无意义绑定、微信扫码调试输出、静态正则、`Friends.vue` 定义顺序、`Login.vue` 换行格式。
- 已完成前端全站 ESLint 清理：对 `web/src` 全量 `eslint --fix` 收敛缩进/换行/CSS 与 UnoCSS class 排序/import 顺序等自动可修项，并手工修复 4 处无法自动修复的问题（`AccountModal.vue` 的 `stopWxCheck` 定义顺序、`CharityFlowerActivityPanel.vue` 单行双语句、`StrategyTimingPanel.vue` 未使用的 `props`）；`web/src` 全量 ESLint 现为 0 error 0 warning，`web` 生产构建通过。
- `Renewal.vue` 已修复登录态入口与续费分支：`/renewal` 不再因有效 token 被路由守卫强制跳回 dashboard；已登录用户进入续费页会预填并锁定当前用户名，提交走 `/api/user/renew` 并同步本地用户信息；未登录用户仍走 `/api/public/renew`。旧版 `D:\github\qq-farm-2.3.1` 仅作为接口行为参考，未照搬产物。
- 登录页“账号续费”闭环已补齐：`Login.vue` 会把当前输入用户名带到 `/renewal`，`Renewal.vue` 公共续费成功后带用户名回 `/login`，登录页会在输入框为空时从 query 回填用户名；已登录用户续费仍走当前账号锁定流程。
- `Login.vue` 已开始结构瘦身：卡密领取结果弹窗、找回密码验证弹窗和设置新密码弹窗已抽到 `web/src/components/login/LoginModals.vue`，父页面保留登录/注册/找回密码请求与状态 wiring，行为不变。
- 登录密码强度逻辑已抽离：评分规则在 `web/src/composables/usePasswordStrength.ts`，展示条在 `web/src/components/login/PasswordStrengthMeter.vue`，登录注册表单和重置密码弹窗复用同一套规则与 UI。
- `Friends.vue` 的 QQ 好友自动同步设置块已抽到 `web/src/components/friends/FriendsSyncSettings.vue`；父页面保留设置保存/刷新/GID 弹窗状态，组件负责展示设置项、统计提示和入口按钮。
- `Friends.vue` 的好友列表卡片与分页已抽到 `web/src/components/friends/FriendsFriendList.vue`；父页面继续持有好友筛选、展开状态、操作确认、黑名单和头像错误状态。
- 后台连接堆积导致网站打不开的问题已做防护：`core/src/controllers/admin.js` 增加 HTTP request/header/keep-alive/idle socket 超时、连接 close 清理、JSON 请求体大小限制和 `/api/health`；`core/src/models/user-store.js` 将 IP 登录失败限制加硬为 1 分钟 6 次后锁 10 分钟，并在登录成功后清理当前 IP 失败计数。
- 页面切换短暂显示“未登录/账号未登录”的问题已修复：`status` store 新增当前账号状态就绪标记，`Dashboard.vue`、`Friends.vue`、`FarmPanel.vue`、`BagPanel.vue`、`TaskPanel.vue` 只在确认当前账号离线后显示离线空态，并避免组件首次挂载时清空已有账号状态。
- `Dashboard.vue` 已去掉顶部重复状态卡、日志说明条、动作说明条和中间重复摘要卡；保留账号资源卡、运行日志、筛选、倒计时和今日统计，仪表盘信息密度更低、干扰更少。
- `Shop.vue` 已把商城标题、账号资源、分区切换、排序和刷新收敛到一条稳定横栏；删除无引用的 `ShopOverviewPanel.vue`、`ShopInfoCard.vue`，去掉分区概览统计卡和各分区商品列表前的说明条，购买流程保持不变。
- `Illustrated.vue` 已把图鉴标题、解锁/未解锁/可购买/Lv 状态、图鉴类型切换、筛选、一键购买和刷新收敛到一条稳定横栏；去掉“当前查看建议、当前阻塞汇总、当前筛选下”等解释型摘要和重复统计卡，图鉴卡片和购买流程保持不变。
- 图鉴卡片已抽到 `web/src/components/illustrated/IllustratedItemCard.vue`，卡片密度、圆角、网格列数、图片区域、状态胶囊和底部按钮区已对齐商城商品卡；图鉴图片增加加载失败兜底。
- `Activity.vue` 已按商城/图鉴同款结构收紧：活动中心标题、荷露余额、今日剩余、奖池、兑换数量、当前账号、抽奖/兑换切换和刷新统一到顶部横栏；删除无引用的 `ActivityNavigation.vue`、`ActivityOverview.vue` 和旧活动卡类型，荷露抽奖/兑换流程保持不变；活动奖励图片增加加载失败兜底，避免显示破损图片。
- 活动中心已接入本期 4 个子活动入口：奇遇礼莲、荷露商店、荷风游记、节令小札；后端 `normalizeHeluGroup` 会从活动树中标准化子活动节点参数（id/title/status/time/payload），前端只展示这 4 个入口，不恢复已过期的粽香大比拼。奇遇礼莲/荷露商店继续绑定已验证抽奖/兑换操作，荷风游记/节令小札先展示活动节点参数，等确认协议操作字段后再补交互。
- `Friends.vue` 已去掉好友页顶部说明、好友总数/黑名单/最近访客/已知 GID 统计卡，以及“当前分区说明/当前局部结论”摘要组件；删除无引用的 `FriendsStatsGrid.vue`、`FriendsSummaryCards.vue`，保留搜索、tab、QQ 同步设置、好友列表、黑名单和访客功能。
- `Friends.vue` 已修复好友管理页后台刷新后自动回到顶部的问题：整页加载态只在首次无数据时显示，已有数据刷新不再卸载主体内容；账号 watcher 也收窄到账号 id/运行状态变化，避免普通账号对象更新触发列表重载。
- 布局账号入口已调整：新增 `TopAccountMenu.vue`，将账号切换、添加账号、管理账号和备注编辑入口从左侧栏搬到顶部栏右侧；`Sidebar.vue` 删除原账号选择块，左侧更专注于用户信息、导航和底部状态。
- 左侧导航菜单已简化为短标签：概览、个人、好友、活动、商城、图鉴、分析、设置、后台；后台仍保留管理员可见限制。
- 活动页荷露抽奖点完后疑似掉线的问题已做保守防护：`core/src/services/activity.js` 对活动 Operate 增加连接状态检查，免费多抽改为串行节流请求并延迟刷新活动状态；`web/src/views/Activity.vue` 防止抽奖请求重复提交。服务已重启，`/api/health` 返回 200。
- “雨落成诗”已接入活动页与后端接口：支持天气状态、天气采集瓶购买、好友雷雨采集、雷雨召唤瓶使用、气象研究解锁、气象任务展示和闪电变异类型 12 识别；活动有效期为 2026-08-26 10:00:00 至 2026-09-08 23:59:59（Asia/Shanghai）。已补齐 4002/4003 闪电感应、2159 雨落成诗头像框等活动物品名称/图标映射，避免气象研究后段奖励显示“未知物品”。账号设置 → 日常与活动已新增雨落成诗二级卡片，可配置自动买瓶、自动采集、自动召唤和自动研究；活动过期后后端会压关，前端二级卡片和活动入口会随时间窗隐藏。活动页雨落成诗面板已改为只读展示，手动操作入口不再显示。
- 萌宠日记（S3 比熊萌宠主题赛季，`2026090100`）已接入为只读活动状态展示：`activitypb.proto` 为 `ActivityNode` 字段 115 新增 `ActivityBodyPetDiary` 及比熊成长/寻宝/照片墙/锦囊子消息；`services/activity.js` 新增只读归一化与 `getPetDiaryActivity`，worker RPC/`data-provider`/`/api/activity/pet-diary` 路由与活动卡背景均已接通；前端 `Activity.vue` 接入 `PetDiaryActivityPanel.vue` 只读面板（比熊之家、爪印手记、拾物小铺、比熊赠礼），不提供投喂/寻宝/兑换/领取操作入口。协议字段来自 2026-09-10 官方 List/Operate 明文响应，子字段语义为推断（置信度见文档），证据与待确认项见 `core/docs/pet-diary-protocol-recovery.md`；`core/test/pet-diary-activity.test.js` 4/4 通过，后端 `node --check`/`require` 与前端构建通过。
- 蹲守与飞升/秒偷功能已完全去除：前端设置 tab、独立蹲守页、相关组件、setting store 字段、后端 `/api/instant-steal`/`/api/stakeout` 路由、worker RPC/自动启动、runtime provider/config snapshot、store 配置模型和对应 service 文件均已删除；源码残留扫描无匹配。
- `core/src/controllers/admin-bag-routes.js` 已从 `_v###`/逗号表达式风格清理为命名 helper + 清晰路由处理；接口路径、主要返回结构和旧版缺账号行为保持对齐。
- `core/src/controllers/admin-farm-resource-routes.js` 已清理为命名 helper + 清晰路由处理；`/api/status` 缺账号 200 返回、其它资源接口缺账号 400 的旧行为保持对齐。
- `core/src/controllers/admin-public-info-routes.js` 已清理为命名 helper + 清晰路由处理；公共信息、更新日志、鉴权校验和 scheduler fallback 的返回结构保持对齐。
- `core/src/controllers/admin.js` 已完成入口可读性清理：CORS、静态资源、鉴权门、SPA fallback、Socket.IO 订阅逻辑均已命名化；`core/src/controllers/admin*.js` 当前无 `_v###` 残留。
- 已完成的关键结构成果：`Activity.vue`、`Settings.vue`、`Shop.vue` 已拆成页面协调器 + 组件/composables；`Friends.vue` 已开始拆页面壳，标题/搜索、统计卡、摘要提示和 tab 条已抽到 `web/src/components/friends/`；后端 `admin.js` 已拆出大量领域路由，入口主要负责启动、注册、静态资源、鉴权和 Socket.IO。
- `AdminPanel.vue` 已继续结构拆分：登录日志面板已抽到 `web/src/components/admin/AdminLoginLogPanel.vue`，登录日志状态/格式化/清空逻辑已抽到 `web/src/composables/useAdminLoginLogs.ts`，清空确认弹窗已抽到 `web/src/components/admin/AdminLoginLogConfirmModal.vue`；卡密面板已抽到 `web/src/components/admin/AdminCardPanel.vue`，卡密状态、筛选、复制、创建、删除和领取开关逻辑已抽到 `web/src/composables/useAdminCards.ts`，卡密确认弹窗已抽到 `web/src/components/admin/AdminCardConfirmModals.vue`；用户面板已抽到 `web/src/components/admin/AdminUserPanel.vue`，用户状态、统计、续费、封禁、删除、清理到期和编辑逻辑已抽到 `web/src/composables/useAdminUsers.ts`，用户确认弹窗已抽到 `web/src/components/admin/AdminUserConfirmModals.vue`；系统配置面板已抽到 `web/src/components/admin/AdminSystemPanel.vue`，系统/微信配置状态、加载、保存、重置和确认框开关已抽到 `web/src/composables/useAdminSystemConfig.ts`，对应确认弹窗已抽到 `web/src/components/admin/AdminSystemConfigConfirmModals.vue`；后台通用提示弹窗已抽到 `web/src/components/admin/AdminAlertModal.vue`；顶部汇总和 tab 外壳已抽到 `web/src/components/admin/AdminPanelHeader.vue`、`web/src/components/admin/AdminPanelTabs.vue`，页面目前主要负责模块 wiring。
- 活动能力状态：Helu 活动可见；南瓜活动后端保留但前端隐藏，属于 dormant/hidden 能力。
- 当前只保留 `progress.md` 作为接力摘要；`maintenance.md` 已删除，后续维护信息写回本文件但保持短而有用。

# 当前优先级

1. 继续拆高风险大页面，优先 `Friends.vue` 或 `AdminPanel.vue`，其次 `Login.vue`、`Sidebar.vue`、`Dashboard.vue`、`Analytics.vue`。
2. 继续拆 `AdminPanel.vue`，优先按卡密、用户、系统配置拆成 focused components/composables。
3. 对照旧版 `D:\github\qq-farm-2.3.1` 补齐/核对功能时，只迁移必要行为，按当前项目结构重落地。
4. 目录结构统一要随着模块拆分逐步做，不要先做大规模移动造成引用噪音。

# 关键决策

- 大页面只做协调器；业务规则、状态组合、重复 UI 拆到 composables、stores 或 focused components。
- 后端入口只做 wiring；具体接口按领域放到 `admin-*-routes.js` 和领域 helper/service 中。
- 后端 admin 控制器目录的 `_v###` 债务已清空；后续不要重新引入逗号表达式/反编译式临时变量风格。
- 隐藏或内部能力必须在接力记录中说明；尤其南瓜活动不要重新暴露到导航或活动页，除非用户明确要求。
- 中文乱码判断以 UTF-8 真实内容为准；终端乱码先用 Node 读取文件确认。
- 前端全量 ESLint 当前可通过；继续优先对触碰文件跑 targeted lint，阶段性再跑全量 lint 和构建。
- `git status`/`git diff` 在当前 worktree 曾不可用或不可靠；继续工作以实际文件内容和命令检查为准，不依赖 git 状态判断。

# 未完成待办

- 前端结构治理：
  - `Friends.vue`：页面仍大；标题/搜索、统计卡、摘要提示和 tab 条已抽到 `web/src/components/friends/`。下一步适合继续拆 QQ 好友自动同步设置块、好友列表项/分页、访客列表或 GID 弹窗。
  - `AdminPanel.vue`：主要面板 UI、卡密/用户/日志/系统配置逻辑、全部后台弹窗模板、顶部汇总和 tab 外壳均已抽离；页面目前主要保留各模块 wiring，后续优先转向 `Friends.vue`、`Login.vue`、`Sidebar.vue` 等仍偏大的页面。
  - 快速排查显示剩余主要债务不是语法错误，而是大文件和类型边界：`Friends.vue`、`Login.vue`、`Sidebar.vue`、`Dashboard.vue`、`Analytics.vue`、`models/store.js`、`core/worker.js`、`models/user-store.js`、`services/activity.js` 等仍适合分批拆分；前端大量 `any` 应优先从 store/API 边界和高频页面逐步收窄。
  - 逐步减少 `any`，优先在 store/API 边界和高频页面中补类型，不做一次性全项目类型重写。
- 后端结构治理：
  - 已清理 `admin.js`、`admin-bag-routes.js`、`admin-farm-resource-routes.js`、`admin-public-info-routes.js`，这些文件应保持 0 个 `_v###`。
  - 大型服务/模型仍需逐步拆分：`models/store.js`、`core/worker.js`、`models/user-store.js`、`services/activity.js`、好友/农场/仓库相关服务。
- 功能面核对：
  - 新增或恢复功能时，确认它是可见、隐藏、内部还是休眠。
  - 检查是否还有后端存在但前端无入口、且未记录状态的能力。

# 接力约定

- 新对话先读本文件，再读相关源码；不要凭记忆改。
- 每次只选一个明确模块推进：先读当前实现，必要时对照 `D:\github\qq-farm-2.3.1`，再小步修改和验证。
- 手工编辑使用 `apply_patch`；不要回滚用户或其他过程留下的无关改动。
- 后端改动后至少跑 `node --check` 对触碰文件；拆/改路由时再跑 `node -e "require('./core/src/controllers/admin'); console.log('backend require ok')"`。
- 前端改动后至少跑 targeted `npx eslint ...`；影响页面/组件结构时跑 `cd web && npm run build`。
- `@vueuse/core` Rollup pure-comment warning 是已知非阻塞警告；UnoCSS 拉取 Google web fonts 超时也可能在网络不稳时出现。构建退出码为 0 即可记录为通过。
- 遇到中文显示异常，先用 `node -e "const fs=require('fs'); console.log(fs.readFileSync('path','utf8'))"` 确认真实内容。
- 不把全站 lint、全站格式化、全站类型改造作为默认目标；只有用户明确要求或分阶段收敛到位后再做。
- 要记得及时更新本文件

## 2026-07-06 TSDK / ACE 修复

- 已对官方 `game.js` 完成关键静态去混淆：官方调用为
  `SdkInitEx(3167, 0)`；`AnoUserLogin(0, openId)` 仅维护账号身份。
- 官方网关 Token 来自 `AceManager.randomStr()`，格式为 64～127 个字母数字字符
  加 `=`，不是 `_generate_token` 返回的 24 字符 hash；登录后还会优先消费一次
  `_get_encrypted_init_info`，对应抓包里首条 `AllLands` 的特殊长 Token。
- ACE 生命周期已按官方封装拆分：5 秒处理接收队列和轮询上报、25 秒 TSDK
  heartbeat、30 秒速度检测、150 秒状态上报、180 秒函数检查。
- 官方 20260706 抓包确认：登录和好友操作 Token 均符合随机格式；4 分钟后仍能
  Enter、PutWeeds、PutInsects、Farming，说明持续有效依赖 ACE 状态而非固定 Token。
- `core` 定向 ESLint 通过，6 个离线测试通过；仍需使用测试账号完成至少 5 分钟
  在线好友操作验证后才能确认服务端链路完全恢复。
- 活动中心已替换为“心许千灯星垂野”：接入主活动 `2026072700`、观星礼录
  `2026072701/cmd 21`、星砂商店打开 `2026072702/cmd 7`、兑换
  `2026072702/cmd 1`、千星游记和节令小札；可展示并领取二十八星宿奖励，星砂商店
  展示 18 项商品、协议映射名和星砂余额，并支持装扮及化肥兑换。
- 已将本轮活动更新沉淀为
  `core/docs/activity-update-runbook.md`，并新增
  `npm run inspect:activity-har -- <HAR>` 脱敏检查命令，后续活动按“完整抓包、协议表、
  官方资源、种子/植物/果实映射、分层接入、离线与在线验收”流程更新。

## 2026-12-19 应用宝回调诊断改进（已构建，待下次重启生效）

- 结论：应用宝回调成功依赖「真实设备身份（用户从官方客户端抓包导入的 guid/qimei/yybClient-id）+ 扫码前 `guidRegistrar.current(guid)` 向 subscribe 网关注册」。12/18 18:59 与 12/19 10:26 日志均出现 `pcyyb_oauth` 302 / ok，`wx-credentials.json` 已保存 `provider: appstore` 凭据并自动连回。
- 重新合入诊断改进（当前部署 commit `71eed665…` 未包含）：
  - `callback-probe.ts` 把失败回调的 `bizCode` 带回 `ProbeOutcome`；`appstore.ts` / `gameassist.ts` 抛 `ChannelExchangeError` 时透传 `outcome.bizCode`，界面不再只显示笼统的 HTTP 403。
  - `device-identity.ts` 增加 `source: 'generated' | 'imported'`、`hasImportedDeviceIdentity()` 与按文件 mtime 失效缓存；`tools/wx-import-identity.cjs` 导入后写 `source: 'imported'`；`service.ts` 的 `-107` 提示区分未导入 / 随机占位 / 导入后仍被拒。
  - 应用宝 subscribe 改为 PONG 后保持连接（握手带设备 Cookie / UA / Origin），`OAuthSpec.cleanup` + `WxLoginSession.cleanup` 在 confirm 成功、任务销毁或建码失败时关闭；`createQrSession` 把渠道激活错误转成中文提示。
- 验证：`tsc`（core + client）通过；wx-login 相关测试 28/28 通过。为不打断在线账号，本次只改源码并构建 `core/dist`，未重启 3008 服务；下次重启/部署后生效。
- 部署提醒：必须保留 `appstore.ts` 的 `await guidRegistrar.current(guid, …)` 和 `core/data/wx-device-identity.json`（真实身份，不入库）。

## 2026-12-20 更新到 464ef0f（修复网关发送节流导致的超时）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `2c103685` 更新到 `464ef0f30a1b0ffbfedd1e2d51f97fa87a41e768`（12/20 16:53 本地时间）。
- 关键修复：`cc1b42b` 移除 `core/src/utils/gateway-pacing.ts`（`GatewayPacer`）及 `network.ts` 中的发送节流等待；这正是 12/20 15:26–15:28 出现 AntiData/Bag/Heartbeat 连续超时、账号 `heartbeat_timeout` 停止的原因。更新版还包含 `8016f9b` 面板超时、`3ff58ad` 牧场概览缓存、`49f7c8c` 牧场场景恢复不强制断线、`automation-lock` 任务间隔等修复。
- 更新方式：按 compare 的 71 个变更文件从 jsDelivr/GitHub API 拉取并逐一校验 Git blob SHA（71/71 一致）；被修改的 60 个旧文件备份在 `qq-farm-bot-404.source-backup-20261220-2c103685`。`core/data`、`qqfarm-local/local-overrides` 的 11 个本地改动均保留（71 个上游文件中不含这些文件）。
- 清理：删除残留的 `core/dist/utils/gateway-pacing.{js,d.ts,js.map,d.ts.map}`；当前 `core/src` 与 `core/dist` 均无 `gateway-pacing` 引用。
- 验证：`tsc`（core + client）通过；`vite build` 通过；wx-login 与本次上游改动相关测试 105/105 通过；重启 3008 服务后「喧嚣」于 17:40:16 登录成功并在线。`.deployed-commit` 已写入 `464ef0f…`。
- 备注：`D:\Data\TeleAgent的工作空间\.tools\git\cmd\git.exe` 存在但未加入 PATH；通过 corepack 的 pnpm 因无法下载 pnpm 包失败，Web 构建直接使用 `web/node_modules/vite/bin/vite.js build`。QQ 账号「开心。」仍离线（NapCat 的 QQ 未登录），与本轮更新无关。

## 2026-12-21 更新到 11323497（应用宝2 渠道与牧场奖励等）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `464ef0f30a1b0ffbfedd1e2d51f97fa87a41e768` 更新到 `11323497b1b279627904ddf481eb4b1800f27a55`（12/21 16:55 本地提交时间）。compare 共 72 个文件：38 修改、33 新增、1 删除；包含应用宝2 渠道、原生取码、刷新/预检、牧场奖励与发光礼包、好友亲密度字段等。
- 本地覆盖 11 个文件保留：`core/src/runtime/runtime-engine.ts`、`core/src/services/wx-login/channels/types.ts`、`core/src/services/wx-login/service.ts` 3 个与上游同文件走三方合并，保留应用宝诊断改进、`cleanup` 关闭逻辑以及 QQ 自动换 Code 与 `shutdown`；合并结果已同步回 `qqfarm-local/local-overrides/`。`core/data` 未覆盖。
- 更新方式：`D:/Data/TeleAgent的工作空间/.temp/apply-update-11323497.mjs` 按 compare 从 jsDelivr/GitHub API 拉取并校验 Git blob SHA；被修改的旧文件备份在 `qq-farm-bot-404.source-backup-20261221-464ef0f`；72 文件复检 0 不一致、冲突标记 0；上游移除的 `web/tests/friend-candidate-intimacy.test.mjs` 已删除。
- 验证：core `tsc --noEmit`、web `vue-tsc -b`、core build、web `vite build` 均通过；Web 测试 38 文件 259/259 通过。Core 完整测试 1097 项：1095 通过、2 项失败——`core/tests/current-change-coverage.test.js` 因 `spawnSync git ENOENT`（环境项，仓库无 `.git`）；`core/tests/yishu-sell-config.test.js` 期望 `14:00` 实际 `undefined`（上游默认配置的既有测试/配置不一致，与本次 72 个更新文件无关）。
- 服务：17:57:48 重启 3008 服务，新 PID 12744；「永远」「喧嚣」于 17:57:51 登录成功，「开心。」经本地 qq-code-recovery 自动换 QQ Code 后于 17:57:58 登录成功（Lv138）。`.deployed-commit` 已写入 `11323497…`。

## 2026-12-21 修复牧场不运行的调度门控

- 症状：12/20 12:46 本地时间之后服务日志不再出现牧场巡查。18:32 的调度诊断（`ranch_diag`）显示：`unified=true queued=false farmRun=false friendRun=false initFarm=true initFriend=false deferred=0s done=false nextIn=0s unlocked=[1,2] scene=1 ranch=true/true/true/true friend=true`。
- 原因：三个账号的好友巡查间隔都配置为 `friendMin/friendMax=28800/28810` 秒（8 小时）。`core/src/core/worker.ts` 的 `ranchNextRunAt()` 之前要求 `initialFriendCheckDone`，而该变量只在好友巡查实际执行后才会置位，导致登录后 `ranchNextRunAt()` 返回 `Infinity`，牧场要等 8 小时后的首次好友巡查完成才会开始。
- 修复：移除 `initialFriendCheckDone` 门控及变量（保留 `initialFarmCheckDone`，牧场好友名单本来就在进入牧场场景后按场景单独同步）。`core/src/core/worker.ts` 已加入 `qqfarm-local/local-overrides.json` 和 `qqfarm-local/local-overrides/core/src/core/worker.ts`，共 12 个本地覆盖。
- 验证：core `tsc` 与 `tsc -p tsconfig.client.json` 均通过；18:35 重启 3008 服务（PID 10056）；18:40:19 起日志恢复牧场巡查动作（牧场研究、抚摸狐狸/骆驼、任务奖励、每日分享、清理、出售、集市兑换、购买等），确认三账号牧场已恢复运行。
- 注意：牧场恢复后 18:40:42–18:42:38「喧嚣」出现 `ReportShare`/`AntiData`/`PlayerSceneLogin` 请求超时，18:42:38 心跳连续 5 次 miss 后以 `heartbeat_timeout` 停止运行并等待重新登录；另两个账号继续在线。该现象与牧场恢复同时发生，仍需进一步观察。

## 2026-12-21 更新到 16d6cdeb（稀有商店与配置修复）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `11323497b1b279627904ddf481eb4b1800f27a55` 更新到 `16d6cdeb25cb1ed375a9a9686d09b42d24c732eb`（12/21 18:57 北京时间），compare 共 79 个文件、12 个提交：稀有商店超变图鉴筛选、金币/金豆豆买宠物卡、移除稀有商店钻石自动购买、场景装扮分组修复、客户端默认版本对齐 1.18.2.25、货币流水显式归因、扫码启动窗口误报 500 修复等。
- 更新方式：`D:/Data/TeleAgent的工作空间/.temp/apply-update-16d6cdeb.mjs` 按 GitHub compare 应用文本 patch 并校验 Git blob SHA；worker.ts 用合并版（上游 4 处 `runWithLedgerSource` 货币流水归因 + 本地 `initialFriendCheckDone` 门控移除，0 冲突）；旧文件备份在 `qq-farm-bot-404.source-backup-20261221-11323497`。dry-run 与实应用均 77 应用 + 1 合并 + 2 wasm 单独处理 + 0 失败。
- WASM：QQ 版 `tsdk.wasm` 与新增 `tsdk-v3.9.0.1797585980.wasm` 从 GitHub API raw 拉取，sha1 校验一致、161134 字节；`tsdk-runtime.ts` 的 `TSDK_VERSION` 改为 `v3.9.0.1797585980`、`TSDK_SHA256` 改为 `f8c532f8a58ef6bd4db16de31d1713a5bdbc1df77bfe8f74465b392e6a61e0b3`，落地 sha256 校验一致；微信版 `tsdk-wx.wasm` 不变（v3.9.0.1797585237 / `8d7225d9…`）。
- 验证：core `tsc` 与 `tsc -p tsconfig.client.json` 均通过；`vite build` 通过；20:23 重启 3008 服务（PID 5816），新 QQ TSDK `v3.9.0.1797585980` 初始化成功，「永远」(Lv127)、「喧嚣」(Lv129，此前掉线账号本次已恢复登录)、「开心。」(Lv138) 三账号全部登录成功，牧场巡查/清理/升级检测正常。`.deployed-commit` 已写入 `16d6cdeb…`。watchdog 已恢复。

## 2026-12-30 更新到 ba70bd9（餐厅、图鉴、稀有商店等）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `21ab0907` 更新到 `ba70bd9bc62e3fd13843d83a41a6dff4fb974e8d`（17 个提交，61 个文件）。包含餐厅安全自动化调度/预算、装修编辑器与深色模式、餐厅策略面板修复、图鉴任务/分享修复、稀有商店相关修复等。
- 合并方式：在 `.temp/chenawsl-sync` 合并上游并解决 `core/src/core/worker.ts` 冲突；保留本地“移除 `initialFriendCheckDone` 牧场门控”修复，同时移除新增的餐厅调度对好友首轮巡查的等待。同步 62 个文件到工作区，`.env` 未覆盖；本地覆盖同步回 `qqfarm-local/local-overrides/`。
- 验证：core `tsc`（core + client）通过；web `vue-tsc -b` 与 `vite build` 通过；相关 core 测试 102/102、web 测试 373/373 通过。
- 服务：09:30 重启 3008 服务（PID 14036）。账号登录状态：喧嚣（App Store 刷新 -109）、永远（启动前换 Code fetch failed）、开心。（NapCat QQ 未登录）均未上线，属于登录凭据/NapCat 状态问题，与本次更新无关。`.deployed-commit` 已更新为 `ba70bd9…`。

## 2026-12-30 更新到 3f15e4f（餐厅极速偷师、智能雇佣、牧场喂养复核）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `ba70bd9bc62e3fd13843d83a41a6dff4fb974e8d` 更新到 `3f15e4f5b20c7a313d5087bd44f8555ca89ddfdf`（19 个提交，PR155–163，31 个文件）。包含餐厅极速偷师与指定好友送花（亲密度满额跳过）、已完成待召回偷师展示与累计熟练度、自动雇佣特长品阶/岗位对口排班与 max=0 空位修复、自动研发食材数探测与浅色弹窗修复、`GrowthFundPendingGift.gift_id` 改为 string、牧场喂养回包余量复核、好友基础缓存持久化与餐厅页预热等。
- 合并方式：在 `.temp/chenawsl-sync` 合并 `FETCH_HEAD=3f15e4f`，无冲突（仅 `account-config-rules.ts` 与 `bulk-account-settings.mjs` 同文件自动合并）；保留本地 12 个覆盖文件与既有功能。同步 31 个文件到工作区并镜像 core/web dist。
- 验证：core `tsc`（core + client，强制重建）通过；web `vue-tsc -b` 与 `vite build` 通过；相关 core 测试 194/194 通过（`yishu-sell-config.test.js` 仍为本地既有失败，与本次更新无关），web 测试 374/374 通过。
- 服务：14:53 重启 3008 服务（新 PID 8960），新构建前端已上线（入口引用 `assets/index-CLJeWb9_.js`），日志出现更新后的 `restaurant_auto` 统一调度。账号 3「开心。」、账号 2「永远」（启动时 `fetch failed` 重试后恢复）已登录在线；账号 1「喧嚣」AppStore2 刷新凭据 `code=-109` 被拒，需要重新扫码。`.deployed-commit` 已更新为 `3f15e4f…`。

## 2026-12-30 更新到 cf1dabc（餐厅自动偷师建档与日志中文标签）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `3f15e4f5b20c7a313d5087bd44f8555ca89ddfdf` 更新到 `cf1dabc6ce97bc2e8c2425c7fca0e4d0ef953fb0`（2 个提交，PR164，10 个文件）。包含餐厅自动偷师好友建档与菜系等级筛选优化、餐厅日志中文事件标签与模块映射扩充等。
- 合并方式：在 `.temp/chenawsl-sync` 合并，仅 `core/src/core/worker.ts` 注释冲突（采用上游说明，保留本地移除 `initialFriendCheckDone` 门控），`web/src/utils/runtime-log.ts` 自动合并（保留本地按模块裁剪日志）；同步 10 个文件到工作区并镜像 core/web dist。
- 验证：core `tsc`（core + client，强制重建）通过；web `vue-tsc -b` 与 `vite build` 通过；餐厅相关 core 测试 71/71 通过，web 测试 375/375 通过。
- 服务：18:02 重启 3008 服务（新 PID 13828），新构建前端已上线（入口引用 `assets/index-DbCXbZFK.js`），日志显示餐厅自动调度已接入。三个账号「喧嚣」「永远」「开心。」均已登录在线。`.deployed-commit` 已更新为 `cf1dabc…`。

## 2026-12-30 更新到 7a15698（餐厅装修预览/房间可视化与结清偷师学费）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `cf1dabc6ce97bc2e8c2425c7fca0e4d0ef953fb0` 更新到 `7a15698c36ea3eda2db41ce83780693dfeadaea7`（3 个提交，PR166/167，66 个文件，+4459/-311）。包含：装修保存预览、房间比例朝向可视化、概览/生涯/仓库展示优化；接入 `PayStudyTuition` 结清偷师待缴学费（1054111）并补齐阻塞终态提示；新增 `RestaurantFurniture.json`、`RestaurantLevel.json` 及配套家具/物品资源。
- 合并方式：在 `.temp/chenawsl-sync` 执行 `git merge --no-commit --no-ff FETCH_HEAD`，无冲突；`web/src/utils/runtime-log.ts` 自动合并（保留本地 `pruneRuntimeLogsByModule`，新增 `restaurant_study_pay_tuition` 中文标签）。合并提交 `7c3dab6`。
- 验证：core `tsc`（core + client，强制重建）通过；web `vue-tsc -b` 与 `vite build` 通过（新入口 `assets/index-CSIikRfT.js`，餐厅 chunk `Restaurant-DEwemoYz.js`）；core 餐厅测试 74/74 通过，web 测试 377/377 通过。
- 同步与部署：运行 `.temp/sync-to-workspace2.mjs` 同步源码并回写本地覆盖；用 Node `fs.cpSync` 替换工作区 `core/dist`、`web/dist` 为新构建。20:09 重启 3008 服务（旧 PID 13828，新监听 PID 12952），新前端已上线；三个账号「喧嚣」「永远」「开心。」均 `running=true`，日志显示餐厅自动化已接入统一调度。`.deployed-commit` 已更新为 `7a15698…`。
- 本次仅更新本地部署，未推送到 GitHub。

## 2026-12-31 更新到 a1a9a1a（牧场自动培育闪耀幼崽与餐厅适配）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `7a15698c36ea3eda2db41ce83780693dfeadaea7` 更新到 `a1a9a1a8d233ee88f5be799f642e002b143f172a`（PR168–174 合并，共 44 个文件，+4026/-274）。主要内容：牧场自动培育闪耀幼崽（全极曜补图鉴、点券开关/上限、参与动物多选、独立自动放养开关、账号级培育休眠、Beta 提示与日志）；餐厅自动调岗/按灶台配比雇佣、偷师满位续扫、场景进入拒绝处理、兼职工资 1054321 退避、任务面板暗色主题适配等。
- 合并方式：在 `.temp/chenawsl-sync` 合并 `FETCH_HEAD`，仅 `core/src/services/ranch/automation.ts` 两处冲突；解决时保留本地独立好友巡查随机间隔与 `ownNextCheckAt`/`friendNextCheckAt` 字段，同时合并上游 `ranch_lab_auto`/`labWork`/`labPause`/`labWakeAt` 调度门控。`web/src/utils/runtime-log.ts` 自动合并（新增 `restaurant_change_staff_job`、`restaurant_rebalance_staff` 标签，保留本地 `pruneRuntimeLogsByModule`）。合并提交 `048bc48`。
- 验证：core `tsc`（core + client，强制重建）通过；web `vue-tsc -b` 与 `vite build` 通过（新入口 `assets/index-CK7DTIcY.js`，餐厅 chunk `Restaurant-C72VWZhL.js`）；core 牧场/餐厅测试 223/223 通过，web 测试 382/382 通过。
- 同步与部署：运行 `.temp/sync-to-workspace2.mjs` 同步源码并回写本地覆盖；用 Node `fs.cpSync` 替换工作区 `core/dist`、`web/dist`。12:45 重启 3008 服务（旧 PID 12952，新监听 PID 6948），新前端已上线。账号状态：`喧嚣` running=true；`永远` 启动前刷新凭据 -109 被拒（需重新扫码应用宝授权）；`开心。` QQ 自动换 Code 失败：NapCat 里的 QQ 未登录（需重新扫码 QQ）。`.deployed-commit` 已更新为 `a1a9a1a…`。
- 本次仅更新本地部署，未推送到 GitHub。

## 2026-12-31 更新到 a851d79（全站 UI 美化、餐厅与牧场修复）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `a1a9a1a8d233ee88f5be799f642e002b143f172a` 更新到 `a851d797fd2d76721041aa48f9ffca0c3be74d53`（PR184/185 等，85 个文件，+4874/-1802）。主要内容：全站 UI 美化与三场景主题统一、概览布局调整；餐厅极速偷师优先级/自动白名单/机器人兜底、低库存百分比补货、当前订单三态与离线结算摘要、策略表单冲突修复；牧场罐头容器已满跳过+冷却、爆单奖励轨道映射、开业大吉开关；偷师/查看等修复。
- 合并方式：在 `.temp/chenawsl-sync` 执行 `git merge --no-commit --no-ff FETCH_HEAD`，仅 `web/src/components/ranch/RanchOverview.vue` 两处冲突；保留本地牧场巡查倒计时/刷新状态栏、牧场生涯与今日统计面板，错误提示改用上游主题样式；本地夜间模式切换、账号设置与独立好友巡查逻辑均保留。合并提交 `1cfd366`。
- 验证：core `tsc`（core + client，强制重建）通过；web `vue-tsc -b` 与 `vite build` 通过（新入口 `assets/index-BobAXP0c.js`，餐厅 chunk `Restaurant-BFRoEE-i.js`）；core 牧场/餐厅测试 238/238 通过，web 测试 387/387 通过。
- 同步与部署：运行 `.temp/sync-to-workspace2.mjs` 同步源码并回写本地覆盖；Node `fs.cpSync` 替换工作区 `core/dist`、`web/dist`。19:15 重启 3008 服务（旧 PID 11868，新监听 PID 7596），页面已引用新入口；`喧嚣` running=true（登录成功），`永远` 启动前刷新凭据 -109 被拒（需重新扫码应用宝授权），`开心。` QQ 自动换 Code 失败：NapCat 里 QQ 未登录（需重新扫码 QQ）。`.deployed-commit` 已更新为 `a851d79…`。
- 本次仅更新本地部署，未推送到 GitHub。

## 2026-12-31 更新到 4f8937b（账号启停防抖、推送渠道、牧场/餐厅修复）

- 上游仓库 `muyuewang/qq-farm-bot-404`；从 `a851d797fd2d76721041aa48f9ffca0c3be74d53` 更新到 `4f8937b712e4dd9e45a9d447637f5fab5ec49c71`（PR186–191 等，41 个文件，+2715/-182）。主要内容：账号管理启停防抖、过渡态与后端防重入竞态修复；通知推送渠道移植 qinglong 并修复非 Webhook 接口地址显示；餐厅补货真实增量核验与概览页库存预警自动刷新；牧场自动放养闪耀幼崽图鉴排序修复、自动培育与闪耀图鉴领奖闭环；统一账号设置模块卡片图标并修复稀有商店与餐厅图标缺失。
- 合并方式：在 `.temp/chenawsl-sync` 执行 `git merge --no-commit --no-ff FETCH_HEAD`，冲突仅 `core/src/controllers/admin/account-routes.ts`；采用上游推送渠道校验与参数透传（含 SMTP、`params`），保留本地账号标识逻辑（`appendAccountLabel`/`formatAccountLabel`）用于下线提醒测试标题与内容。合并提交 `3584cf5`。
- 验证：core+client `tsc`（强制重建）通过；web `vue-tsc -b` 与 `vite build` 通过（新入口 `assets/index-BN4U4GbC.js`，餐厅 chunk `Restaurant-CdGzcrZ-.js`）；core 目标测试 264/265 通过（唯一失败为 `current-change-coverage` 将未跟踪的 `node_modules` 当作改动，属环境噪声），web 测试 401/401 通过。
- 同步与部署：运行 `.temp/sync-to-workspace2.mjs` 同步源码并回写本地覆盖；Node `fs.cpSync` 替换工作区 `core/dist`、`web/dist`。21:35 重启 3008 服务（旧 PID 7596，新监听 PID 12080），页面已引用新入口。账号状态：`喧嚣` running=true（登录成功）；`永远` 启动前刷新凭据 -109 被拒（需重新扫码应用宝授权）；`开心。` QQ 自动换 Code 失败（NapCat 里 QQ 未登录，需重新扫码 QQ）。`.deployed-commit` 已更新为 `4f8937b…`。
- 本次仅更新本地部署，未推送到 GitHub。
