# 小程序空态、加载与骨架屏

空状态覆盖首次无内容、筛选无结果、网络异常、暂无权限、待认证的页面提示。列表尾部根据请求结果呈现继续加载、结束或重试。首次加载可使用卡片、详情和首页三套骨架预设。

## 组件接入

| 组件 | 属性与事件 |
| --- | --- |
| `components/empty-state` | `scene` 接受 `no-data`、`no-result`、`network-error`、`no-permission`、`need-auth`，未知值回落 `no-data`。`showAction` 默认为 `true`，可关闭按钮。组件通过 `action` 发出 `{scene,action}`，动作值为 `reset`、`retry` 或 `authenticate`。 |
| `components/loading-more` | `status` 接受 `loading`、`no-more`、`error`，默认为 `loading`。仅错误状态可点重试，触发 `retry`。应用根据请求结果更新状态。 |
| `components/skeleton` | `preset` 默认为 `card-list`，另支持 `detail` 与 `home`。`rows` 接受 0 至 100 的整数，默认 4。超出范围或传入小数时回落到 4 行，避免异常数量阻塞渲染。详情预设为头图和三段文字，首页预设为四个入口格和两个推荐位。各预设具有扫光动效。 |

```xml
<empty-state scene="{{emptyScene}}" bind:action="handleEmpty" />
<loading-more status="{{paginationStatus}}" bind:retry="reloadPage" />
<skeleton preset="card-list" rows="{{4}}" />
```

把 `components`、`assets/states` 和 TDesign 按项目结构接入宿主。示例使用 TDesign `t-button` 与 `t-loading`。空态动作由宿主决定，参考开发页 `reportAction` 和 `reportRetry`。S1-PROTO 采用题面允许的模拟原型，示例文案和 SVG 插画独立制作。取得正式原型后可核对宿主页面的场景与动作映射。组件和测试使用本地资源。

在 `pages/dev/components` 可查看 11 种状态。页面入口和直接访问都检查 `wx.getAccountInfoSync().miniProgram.envVersion`，只有 `develop` 渲染此页，其余情况调用 `wx.reLaunch` 回 `/pages/home/index`。复制演示页时在 `app.json` 声明路由，并按宿主实际首页核对 `lib/environment.ts` 中的目标路径。

## 复验

使用 Node 24、pnpm 11 和 Mac Chrome。通过 `CHROME_BIN` 可以指定 Chrome 的完整路径。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm run test:browser
LC_ALL=C ls -l miniprogram/assets/states/*.svg
```

构建输出为 `build/`。可用微信开发者工具导入本目录，项目配置为 `project.config.json`。复验脚本运行微信官方 WXML 编译器与组件模拟器，由 Mac Chrome 绘制实际 WXML/WXSS/TDesign 组件树及本地 SVG。截图在 390 × 844 逻辑像素视口内逐状态裁切，图面标明模拟。截图固定动画帧，浏览器另实测各骨架的扫光动效。

| 验收项 | 文件及结果 |
| --- | --- |
| 五个空态、三个加载、三个骨架截图 | `evidence/screenshots/` 下 11 张 PNG，文件名与状态一一对应。`evidence/screenshots.json` 列状态及实际布局，包含四行卡片、三段详情、四入口与两推荐位。原始执行日志为 `evidence/browser.txt`。 |
| 各 SVG 不超过 8KB | `LC_ALL=C ls -l miniprogram/assets/states/*.svg` 输出在 `evidence/svg-size.txt`，五张大小 426–616 B。单测逐份断言大小不超过 8192 B。 |
| trial 和 release 访问开发页均回首页 | `tests/states.test.cjs` 直接从编译页触发 `onLoad`，两个测试分别捕获 `wx.reLaunch /pages/home/index` 并断言挂载状态数为 0。`develop` 对照挂载 11 个状态。见 `evidence/units.txt`。完整 WXML/WXSS 编译与首页入口检查见 `evidence/native-compiler-and-routes.txt`。 |

交验使用 GitHub 仓库或 PR 固定提交，私库授权审核访问，附可复验命令与全部证据。
