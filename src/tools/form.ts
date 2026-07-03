/**
 * CAP4 表单应用 & 模板服务（适配 V10.0 SP1）
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerFormTools(client: SeeyonApiClient) {
  return [
    {
      name: "seeyon_form_get_data",
      description: "根据 SummaryID 或 AffairID 获取表单数据",
      inputSchema: {
        type: "object" as const,
        properties: {
          id: { type: "string", description: "SummaryID 或 AffairID" },
        },
        required: ["id"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/form/getformdata/${args.id}`);
      },
    },

    {
      name: "seeyon_form_export",
      description: "获取指定表单的 HTML 信息（仅支持 CAP3 表单）",
      inputSchema: {
        type: "object" as const,
        properties: {
          affairId: { type: "string", description: "事项 ID" },
          memberId: { type: "string", description: "人员 ID" },
        },
        required: ["affairId", "memberId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/form/export/${args.affairId}/${args.memberId}`);
      },
    },

    {
      name: "seeyon_form_template_list",
      description: "获取人员有权限调用的协同及表单模板 ID 列表。moduleType: 0=协同模板, 1=表单模板, 2=其他模板",
      inputSchema: {
        type: "object" as const,
        properties: {
          loginName: { type: "string", description: "登录名（默认使用当前绑定的用户）" },
          moduleType: { type: "number", description: "模块类型: 0=协同, 1=表单, 2=其他（默认 0）", enum: [0, 1, 2] },
        },
      },
      handler: async (args: Record<string, unknown>) => {
        const login = (args.loginName as string) || "王鑫";
        const mt = (args.moduleType as number) ?? 0;
        return client.get(`/seeyon/rest/template/templateidlist/${encodeURIComponent(login)}/${mt}`);
      },
    },

    {
      name: "seeyon_form_template_xml",
      description: "获取表单模板的 XML 信息",
      inputSchema: {
        type: "object" as const,
        properties: {
          templateCode: { type: "string", description: "表单模板编号" },
        },
        required: ["templateCode"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/flow/FromTemplate/${args.templateCode}`);
      },
    },

    {
      name: "seeyon_form_template_xml_v2",
      description: "获取表单模板的 XML 2.0 格式信息",
      inputSchema: {
        type: "object" as const,
        properties: {
          templateCode: { type: "string", description: "表单模板编号" },
        },
        required: ["templateCode"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/flow/fromtemplatexml/${args.templateCode}`);
      },
    },

    {
      name: "seeyon_coll_attachments",
      description: "获取指定协同的附件列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          summaryId: { type: "string", description: "协同/流程 ID" },
          affairId: { type: "string", description: "事项 ID" },
          attType: { type: "string", description: "附件类型" },
        },
        required: ["summaryId", "affairId"],
      },
      handler: async (args: Record<string, unknown>) => {
        const attType = args.attType || "0";
        return client.get(`/seeyon/rest/coll/attachments/${args.summaryId}/${args.affairId}/${attType}`);
      },
    },
  ];
}
