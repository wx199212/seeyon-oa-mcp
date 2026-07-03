/**
 * 工具注册聚合 - 汇总所有模块的工具定义
 */

import { SeeyonApiClient } from "../api-client.js";
import { registerAffairTools } from "./affairs.js";
import { registerBpmTools } from "./bpm.js";
import { registerOrgTools } from "./org.js";
import { registerMessageTools } from "./message.js";
import { registerEdocTools } from "./edoc.js";
import { registerDocumentTools } from "./document.js";
import { registerFormTools } from "./form.js";
import { registerWorkTools } from "./work.js";
import { registerFileTools } from "./file.js";

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
  handler: (args: Record<string, unknown>) => Promise<{ success: boolean; data?: unknown; error?: string }>;
}

export function registerAllTools(client: SeeyonApiClient): ToolDefinition[] {
  return [
    ...registerAffairTools(client),
    ...registerBpmTools(client),
    ...registerOrgTools(client),
    ...registerMessageTools(client),
    ...registerEdocTools(client),
    ...registerDocumentTools(client),
    ...registerFormTools(client),
    ...registerWorkTools(client),
    ...registerFileTools(client),
  ];
}
