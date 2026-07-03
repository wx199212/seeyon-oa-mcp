/**
 * 组织模型管理 - 人员、部门、岗位等 (V10 适配)
 * V10 路径格式: /seeyon/rest/{resource}s/{accountId}
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerOrgTools(client: SeeyonApiClient) {
  return [
    {
      name: "seeyon_org_members",
      description: "查询指定单位下的人员信息列表，支持按姓名等条件过滤",
      inputSchema: {
        type: "object" as const,
        properties: {
          name: { type: "string", description: "人员姓名关键词（可选）" },
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const accountId = await client.getAccountId();
        if (!accountId) return { success: false, error: "无法获取单位 ID，请确认 Token 已正确绑定用户" };
        const params: Record<string, string> = {};
        if (args.name) params.name = String(args.name);
        if (args.pageNo) params.pageNo = String(args.pageNo);
        if (args.pageSize) params.pageSize = String(args.pageSize);
        return client.get(`/seeyon/rest/orgMembers/${accountId}`, params);
      },
    },

    {
      name: "seeyon_org_member_detail",
      description: "根据人员 ID 获取人员详细信息",
      inputSchema: {
        type: "object" as const,
        properties: {
          memberId: { type: "string", description: "人员 ID" },
        },
        required: ["memberId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/orgMember/${args.memberId}`);
      },
    },

    {
      name: "seeyon_org_departments",
      description: "查询指定单位下的部门信息列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          name: { type: "string", description: "部门名称关键词（可选）" },
          pageNo: { type: "number", description: "页码" },
          pageSize: { type: "number", description: "每页条数" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const accountId = await client.getAccountId();
        if (!accountId) return { success: false, error: "无法获取单位 ID" };
        const params: Record<string, string> = {};
        if (args.name) params.name = String(args.name);
        if (args.pageNo) params.pageNo = String(args.pageNo);
        if (args.pageSize) params.pageSize = String(args.pageSize);
        return client.get(`/seeyon/rest/orgDepartments/${accountId}`, params);
      },
    },

    {
      name: "seeyon_org_department_detail",
      description: "根据部门 ID 获取部门详细信息",
      inputSchema: {
        type: "object" as const,
        properties: {
          departmentId: { type: "string", description: "部门 ID" },
        },
        required: ["departmentId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/orgDepartment/${args.departmentId}`);
      },
    },

    {
      name: "seeyon_org_posts",
      description: "查询指定单位下的岗位信息列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          name: { type: "string", description: "岗位名称关键词（可选）" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const accountId = await client.getAccountId();
        if (!accountId) return { success: false, error: "无法获取单位 ID" };
        const params: Record<string, string> = {};
        if (args.name) params.name = String(args.name);
        return client.get(`/seeyon/rest/orgPosts/${accountId}`, params);
      },
    },

    {
      name: "seeyon_org_levels",
      description: "获取指定单位的职务级别/职级信息",
      inputSchema: {
        type: "object" as const,
        properties: {},
      },
      handler: async () => {
        const accountId = await client.getAccountId();
        if (!accountId) return { success: false, error: "无法获取单位 ID" };
        return client.get(`/seeyon/rest/orgLevels/${accountId}`);
      },
    },

    {
      name: "seeyon_org_teams",
      description: "查询团队/工作组信息（注：V10 可能不支持此接口）",
      inputSchema: {
        type: "object" as const,
        properties: {
          name: { type: "string", description: "团队名称关键词（可选）" },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const params: Record<string, string> = {};
        if (args.name) params.name = String(args.name);
        return client.get("/seeyon/rest/orgTeam", params);
      },
    },
  ];
}
