#!/usr/bin/env node

/**
 * 致远OA MCP Server
 * 封装致远互联协同办公平台 REST API 为 MCP 工具
 *
 * 通过 stdio 协议与 MCP Client 通信
 * 配置环境变量: SEEMYON_OA_BASE_URL, SEEMYON_OA_USERNAME, SEEMYON_OA_PASSWORD
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { SeeyonApiClient } from "./api-client.js";
import { registerAllTools } from "./tools/index.js";

// 读取环境变量配置
const baseUrl = process.env.SEYYON_OA_BASE_URL || process.env.SEEMYON_OA_BASE_URL || "";
const userName = process.env.SEYYON_OA_USERNAME || process.env.SEEMYON_OA_USERNAME || "";
const password = process.env.SEYYON_OA_PASSWORD || process.env.SEEMYON_OA_PASSWORD || "";
const loginName = process.env.SEYYON_OA_LOGIN_NAME || process.env.SEEMYON_OA_LOGIN_NAME || undefined;

if (!baseUrl || !userName || !password) {
  console.error("错误: 缺少必要的环境变量配置");
  console.error("请设置以下环境变量:");
  console.error("  SEYYON_OA_BASE_URL    - 致远OA 访问地址 (如: http://127.0.0.1:8080)");
  console.error("  SEYYON_OA_USERNAME    - REST 账号用户名");
  console.error("  SEYYON_OA_PASSWORD    - REST 账号密码");
  console.error("  SEYYON_OA_LOGIN_NAME  - (可选) 模拟登录的 OA 用户名");
  process.exit(1);
}

// 初始化 API 客户端
const apiClient = new SeeyonApiClient(baseUrl, userName, password, loginName);
const tools = registerAllTools(apiClient);

// 创建 MCP Server
const server = new Server(
  {
    name: "seeyon-oa-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 注册 ListTools 处理器
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })),
  };
});

// 注册 CallTool 处理器
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const tool = tools.find((t) => t.name === name);

  if (!tool) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ error: `未找到工具: ${name}` }),
        },
      ],
      isError: true,
    };
  }

  try {
    const result = await tool.handler(args || {});

    if (!result.success) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: result.error }, null, 2),
          },
        ],
        isError: true,
      };
    }

    const data = result.data;
    const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);

    return {
      content: [
        {
          type: "text",
          text,
        },
      ],
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ error: `工具执行异常: ${message}` }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

// 启动服务器
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`致远OA MCP Server v2.0 已启动`);
  console.error(`  服务地址: ${baseUrl}`);
  console.error(`  已加载工具: ${tools.length} 个`);
  console.error(`  等待 MCP Client 连接...`);
}

main().catch((err) => {
  console.error("服务器启动失败:", err);
  process.exit(1);
});
