/**
 * 文档/公告/新闻/会议服务 (V10 适配)
 * 基于致远开放平台 V10 REST API 文档修正
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerDocumentTools(client: SeeyonApiClient) {
  return [
    // ===== 文档中心 =====
    {
      name: "seeyon_doc_list",
      description: "获取文档中心文档列表（根据文档目录ID查询）",
      inputSchema: {
        type: "object" as const,
        properties: {
          archiveId: { type: "string", description: "文档目录 ID（doc_resources 表 ID，必填）" },
          keyword: { type: "string", description: "搜索关键词（可选）" },
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
        required: ["archiveId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/docs/search", {
          archiveID: args.archiveId,
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
          ...(args.keyword ? { value1: args.keyword } : {}),
        });
      },
    },

    {
      name: "seeyon_doc_detail",
      description: "获取文档详细信息（通过文档ID）",
      inputSchema: {
        type: "object" as const,
        properties: {
          docId: { type: "string", description: "文档 ID" },
        },
        required: ["docId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/doc/${args.docId}`);
      },
    },

    {
      name: "seeyon_doc_create",
      description: "在文档中心创建新文档",
      inputSchema: {
        type: "object" as const,
        properties: {
          folderId: { type: "string", description: "文件夹 ID" },
          title: { type: "string", description: "文档标题" },
          content: { type: "string", description: "文档内容（HTML 格式）" },
          docType: { type: "string", description: "文档类型" },
        },
        required: ["folderId", "title"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/doc", {
          folderId: args.folderId,
          title: args.title,
          content: args.content,
          docType: args.docType,
        });
      },
    },

    // ===== 新闻 =====
    {
      name: "seeyon_news_list",
      description: "获取新闻列表（按登录用户所在单位查询）",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        try {
          const accountId = await client.getAccountId();
          if (!accountId) return { success: false, error: "无法获取单位 ID" };
          // 新闻接口可能返回空列表，包装异常处理
          const raw = await client.get(`/seeyon/rest/news/unit/${accountId}`, {
            pageNo: String(args.pageNo || 1),
            pageSize: String(args.pageSize || 20),
          });
          // 确保 data 不为 null
          if (!raw.success) return raw;
          return { success: true, data: raw.data ?? [] };
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          return { success: false, error: `新闻列表查询失败: ${msg}` };
        }
      },
    },

    {
      name: "seeyon_news_detail",
      description: "获取新闻详情",
      inputSchema: {
        type: "object" as const,
        properties: {
          newsId: { type: "string", description: "新闻 ID" },
        },
        required: ["newsId"],
      },
      handler: async (args: Record<string, unknown>) => {
        // 新闻详情接口使用 POST 方式
        return client.post(`/seeyon/rest/news/${args.newsId}`);
      },
    },

    // ===== 公告 =====
    {
      name: "seeyon_bulletin_list",
      description: "获取公告列表（按登录用户名查询，Since V7.0）",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const loginName = client.getBindingUser()?.loginName;
        if (!loginName) return { success: false, error: "无法获取当前用户登录名" };
        return client.get(`/seeyon/rest/bulletin/user/loginName/${loginName}`, {
          firstNum: String((Number(args.pageNo || 1) - 1) * Number(args.pageSize || 20)),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    // ===== 会议 =====
    {
      name: "seeyon_meeting_list",
      description: "获取会议列表（当前用户的待办/已办会议）",
      inputSchema: {
        type: "object" as const,
        properties: {
          type: {
            type: "string",
            description: "查询类型: pending=待办, done=已办(默认)",
            enum: ["pending", "done"],
          },
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const memberId = await client.getMemberId();
        if (!memberId) return { success: false, error: "无法获取当前用户 memberId" };
        const meetingType = (args.type as string) || "done";
        // V10 会议使用 POST 查询
        return client.post(`/seeyon/rest/meeting/${meetingType}`, {
          memberId,
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },

    {
      name: "seeyon_meeting_create",
      description: "创建新会议",
      inputSchema: {
        type: "object" as const,
        properties: {
          subject: { type: "string", description: "会议主题" },
          startTime: { type: "string", description: "开始时间，格式: yyyy-MM-dd HH:mm:ss" },
          endTime: { type: "string", description: "结束时间，格式: yyyy-MM-dd HH:mm:ss" },
          roomId: { type: "string", description: "会议室 ID" },
          attendees: { type: "array", items: { type: "string" }, description: "参会人员 ID 列表" },
          content: { type: "string", description: "会议内容/描述" },
        },
        required: ["subject", "startTime", "endTime"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/meeting", {
          subject: args.subject,
          startTime: args.startTime,
          endTime: args.endTime,
          roomId: args.roomId,
          attendees: args.attendees,
          content: args.content,
        });
      },
    },

    // ===== 统一待办 =====
    {
      name: "seeyon_unified_todo_pending",
      description: "获取统一待办列表（V10 可能不支持此接口，请使用 affairs 或 edoc 系列）",
      inputSchema: {
        type: "object" as const,
        properties: {
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/unifiedTodo/pending", {
          pageNo: String(args.pageNo || 1),
          pageSize: String(args.pageSize || 20),
        });
      },
    },
  ];
}
