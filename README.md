# 致远OA MCP Server

封装致远互联协同办公平台 REST API 为 MCP (Model Context Protocol) 工具，让 AI 助手能够直接操作致远OA系统。

## 功能概览

已封装 **40+ 个工具**，覆盖致远OA核心业务模块：

| 模块 | 工具数 | 功能 |
|------|--------|------|
| 事项服务 | 6 | 待办/已办列表、待办数量、处理待办 |
| BPM流程 | 12 | 发起流程、审批处理、流程状态、回退/加签/转办 |
| 组织模型 | 7 | 人员/部门/岗位/职级/团队查询 |
| 消息服务 | 2 | 发送站内信/短信/邮件 |
| 公文服务 | 7 | 发文/收文/签报待办已办、统计 |
| 文档/公告/新闻/会议 | 9 | 文档管理、新闻公告、会议管理、统一待办 |
| CAP4表单 | 6 | 表单数据获取、模板管理、附件查询 |
| 工作计划/日程/任务 | 6 | 计划管理、日程管理、任务管理 |

## 快速开始

### 方式一：GitHub 一键运行（无需注册任何平台）

将代码推到 GitHub 后，别人只需在 MCP 客户端配置：

```json
{
  "mcpServers": {
    "seeyon-oa": {
      "command": "npx",
      "args": ["-y", "git+https://github.com/wx199212/seeyon-oa-mcp.git"],
      "env": {
        "SEYYON_OA_BASE_URL": "http://你的OA地址:8080",
        "SEYYON_OA_USERNAME": "rest账号",
        "SEYYON_OA_PASSWORD": "rest密码",
        "SEYYON_OA_LOGIN_NAME": "模拟登录用户（可选）"
      }
    }
  }
}
```

`npx` 会自动 clone → 安装依赖 → 构建 → 启动。用户**不需要注册 npm**，**不需要手动 build**。

适用于：Claude Desktop、Cursor、VS Code Copilot、WorkBuddy 等 MCP 客户端。

### 方式二：npm 一键运行（需 npm 发布）

```bash
npx -y seeyon-oa-mcp
```

配置同上，只是 args 改为 `["-y", "seeyon-oa-mcp"]`。需要先 `npm publish` 发布到 npm 仓库。

### 方式三：Docker 运行

适合不想安装 Node.js 的用户：

```json
{
  "mcpServers": {
    "seeyon-oa": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "-e", "SEYYON_OA_BASE_URL", "-e", "SEYYON_OA_USERNAME", "-e", "SEYYON_OA_PASSWORD", "seeyon-oa-mcp"]
    }
  }
}
```

### 方式四：本地开发安装

```bash
git clone https://github.com/wx199212/seeyon-oa-mcp.git
cd seeyon-oa-mcp
npm install
npm run build
```

### 在 MCP 客户端中接入

**Claude Desktop** — 编辑 `~/Library/Application Support/Claude/claude_desktop_config.json`（macOS）或 `%APPDATA%\Claude\claude_desktop_config.json`（Windows）

**Cursor** — Settings → MCP Servers

**VS Code Copilot** — `.vscode/mcp.json`

**WorkBuddy** — 编辑 `~/.workbuddy/mcp.json`

配置 JSON 同上"方式一"的示例。保存后重启客户端即可使用。

## 前置条件

1. **致远OA版本**：A8+ V6.0 及以上（A6 不支持 REST 接口）
2. **REST账号**：需在 OA 管理后台创建 REST 用户并授权接口模块
   - 路径：系统管理员 -> 信息集成配置 -> REST用户管理
3. **网络连通**：运行 MCP Server 的机器需能访问致远OA地址

## 工具列表

### 事项服务

| 工具名 | 功能 |
|--------|------|
| `seeyon_affair_pending_list` | 获取待办事项列表 |
| `seeyon_affair_done_list` | 获取已办事项列表 |
| `seeyon_affair_pending_count` | 获取待办数量统计 |
| `seeyon_affair_pending_by_code` | 按人员编码查待办 |
| `seeyon_affair_done_by_code` | 按人员编码查已办 |
| `seeyon_affair_finish` | 处理待办事项 |

### BPM流程

| 工具名 | 功能 |
|--------|------|
| `seeyon_bpm_start_process` | 发起新流程 |
| `seeyon_bpm_finish_workitem` | 处理流程工作项 |
| `seeyon_bpm_flow_state` | 查询流程状态 |
| `seeyon_bpm_flow_data` | 获取流程正文数据 |
| `seeyon_bpm_flow_diagram` | 获取流程图 |
| `seeyon_bpm_stop_process` | 终止流程 |
| `seeyon_bpm_cancel_process` | 撤销流程 |
| `seeyon_bpm_takeback` | 取回流程 |
| `seeyon_bpm_stepback` | 回退流程 |
| `seeyon_bpm_add_node` | 流程加签 |
| `seeyon_bpm_replace_item` | 流程转办 |
| `seeyon_bpm_finished_flows` | 查询已结束流程 |

### 组织模型

| 工具名 | 功能 |
|--------|------|
| `seeyon_org_members` | 查询人员列表 |
| `seeyon_org_member_detail` | 人员详情 |
| `seeyon_org_departments` | 查询部门列表 |
| `seeyon_org_department_detail` | 部门详情 |
| `seeyon_org_posts` | 查询岗位 |
| `seeyon_org_levels` | 查询职级 |
| `seeyon_org_teams` | 查询团队 |

### 消息服务

| 工具名 | 功能 |
|--------|------|
| `seeyon_message_send` | 发送消息通知 |
| `seeyon_message_send_to_department` | 向部门群发消息 |

### 公文服务

| 工具名 | 功能 |
|--------|------|
| `seeyon_edoc_receipt_pending` | 发文待办 |
| `seeyon_edoc_receipt_done` | 发文已办 |
| `seeyon_edoc_dispatch_pending` | 收文待办 |
| `seeyon_edoc_dispatch_done` | 收文已办 |
| `seeyon_edoc_sign_pending` | 签报待办 |
| `seeyon_edoc_sign_done` | 签报已办 |
| `seeyon_edoc_statistic` | 公文统计 |

### 文档/会议/新闻

| 工具名 | 功能 |
|--------|------|
| `seeyon_doc_list` | 文档列表 |
| `seeyon_doc_detail` | 文档详情 |
| `seeyon_doc_create` | 创建文档 |
| `seeyon_news_list` | 新闻列表 |
| `seeyon_news_detail` | 新闻详情 |
| `seeyon_bulletin_list` | 公告列表 |
| `seeyon_meeting_list` | 会议列表 |
| `seeyon_meeting_create` | 创建会议 |
| `seeyon_unified_todo_pending` | 统一待办 |

### CAP4表单

| 工具名 | 功能 |
|--------|------|
| `seeyon_form_get_data` | 获取表单数据 |
| `seeyon_form_export` | 导出表单HTML |
| `seeyon_form_template_list` | 模板列表 |
| `seeyon_form_template_xml` | 模板XML |
| `seeyon_form_template_xml_v2` | 模板XML 2.0 |
| `seeyon_coll_attachments` | 协同附件 |

### 工作计划/日程/任务

| 工具名 | 功能 |
|--------|------|
| `seeyon_plan_list` | 工作计划列表 |
| `seeyon_plan_detail` | 计划详情 |
| `seeyon_schedule_list` | 日程列表 |
| `seeyon_schedule_create` | 创建日程 |
| `seeyon_task_list` | 任务列表 |
| `seeyon_task_create` | 创建任务 |

## 技术说明

- **认证机制**：自动获取和续期 Token（默认 20 分钟有效，提前 2 分钟刷新）
- **Token传递**：同时通过 HTTP Header 和 URL 参数传递，确保兼容性
- **错误重试**：遇到 401 自动刷新 Token 并重试
- **通信协议**：通过 stdio 与 MCP Client 通信

## API 文档参考

- [致远开放平台](https://open.seeyoncloud.com/)
- [SeeyonAPI 文档](https://open.seeyoncloud.com/seeyonapi/)
- [REST 接口调用指南](https://open.seeyoncloud.com/seeyonapi/781/)
