# Architecture

PromptBoost 使用无框架静态架构，目标是保证离线可用、容易审计和低维护成本。

```text
index.html
├─ core.js
│  ├─ 变量解析与填充
│  ├─ Provider 提示格式适配
│  ├─ 工作流步骤编译
│  └─ 导入格式校验
├─ app.js
│  ├─ 工作区与工作流状态
│  ├─ localStorage 持久化
│  ├─ DOM 渲染和事件处理
│  └─ 导入、导出、分享和版本操作
├─ styles.css
│  ├─ 主题令牌
│  ├─ 公共组件
│  ├─ 页面模块
│  └─ 响应式布局
└─ sw.js
   └─ 同源静态资源离线缓存
```

## 状态模型

根状态包含：

- `schemaVersion`：数据格式版本。
- `settings`：主题等用户设置。
- `ui`：当前页签、模型、筛选和比较选择。
- `workspaces`：工作区和工作流数据。

修改操作先更新内存状态，再通过防抖或立即写入 `localStorage`。浏览器 `storage` 事件用于同源标签页同步。

## 核心边界

`core.js` 不访问 DOM、localStorage 或浏览器下载 API，因此可以直接在 Node 中测试。`app.js` 负责浏览器集成，不重复实现核心变量和编译规则。

## 数据迁移

`normalizeData` 和 `normalizeWorkflow` 负责把旧数据补齐到当前格式。v1 工作流没有 `steps` 时会迁移为空数组，不影响原提示词、变量和版本记录。

## 安全

- 所有通过 `innerHTML` 渲染的用户文本先经过 HTML 转义。
- 分享链接和文件导入使用版本、类型、文件大小和数量校验。
- 应用不执行导入内容中的脚本。
- 模板分享链接只是编码，不是加密。
