# Contributing to PromptBoost

感谢你帮助改进 PromptBoost。

## 开始开发

```bash
git clone <repository-url>
cd promptboost
npm run verify
python -m http.server 8080
```

打开 `http://localhost:8080`。项目没有运行时依赖，不需要安装前端框架。

## 提交要求

1. 一个 Pull Request 聚焦一个问题。
2. 修改核心变量、适配、编译或导入逻辑时，在 `tests/core.test.cjs` 添加测试。
3. 运行 `npm run verify`。
4. 检查 1440px 桌面和 430px 手机布局。
5. 不要提交真实 API 密钥、私人提示词或包含敏感内容的导出文件。

## 代码结构

- `core.js`：可测试的变量、适配、工作流编译与导入校验逻辑。
- `app.js`：浏览器状态、渲染、交互和本地持久化。
- `styles.css`：主题令牌、组件和响应式布局。
- `scripts/build.mjs`：单文件离线版构建。

提交信息建议使用简洁动词，例如 `Add workflow step compiler`。
