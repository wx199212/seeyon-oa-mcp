/**
 * 文件服务 - 文件上传、下载
 *
 * 使用致远 OA SOAP 上传/下载服务（非 REST API）:
 * - 上传: POST /seeyon/uploadService.do?method=processUploadService (multipart)
 * - 下载: POST /seeyon/services/downloadService (form-urlencoded)
 */

import { SeeyonApiClient } from "../api-client.js";
import * as fs from "fs";

export function registerFileTools(client: SeeyonApiClient) {
  return [
    {
      name: "seeyon_file_upload",
      description: "上传文件到致远 OA 系统。返回文件 ID，可用于后续流程发起时的附件关联。支持文本、图片、PDF、Office 等各种格式。",
      inputSchema: {
        type: "object" as const,
        properties: {
          filePath: {
            type: "string",
            description: "本地文件的绝对路径，如 C:/data/report.pdf",
          },
          fileName: {
            type: "string",
            description: "上传后的文件名（可选，默认使用原文件名）",
          },
          contentType: {
            type: "string",
            description: "文件的 MIME 类型（可选，自动推断）",
          },
        },
        required: ["filePath"],
      },
      handler: async (
        args: Record<string, unknown>
      ): Promise<{ success: boolean; data?: unknown; error?: string }> => {
        const filePath = args.filePath as string;
        const fileName = (args.fileName as string) || undefined;
        const contentType = (args.contentType as string) || undefined;

        // 读取本地文件
        if (!fs.existsSync(filePath)) {
          return { success: false, error: `文件不存在: ${filePath}` };
        }

        try {
          const fileContent = fs.readFileSync(filePath);
          const targetName = fileName || filePath.split(/[\\/]/).pop() || "upload";
          const result = await client.uploadFile(targetName, fileContent, contentType);

          if (!result.success) {
            return result;
          }
          // 返回结构化的上传结果
          return {
            success: true,
            data: {
              fileId: result.fileId,
              fileName: targetName,
              fileSizeBytes: fileContent.length,
              message: `文件 "${targetName}" 上传成功`,
            },
          };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return { success: false, error: `读取文件失败: ${msg}` };
        }
      },
    },

    {
      name: "seeyon_file_upload_text",
      description: "直接将文本内容作为文件上传到致远 OA。无需本地文件，适用于动态生成内容的场景。",
      inputSchema: {
        type: "object" as const,
        properties: {
          content: { type: "string", description: "要上传的文本内容" },
          fileName: { type: "string", description: "保存的文件名，如 report.txt" },
          contentType: {
            type: "string",
            description: "MIME 类型（默认 text/plain）",
          },
        },
        required: ["content", "fileName"],
      },
      handler: async (
        args: Record<string, unknown>
      ): Promise<{ success: boolean; data?: unknown; error?: string }> => {
        const content = args.content as string;
        const fileName = args.fileName as string;
        const contentType = (args.contentType as string) || undefined;

        const result = await client.uploadFile(fileName, content, contentType);
        if (!result.success) return result;

        return {
          success: true,
          data: {
            fileId: result.fileId,
            fileName,
            fileSizeBytes: Buffer.byteLength(content),
            message: `文本文件 "${fileName}" 上传成功`,
          },
        };
      },
    },

    {
      name: "seeyon_file_download",
      description: "从致远 OA 下载指定文件。传入文件 ID（通过上传或流程获取的附件ID），返回文件内容并可选择保存到本地路径。",
      inputSchema: {
        type: "object" as const,
        properties: {
          fileId: { type: "string", description: "OA 中的文件 ID" },
          savePath: {
            type: "string",
            description: "保存到的本地路径（可选，不传则仅返回内容信息）",
          },
        },
        required: ["fileId"],
      },
      handler: async (
        args: Record<string, unknown>
      ): Promise<{ success: boolean; data?: unknown; error?: string }> => {
        const fileId = args.fileId as string;
        const savePath = args.savePath as string | undefined;

        const result = await client.downloadFile(fileId);
        if (!result.success) return result;

        const buffer = result.data!;
        const info: Record<string, unknown> = {
          fileId,
          fileSizeBytes: buffer.length,
          previewText: buffer.slice(0, 500).toString("utf-8").replace(/[^\x20-\x7E\u4e00-\u9fff]/g, ""),
        };

        // 如果指定了保存路径，写入文件
        if (savePath) {
          try {
            fs.writeFileSync(savePath, buffer);
            info["savedTo"] = savePath;
            info["message"] = `文件已下载并保存到 ${savePath}`;
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            return { success: false, error: `保存文件失败: ${msg}` };
          }
        } else {
          info["message"] = `文件下载成功 (${buffer.length} 字节)，未指定 savePath 则未保存到磁盘`;
        }

        return { success: true, data: info };
      },
    },
  ];
}
