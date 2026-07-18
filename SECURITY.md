# Security Policy

## Supported versions

当前维护 `1.x`。

## Reporting a vulnerability

请不要在公开 Issue 中粘贴真实提示词、导出文件、访问令牌或其他敏感数据。发现安全问题时，请通过 GitHub Security Advisories 的私密报告功能联系维护者。

## Data model

PromptBoost 默认在浏览器本地运行：

- 工作流写入 `localStorage`。
- 应用不会自动上传数据。
- 分享链接包含可解码的模板数据，不应用于机密内容。
- `.pboost` 和备份文件是可读 JSON，转发前应自行检查。

导入文件限制为 5 MB，并校验文件类型、数据版本及数量上限。
