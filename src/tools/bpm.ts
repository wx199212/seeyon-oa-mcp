/**
 * BPM 流程服务 - 发起流程、处理流程、流程状态查询
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerBpmTools(client: SeeyonApiClient) {
  return [
    {
      name: "seeyon_bpm_start_process",
      description: `发起新的 CAP4 表单流程（V10 官方 REST API）。

**正确请求格式（重要！）：**
请求体必须按以下嵌套结构组织：
\`\`\`json
{
  "appName": "collaboration",
  "data": {
    "templateCode": "ZNSP",
    "draft": "0",          // "0"=立即发送, "1"=保存草稿
    "subject": "流程标题",
    "data": {              // ★ 表单业务数据在 data.data 下
      "formmain_1393": {   // ★ 主表名，键为字段**显示名称**
        "申请人": "张三",   // 文本字段直接填字符串
        "文件类型": 1,     // 枚举/下拉字段填数字选项ID
        "附件": "1",       // ★ 附件控件固定填 "1"（标志位）
        "上传附件1": "subRef" // ★ CAP4附件关联：必须与 formContentAtt.subReference 匹配
      }
    },
    "formContentAtt": [    // ★ CAP4附件映射（Since V8.0）
      { "subReference": subRef, "fileUrl": fileId数字, "sort": 1 }
    ]
  }
}
\`\`\`

**附件上传流程：**
1. 先调用文件上传：POST /seeyon/rest/attachment?firstSave=true（form-data field="file"）
2. 获取响应中 atts[0].fileUrl 作为附件ID
3. 填入 formContentAtt 的 fileUrl

**关键字段规则：**
- 表单数据 key = 字段**显示名**（如"申请人"），不是系统名 field0001
- 枚举/下拉字段值 = 数字选项ID
- 附件控件 formData["附件"] = "1"（标志位）
- ★ formData["上传附件1"] 必须与 formContentAtt[].subReference 值一致（建立映射）
- ★ formContentAtt.fileUrl = REST上传返回的 fileUrl（Long型数字，可为负数）
- 成功响应 code=0，返回 processId/affairId/summaryId/workitems`,
      inputSchema: {
        type: "object" as const,
        properties: {
          templateCode: { type: "string", description: "流程模板编号（如 ZNSP）" },
          subject: { type: "string", description: "流程标题" },
          draft: { type: "string", description: "发送模式: \"0\"=立即发送(默认), \"1\"=保存草稿" },
          formMainName: { type: "string", description: "主表名，如 formmain_1393（默认自动推断）" },
          formData: { type: "object", description: '表单字段键值对。键=字段显示名("申请人"), 值=内容。枚举用数字ID。附件字段填"1"（由工具自动处理）' },
          attachmentFileIds: { type: "array", items: { type: "number" }, description: 'CAP4附件fileId列表（数字类型）。每个元素对应一个已上传文件的ID' },
        },
        required: ["templateCode"],
      },
      handler: async (args: Record<string, unknown>) => {
        // V10 官方 REST API 格式
        // 参考: https://open.seeyoncloud.com/seeyonapi/728/734.html
        // 成功返回 code=0, data 中包含 processId/affairId/summaryId/workitems
        const body: Record<string, unknown> = {
          appName: "collaboration",
          data: {
            templateCode: args.templateCode,
            draft: args.draft || "0",
            subject: args.subject || "MCP发起的流程",
          },
        };

        // 构建表单数据
        const formData: Record<string, unknown> = { ...((args.formData as Record<string, unknown>) || {}) };

        // CAP4 附件处理
        // ★ formData["附件"] = "1"（标志位）
        // ★ formData["上传附件1"] = subRef（与 formContentAtt.subReference 匹配建立映射）
        // ★ formContentAtt 替代 thirdAttachments（CAP4 Since V8.0）
        const attachmentFileIds = args.attachmentFileIds as number[] | undefined;
        if (attachmentFileIds && Array.isArray(attachmentFileIds) && attachmentFileIds.length > 0) {
          // 附件标志位
          formData["附件"] = "1";
          // 生成唯一 subReference，同时填入 formData 和 formContentAtt
          const subReference = Date.now() * 1000 + Math.floor(Math.random() * 1000);
          formData["上传附件1"] = String(subReference);

          (body.data as Record<string, unknown>).formContentAtt =
            attachmentFileIds.map((fileId, idx) => ({
              subReference,
              fileUrl: fileId,
              sort: idx + 1,
            }));
        }

        // 表单业务数据 → 放入 data.data.{formMainName}
        if (Object.keys(formData).length > 0) {
          const mainName = (args.formMainName as string) || "formmain_1393";
          (body.data as Record<string, unknown>).data = {
            [mainName]: formData,
          };
        }

        return client.post("/seeyon/rest/bpm/process/start", body);
      },
    },

    {
      name: "seeyon_bpm_finish_workitem",
      description: "处理流程工作项（提交审批/暂存），即对流程节点进行审批操作",
      inputSchema: {
        type: "object" as const,
        properties: {
          workItemId: { type: "string", description: "工作项 ID" },
          action: { type: "string", description: "处理动作: submit=提交, save=暂存, reject=驳回", enum: ["submit", "save", "reject"] },
          opinion: { type: "string", description: "审批意见" },
        },
        required: ["workItemId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/bpm/workitem/finish", {
          workItemId: args.workItemId,
          action: args.action || "submit",
          opinion: args.opinion || "",
        });
      },
    },

    {
      name: "seeyon_bpm_flow_state",
      description: "根据流程 ID 获取流程的当前状态",
      inputSchema: {
        type: "object" as const,
        properties: {
          flowId: { type: "string", description: "流程 ID" },
        },
        required: ["flowId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/flow/state/${args.flowId}`);
      },
    },

    {
      name: "seeyon_bpm_flow_data",
      description: "获取指定流程的正文数据",
      inputSchema: {
        type: "object" as const,
        properties: {
          flowId: { type: "string", description: "流程 ID" },
        },
        required: ["flowId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/flow/data/${args.flowId}`);
      },
    },

    {
      name: "seeyon_bpm_flow_diagram",
      description: "获取流程的流程图（返回图片 URL 或 base64）",
      inputSchema: {
        type: "object" as const,
        properties: {
          processId: { type: "string", description: "流程实例 ID" },
        },
        required: ["processId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get("/seeyon/rest/bpm/process/diagramImg", {
          processId: String(args.processId),
        });
      },
    },

    {
      name: "seeyon_bpm_stop_process",
      description: "终止指定的协同流程",
      inputSchema: {
        type: "object" as const,
        properties: {
          affairId: { type: "string", description: "事项 ID" },
          reason: { type: "string", description: "终止原因" },
        },
        required: ["affairId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/affair/stop", {
          affairId: args.affairId,
          reason: args.reason,
        });
      },
    },

    {
      name: "seeyon_bpm_cancel_process",
      description: "撤销已发起的协同流程",
      inputSchema: {
        type: "object" as const,
        properties: {
          processId: { type: "string", description: "流程 ID" },
        },
        required: ["processId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/bpm/process/repeal", {
          processId: args.processId,
        });
      },
    },

    {
      name: "seeyon_bpm_takeback",
      description: "取回已提交的协同流程",
      inputSchema: {
        type: "object" as const,
        properties: {
          workItemId: { type: "string", description: "工作项 ID" },
        },
        required: ["workItemId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/bpm/workitem/takeback", {
          workItemId: args.workItemId,
        });
      },
    },

    {
      name: "seeyon_bpm_stepback",
      description: "回退协同流程到上一节点",
      inputSchema: {
        type: "object" as const,
        properties: {
          workItemId: { type: "string", description: "工作项 ID" },
          opinion: { type: "string", description: "回退意见" },
        },
        required: ["workItemId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/bpm/workitem/stepBack", {
          workItemId: args.workItemId,
          opinion: args.opinion,
        });
      },
    },

    {
      name: "seeyon_bpm_add_node",
      description: "流程加签（当前会签/知会/多级会签）",
      inputSchema: {
        type: "object" as const,
        properties: {
          processId: { type: "string", description: "流程 ID" },
          userIds: { type: "array", items: { type: "string" }, description: "加签人员 ID 列表" },
          addType: { type: "string", description: "加签类型: countersign=会签, inform=知会, multiCountersign=多级会签" },
        },
        required: ["processId", "userIds"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/bpm/process/addNode", {
          processId: args.processId,
          userIds: args.userIds,
          addType: args.addType || "countersign",
        });
      },
    },

    {
      name: "seeyon_bpm_replace_item",
      description: "转办 - 将当前事项转交给其他人处理",
      inputSchema: {
        type: "object" as const,
        properties: {
          processId: { type: "string", description: "流程 ID" },
          targetUserId: { type: "string", description: "目标人员 ID" },
          opinion: { type: "string", description: "转办意见" },
        },
        required: ["processId", "targetUserId"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/bpm/process/replaceItem", {
          processId: args.processId,
          targetUserId: args.targetUserId,
          opinion: args.opinion,
        });
      },
    },

    {
      name: "seeyon_bpm_finished_flows",
      description: "获取指定表单模板已结束的流程列表",
      inputSchema: {
        type: "object" as const,
        properties: {
          templateCode: { type: "string", description: "表单模板编号" },
          startTime: { type: "string", description: "开始时间，格式: yyyy-MM-dd" },
          endTime: { type: "string", description: "结束时间，格式: yyyy-MM-dd" },
        },
        required: ["templateCode", "startTime", "endTime"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.get(`/seeyon/rest/flow/FromFinish/${args.templateCode}/${args.startTime}/${args.endTime}`);
      },
    },
  ];
}
