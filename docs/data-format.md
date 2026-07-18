# PromptBoost Data Format v2

## Template

```json
{
  "kind": "promptboost-template",
  "schemaVersion": 2,
  "exportedAt": "2026-07-18T00:00:00.000Z",
  "workflow": {
    "id": "workflow-id",
    "name": "Example",
    "category": "程序开发",
    "description": "Purpose",
    "tags": ["review"],
    "prompt": "Review {{code}}",
    "variables": {
      "code": "diff"
    },
    "steps": [
      {
        "id": "step-id",
        "name": "Analyze",
        "provider": "codex",
        "prompt": "Analyze {{code}}",
        "outputVariable": "analysis",
        "condition": "",
        "enabled": true
      }
    ],
    "testOutputs": {
      "codex": "",
      "claude": "",
      "chatgpt": "",
      "deepseek": ""
    },
    "versions": []
  }
}
```

## File kinds

| `kind` | Contents |
| --- | --- |
| `promptboost-template` | One reusable workflow |
| `promptboost-share` | One workflow encoded in a share URL |
| `promptboost-workspace` | One workspace and all of its workflows |
| `promptboost-backup` | All application workspaces and settings |

## Provider values

`codex`, `claude`, `chatgpt`, `deepseek`。

未知 Provider 在迁移时会回退为 `codex`。

## Compatibility

- 当前读取 v1 和 v2。
- 高于当前应用版本的文件会拒绝导入，避免静默丢失新字段。
- 导入的工作区和工作流会重新生成本地 ID，避免覆盖已有内容。
