/**
 * 事项服务 - 待办/已办/发起事项（V10 适配）
 * V10 事项接口：pending 使用 POST 方式传递参数
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerAffairTools(client: SeeyonApiClient) {
  return [
    {
      name: "seeyon_affair_pending_list",
      description:
        "获取当前用户的待办事项列表（协同待办），自动从绑定用户获取 memberId",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码，默认 1" },
          pageSize: { type: "number", description: "每页条数，默认 20" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const memberId = await client.getMemberId();
        if (!memberId) return { success: false, error: "无法获取当前用户 memberId" };
        return client.post("/seeyon/rest/affairs/pending", {
          memberId,
          apps: "1",
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_affair_done_list",
      description: "获取当前用户的已办事项列表（协同已办），支持分页。",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码，默认 1" },
          pageSize: { type: "number", description: "每页条数，默认 20" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const memberId = await client.getMemberId();
        if (!memberId) return { success: false, error: "无法获取当前用户 memberId" };
        return client.post("/seeyon/rest/affairs/done", {
          memberId,
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_affair_pending_count",
      description: "获取待办数量统计",
      inputSchema: { type: "object" as const, properties: {} },
      handler: async () => {
        const memberId = await client.getMemberId();
        if (!memberId) return { success: false, error: "无法获取当前用户 memberId" };
        return client.post("/seeyon/rest/affair/pending/count", { memberId });
      },
    },

    {
      name: "seeyon_affair_finish",
      description: "处理待办事项（提交/暂存审批意见）",
      inputSchema: {
        type: "object" as const,
        properties: {
          affairId: { type: "string", description: "事项 ID" },
          content: { type: "string", description: "处理意见内容" },
          submitType: {
            type: "string",
            description: "提交类型: submit=提交, save=暂存",
            enum: ["submit", "save"],
          },
        },
        required: ["affairId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/affair/finishaffair", {
          affairId: args.affairId,
          ...(args.content ? { content: args.content } : {}),
          ...(args.submitType ? { submitType: args.submitType } : {}),
        });
      },
    },
  ];
}
