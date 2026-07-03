/**
 * 公文服务 - 发文/收文/签报（V10 适配）
 * 已验证 edocResource/statistic 可用
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerEdocTools(client: SeeyonApiClient) {
  const user = client.getBindingUser();
  const loginName = user?.loginName || "";

  return [
    {
      name: "seeyon_edoc_statistic",
      description:
        "获取协同和公文各状态数量统计（待办、已办、已发、待发等）。已验证可用，返回公文和事项的综合统计数据。",
      inputSchema: { type: "object" as const, properties: {} },
      handler: async () => {
        return client.get("/seeyon/rest/edocResource/statistic");
      },
    },

    {
      name: "seeyon_edoc_receipt_pending",
      description: "获取发文待办列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/edoc/receipt/pending", {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_edoc_receipt_done",
      description: "获取发文已办列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/edoc/receipt/done", {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_edoc_dispatch_pending",
      description: "获取收文待办列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/edoc/dispatch/pending", {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_edoc_dispatch_done",
      description: "获取收文已办列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/edoc/dispatch/done", {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_edoc_sign_pending",
      description: "获取签报待办列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/edoc/sign/pending", {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_edoc_sign_done",
      description: "获取签报已办列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/edoc/sign/done", {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },
  ];
}
