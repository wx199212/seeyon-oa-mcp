/**
 * 致远OA API 客户端 - V10 适配版
 * 基于 REST API 封装，支持 Token 自动管理和错误重试
 */

export interface ApiResponse<T = unknown> {
  code: number;
  success?: boolean;
  data?: T;
  message?: string;
}

export interface AuthToken {
  id: string;
  expiresAt: number;
  bindingUser?: {
    id: string;
    name: string;
    loginName: string;
    accountId: number;
  };
}

export class SeeyonApiClient {
  private baseUrl: string;
  private username: string;
  private password: string;
  private loginName: string;
  private token: string | null = null;
  private tokenExpiresAt = 0;
  private bindingUser: AuthToken["bindingUser"] | null = null;

  // Token 有效期：20 分钟（致远默认），提前 2 分钟刷新
  private static readonly TOKEN_REFRESH_BUFFER = 120_000;
  private static readonly TOKEN_DEFAULT_TTL = 20 * 60 * 1000;

  constructor(
    baseUrl: string,
    username: string,
    password: string,
    loginName = ""
  ) {
    // 确保 base URL 不带尾部斜杠
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.username = username;
    this.password = password;
    this.loginName = loginName;
  }

  /** 获取当前绑定的用户信息 */
  getBindingUser() {
    return this.bindingUser;
  }

  /** 获取当前用户的 accountId（单位ID） */
  async getAccountId(): Promise<string | null> {
    await this.ensureToken();
    return this.bindingUser?.accountId ? String(this.bindingUser.accountId) : null;
  }

  /** 获取当前绑定的 memberId（人员ID） */
  async getMemberId(): Promise<string | null> {
    await this.ensureToken();
    return this.bindingUser?.id ?? null;
  }

  /** 获取当前 Token（供外部使用） */
  getCurrentToken() {
    return this.token;
  }

  /**
   * 认证获取 Token
   * POST /seeyon/rest/token
   * Body: { userName, password, loginName? }
   */
  async authenticate(): Promise<AuthToken> {
    const url = `${this.baseUrl}/seeyon/rest/token`;
    const body: Record<string, string> = {
      userName: this.username,
      password: this.password,
    };
    if (this.loginName) {
      body.loginName = this.loginName;
    }

    const resp = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`认证失败 (${resp.status}): ${text}`);
    }

    const data = await resp.json();

    if (!data.id) {
      throw new Error(`认证失败: 未返回 Token，响应: ${JSON.stringify(data)}`);
    }

    this.token = data.id;
    this.tokenExpiresAt = Date.now() + SeeyonApiClient.TOKEN_DEFAULT_TTL;
    this.bindingUser = data.bindingUser
      ? {
          id: String(data.bindingUser.id),
          name: data.bindingUser.name,
          loginName: data.bindingUser.loginName,
          accountId: data.bindingUser.accountId,
        }
      : undefined;

    return {
      id: data.id,
      expiresAt: this.tokenExpiresAt,
      bindingUser: this.bindingUser,
    };
  }

  /** 确保持有有效 Token，过期自动刷新 */
  async ensureToken(): Promise<string> {
    if (
      this.token &&
      Date.now() < this.tokenExpiresAt - SeeyonApiClient.TOKEN_REFRESH_BUFFER
    ) {
      return this.token;
    }
    const auth = await this.authenticate();
    return auth.id;
  }

  /**
   * 发送 GET 请求
   * @param path API 路径，如 /seeyon/rest/xxx（不需要前导斜杠也行）
   * @param params URL 查询参数（不含 token，自动附加）
   */
  async get<T = unknown>(
    path: string,
    params: Record<string, string> = {}
  ): Promise<{ success: boolean; data?: T; error?: string }> {
    const token = await this.ensureToken();
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;

    // 构建查询字符串：先加用户参数，最后加 token
    const searchParams = new URLSearchParams(params);
    searchParams.set("token", token);
    const queryString = searchParams.toString();
    const url = `${this.baseUrl}${normalizedPath}${queryString ? `?${queryString}` : ""}`;

    let resp: Response;
    try {
      resp = await fetch(url, {
        method: "GET",
        headers: {
          token: token,
          Accept: "application/json",
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: `网络请求失败: ${msg}` };
    }

    return await this.handleResponse<T>(resp, async () => {
      // 重试：刷新 Token 再请求一次
      const newAuth = await this.authenticate();
      const retryParams = new URLSearchParams(params);
      retryParams.set("token", newAuth.id);
      const retryUrl = `${this.baseUrl}${normalizedPath}?${retryParams.toString()}`;
      const retryResp = await fetch(retryUrl, {
        method: "GET",
        headers: { token: newAuth.id, Accept: "application/json" },
      });
      return this.handleResponse<T>(retryResp);
    });
  }

  /**
   * 发送 POST 请求
   * @param path API 路径
   * @param body 请求体对象（自动 JSON 序列化）
   */
  async post<T = unknown>(
    path: string,
    body: Record<string, unknown> = {}
  ): Promise<{ success: boolean; data?: T; error?: string }> {
    const token = await this.ensureToken();
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}?token=${encodeURIComponent(token)}`;

    let resp: Response;
    try {
      resp = await fetch(url, {
        method: "POST",
        headers: {
          token: token,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: `网络请求失败: ${msg}` };
    }

    return await this.handleResponse<T>(resp, async () => {
      const newAuth = await this.authenticate();
      const retryUrl = `${this.baseUrl}${normalizedPath}?token=${encodeURIComponent(newAuth.id)}`;
      const retryResp = await fetch(retryUrl, {
        method: "POST",
        headers: { token: newAuth.id, Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return this.handleResponse<T>(retryResp);
    });
  }

  /**
   * 文件上传（multipart/form-data）
   * V10 REST API: POST /seeyon/rest/attachment?token=&firstSave=true
   *   不加 firstSave=true 参数，附件不会被保存到数据库！
   *
   * @param fileName 上传文件名
   * @param fileContent 文件内容（Buffer 或 string）
   * @param contentType 文件的 MIME 类型（默认自动推断）
   * @returns 成功返回 fileUrl，失败返回错误信息
   */
  async uploadFile(
    fileName: string,
    fileContent: Buffer | string,
    contentType?: string
  ): Promise<{ success: boolean; fileId?: string; error?: string }> {
    const token = await this.ensureToken();
    const boundary = `----WorkBuddyUpload${Date.now()}`;
    const contentBuffer =
      typeof fileContent === "string"
        ? Buffer.from(fileContent, "utf-8")
        : fileContent;

    // 构建 multipart body（form-data field name = "file"）
    const parts: Buffer[] = [];
    const header = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="file"; filename="${fileName}"`,
      `Content-Type: ${contentType || this.guessContentType(fileName)}`,
      "",
      ""].join("\r\n");
    parts.push(Buffer.from(header, "utf-8"));
    parts.push(contentBuffer);
    parts.push(Buffer.from(`\r\n--${boundary}--\r\n`, "utf-8"));

    const body = Buffer.concat(parts);
    // ★ 关键: firstSave=true — 不加此参数附件不存数据库!
    const url = `${this.baseUrl}/seeyon/rest/attachment?token=${encodeURIComponent(token)}&firstSave=true`;

    let resp: Response;
    try {
      resp = await fetch(url, {
        method: "POST",
        headers: {
          token,
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
        },
        body,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: `上传请求失败: ${msg}` };
    }

    const text = (await resp.text().catch(() => "")).trim();
    if (!text || text.includes("<!DOCTYPE") || text.includes("<html")) {
      return { success: false, error: `上传失败 [HTTP ${resp.status}]` };
    }

    // 解析响应: { "atts": [{ "fileUrl": "-123...", "filename": "..." }] }
    try {
      const json = JSON.parse(text);
      if (json.atts && Array.isArray(json.atts) && json.atts.length > 0) {
        const fileUrl = json.atts[0].fileUrl;
        if (fileUrl) {
          return { success: true, fileId: String(fileUrl) };
        }
      }
      return { success: false, error: `响应缺少 atts[0].fileUrl: ${text.substring(0, 200)}` };
    } catch {
      return { success: false, error: `响应不是有效JSON: ${text.substring(0, 200)}` };
    }
  }

  /**
   * 文件下载
   * 使用致远 OA SOAP 下载服务: /seeyon/services/downloadService
   *
   * @param fileId 文件 ID（通过上传接口获取的返回值）
   * @returns 成功返回文件内容 Buffer，失败返回错误信息
   */
  async downloadFile(
    fileId: string
  ): Promise<{ success: boolean; data?: Buffer; error?: string }> {
    const token = await this.ensureToken();
    const url = `${this.baseUrl}/seeyon/services/downloadService`;
    const bodyStr = `fileId=${encodeURIComponent(fileId)}&token=${encodeURIComponent(token)}`;

    let resp: Response;
    try {
      resp = await fetch(url, {
        method: "POST",
        headers: {
          token,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: bodyStr,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: `下载请求失败: ${msg}` };
    }

    if (!resp.ok && resp.status !== 200) {
      return { success: false, error: `下载失败 [HTTP ${resp.status}]` };
    }

    const buffer = Buffer.from(await resp.arrayBuffer());
    if (buffer.length === 0) {
      return { success: false, error: `下载内容为空` };
    }
    return { success: true, data: buffer };
  }

  /** 根据 URL 推断 Content-Type */
  private guessContentType(fileName: string): string {
    const ext = fileName.split(".").pop()?.toLowerCase() || "";
    const map: Record<string, string> = {
      txt: "text/plain",
      pdf: "application/pdf",
      doc: "application/msword",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xls: "application/vnd.ms-excel",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      json: "application/json",
      xml: "text/xml",
      html: "text/html",
      zip: "application/zip",
    };
    return map[ext] || "application/octet-stream";
  }

  /** 统一处理响应 */
  private async handleResponse<T>(
    resp: Response,
    retryFn?: () => Promise<{ success: boolean; data?: T; error?: string }>
  ): Promise<{ success: boolean; data?: T; error?: string }> {
    const text = await resp.text().catch(() => "");

    // HTML 响应通常表示路径不存在或服务异常
    if (text.includes("<!DOCTYPE") || text.includes("<html")) {
      return {
        success: false,
        error: `API 返回异常页面 [HTTP ${resp.status}]，该接口可能在当前 OA 版本中不可用`,
      };
    }

    // 解析 JSON（handle null / empty response）
    if (!text || text === "null") {
      return { success: true, data: null as unknown as T };
    }

    let json: ApiResponse<T>;
    try {
      json = JSON.parse(text);
    } catch {
      return {
        success: false,
        error: `无法解析响应 JSON [HTTP ${resp.status}]: ${text.substring(0, 200)}`,
      };
    }

    // 401 未授权 -> 尝试重试
    if (resp.status === 401 && retryFn) {
      return retryFn();
    }

    // 判断业务成功
    if (json && (json.code === 0 || json.success === true || resp.status === 200)) {
      return { success: true, data: (json.data ?? json) as T };
    }

    // 业务失败
    return {
      success: false,
      error: json?.message || `请求失败 [HTTP ${resp.status}, code=${json?.code ?? "unknown"}]`,
    };
  }
}
