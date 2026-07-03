/**
 * 消息服务 - 发送消息通知
 */

import { SeeyonApiClient } from "../api-client.js";

export function registerMessageTools(client: SeeyonApiClient) {
  return [
    {
      name: "seeyon_message_send",
      description: "向指定人员发送消息通知（支持站内信、短信、邮件等渠道）",
      inputSchema: {
        type: "object" as const,
        properties: {
          receiverIds: { type: "array", items: { type: "string" }, description: "接收人员 ID 列表" },
          title: { type: "string", description: "消息标题" },
          content: { type: "string", description: "消息内容（支持 HTML）" },
          messageType: { type: "string", description: "消息类型: inner=站内信, sms=短信, email=邮件, all=全部", enum: ["inner", "sms", "email", "all"] },
          senderId: { type: "string", description: "发送人 ID（可选）" },
          linkUrl: { type: "string", description: "消息链接 URL（可选）" },
        },
        required: ["receiverIds", "title", "content"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/message/send", {
          receiverIds: args.receiverIds,
          title: args.title,
          content: args.content,
          messageType: args.messageType || "inner",
          senderId: args.senderId,
          linkUrl: args.linkUrl,
        });
      },
    },

    {
      name: "seeyon_message_send_to_department",
      description: "向指定部门的全体人员发送消息通知",
      inputSchema: {
        type: "object" as const,
        properties: {
          departmentId: { type: "string", description: "部门 ID" },
          title: { type: "string", description: "消息标题" },
          content: { type: "string", description: "消息内容（支持 HTML）" },
          messageType: { type: "string", description: "消息类型: inner=站内信, sms=短信, email=邮件, all=全部" },
        },
        required: ["departmentId", "title", "content"],
      },
      handler: async (args: Record<string, unknown>) => {
        return client.post("/seeyon/rest/message/sendToDepartment", {
          departmentId: args.departmentId,
          title: args.title,
          content: args.content,
          messageType: args.messageType || "inner",
        });
      },
    },
  ];
}
