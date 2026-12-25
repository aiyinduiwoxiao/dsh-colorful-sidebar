# 多彩左侧栏

作者：刘俊彦（字镇朴）  
版权所有 (C) 2026 刘俊彦（字镇朴）  
软件许可：AGPL-3.0-or-later（全文见 `LICENSE`）；文档文字：CC BY-SA 4.0。

仓库：<https://gitee.com/ljyzp/dsh-colorful-sidebar> · <https://github.com/aiyinduiwoxiao/dsh-colorful-sidebar>

给 DeepSeek Harness Web 的默认左侧栏增加更容易扫视的多彩视觉标记：

- 会话行按最后活动时间显示彩色圆点：今天绿、昨天橙黄、本周蓝、更早灰；
- 工作区标题可以自选颜色；
- 工作区之间、下一组工作区标题上方显示一条彩色分隔线。

这些标记只作用于默认左侧栏，不改变会话、工作区或模型数据。它和「会话看板」是两个独立插件：看板负责保存、分流和发送，本插件负责让原生会话列表更容易辨认。

## 使用

- **会话时间色点**：会话行的行首已有 16px 槽位；色点放在这个槽位里，不额外占用会话标题宽度。鼠标悬停可看到“最后活动：今天/昨天/本周/更早”的提示。宿主在同一槽位显示状态点或定时任务时钟标记时，色点让位。
- **工作区颜色**：在左侧栏的工作区标题上右键（或使用它的省略号按钮），打开「工作区颜色」子菜单，选择红、橙、绿、蓝、紫、灰之一；也可以选「自定义颜色…」输入任意的 CSS 颜色值（如 `#d64545`、`hsl(210 70% 50%)`），或「清除颜色」恢复默认。
- **分隔线**：除当前显示的第一个工作区外，每个工作区标题上方会出现一条细横线；工作区选了颜色时线条使用该颜色，否则使用主题的默认分隔色。调整工作区顺序或颜色后会随侧栏更新。

## 保存与限制

- 工作区颜色保存在当前浏览器的 `localStorage`：`dsh.colorful-sidebar.workspace-colors.v1`。它属于浏览器本地偏好，不写入 Host，不跨浏览器或设备同步；换站点来源后看不到原来的配色。
- 从旧名「左侧栏增强」（`dsh-sidebar-enhance`）升级时，首次读取会把旧键 `dsh.sidebar-enhance.workspace-colors.v1` 里的配色迁移到新键，然后移除旧键。
- 会话时间色点每次由当前会话的最后活动时间即时计算，不持久化。
- 「工作区颜色」来自宿主的工作区右键菜单；没有对应工作区对象的「未分组」组没有该菜单。
- 工作区标题着色和分隔线通过装饰宿主现有侧栏 DOM 实现。DSH 升级后若侧栏行结构或 `data-row-key` 变化，可能需要同步更新选择器。它们不改变工作区的业务状态。
- 颜色只作用于显示。浅色或深色主题下自定义颜色的对比度由所选颜色决定。

## 开发与安装

这是一个 Bundle 插件（包名 `dsh-colorful-sidebar`），Host 半只负责激活包，浏览器半注册：

- `sidebar.session.row.leading` 槽位：会话时间色点；
- `contextMenus` 的 `workspace` 目标贡献：「工作区颜色」子菜单；
- `contextMenu.icon` 槽位：调色盘色点图标；
- 一个 DOM 装饰器：把已保存的颜色应用到工作区标题，并给后续工作区标题加顶部彩色分隔线。

没有构建步骤。修改后运行 `node --check index.js && node --check client.js`，再重启或热重载 Web 配置档案。

安装到当前 Web profile 可以用插件管理器或 `dsh plugin --profile web add <本目录绝对路径>`；本机开发时 profile 可通过 `link:` 指向本目录。

<a href="https://github.com/deepseek-ai/deepseek-harness"><img src="assets/dsh-badge.png" alt="powered by dsh" width="121" height="20"></a>
