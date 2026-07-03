/**
 * 工作计划 / 日程 / 会议 / 任务服务 (V10 适配)
 * 基于致远 V10 REST API 文档
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerWorkTools(client: SeeyonApiClient) {
  return [
    // ===== 工作计划 =====
    {
      name: "seeyon_plan_list",
      description:
        "获取我的工作计划列表。planType: 1=日计划, 2=周计划(默认), 3=月计划, 4=任意期计划",
      inputSchema: {
        type: "object" as const,
        properties: {
          planType: {
            type: "number",
            description: "计划类型: 1=日, 2=周, 3=月, 4=任意期",
          },
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const planType = args.planType || 2; // 默认周计划
        const params: Record<string, string> = {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        };
        // V10 REST: /plans/{planType}/{userType}  userType: 4=当前用户
        return client.get(`/seeyon/rest/plans/${planType}/4`, params);
      },
    },

    {
      name: "seeyon_plan_detail",
      description: "获取工作计划详情",
      inputSchema: {
        type: "object" as const,
        properties: {
          planId: { type: "string", description: "计划 ID" },
        },
        required: ["planId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/plan/${args.planId}`);
      },
    },

    // ===== 工作日程 (V10 日程使用 /event 路径，当前 OA 版本可能不支持 REST) =====
    {
      name: "seeyon_schedule_list",
      description:
        "获取工作日程列表。注意：当前 OA 版本可能不支持日程 REST API，若不可用请直接使用 OA 网页端。",
      inputSchema: {
        type: "object" as const,
        properties: {
          startDate: {
            type: "string",
            description: "开始日期 yyyy-MM-dd，默认本月1号",
          },
          endDate: {
            type: "string",
            description: "结束日期 yyyy-MM-dd，默认本月最后一天",
          },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        try {
          const memberId = await client.getMemberId();
          if (!memberId) return { success: false, error: "无法获取当前用户 memberId" };

          const now = new Date();
          const startDate =
            (args.startDate as string) ||
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
          const endDate =
            (args.endDate as string) ||
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
              new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
            ).padStart(2, "0")}`;

          return client.post("/seeyon/rest/event/query", {
            memberId,
            startTime: startDate,
            endTime: endDate,
          });
        } catch (err: unknown) {
          return {
            success: false,
            error: `日程查询失败（该模块可能不支持REST API）: ${err instanceof Error ? err.message : String(err)}`,
          };
        }
      },
    },

    {
      name: "seeyon_schedule_create",
      description: "创建工作日程事件",
      inputSchema: {
        type: "object" as const,
        properties: {
          subject: { type: "string", description: "日程标题" },
          startTime: {
            type: "string",
            description: "开始时间，格式: yyyy-MM-dd HH:mm:ss",
          },
          endTime: {
            type: "string",
            description: "结束时间，格式: yyyy-MM-dd HH:mm:ss",
          },
          description: { type: "string", description: "日程详细描述" },
          isAlldayEvent: { type: "boolean", description: "是否全天事件" },
        },
        required: ["subject", "startTime", "endTime"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/event", {
          subject: args.subject,
          startTime: args.startTime,
          endTime: args.endTime,
          description: args.description,
          isAlldayEvent: args.isAlldayEvent,
        });
      },
    },

    // ===== 任务管理 =====
    {
      name: "seeyon_task_list",
      description:
        "获取个人任务列表。taskState: 0=未完成(默认), 1=完成, 2=督办, 9=全部",
      inputSchema: {
        type: "object" as const,
        properties: {
          taskState: {
            type: "number",
            description: "任务状态: 0=未完成, 1=完成, 2=督办, 9=全部",
          },
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const memberId = await client.getMemberId();
        if (!memberId) return { success: false, error: "无法获取当前用户 memberId" };
        // V10 任务使用 POST 方式查询
        return client.post("/seeyon/rest/task/query", {
          memberId,
          taskState: String(args.taskState ?? 0),
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_task_create",
      description: "创建新任务",
      inputSchema: {
        type: "object" as const,
        properties: {
          subject: { type: "string", description: "任务标题" },
          description: { type: "string", description: "任务描述" },
          executorId: { type: "string", description: "执行人 ID" },
          endTime: { type: "string", description: "截止日期 yyyy-MM-dd" },
          level: { type: "string", description: "紧急程度: low/medium/high" },
        },
        required: ["subject", "executorId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/task", {
          subject: args.subject,
          description: args.description,
          executorId: args.executorId,
          endTime: args.endTime,
          level: args.level || "medium",
        });
      },
    },
  ];
}
