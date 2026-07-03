/**
 * 致远OA REST API 认证模块
 * 负责获取和管理 Token，支持自动续期
 */

export interface AuthConfig {
  baseUrl: string;
  userName: string;
  password: string;
  loginName?: string;
}

interface TokenResponse {
  id: string;
  bindingUser?: {
    id: string;
    loginName: string;
    name: string;
    loginAccount: number;
    loginAccountName: string;
    departmentId: number;
    levelId: number;
    postId: number;
    accountId: number;
    [key: string]: unknown;
  };
}

export class SeeyonAuth {
  private baseUrl: string;
  private userName: string;
  private password: string;
  private loginName?: string;
  private token: string | null = null;
  private tokenExpiry: number = 0;
  private bindingUser: TokenResponse["bindingUser"] | null = null;
  // Token 有效期 20 分钟，提前 2 分钟刷新
  private readonly TOKEN_TTL = 18 * 60 * 1000;

  constructor(config: AuthConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.userName = config.userName;
    this.password = config.password;
    this.loginName = config.loginName;
  }

  /**
   * 获取有效的 Token，如果过期则自动续期
   */
  async getToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiry) {
      return this.token;
    }
    return this.refreshToken();
  }

  /**
   * 获取缓存的绑定用户 ID
   */
  getCachedMemberId(): string | null {
    return this.bindingUser?.id ? String(this.bindingUser.id) : null;
  }

  /**
   * 获取缓存的绑定用户登录名
   */
  getCachedLoginName(): string | null {
    return this.bindingUser?.loginName || this.loginName || null;
  }

  /**
   * 获取缓存的绑定用户信息
   */
  getBindingUser(): TokenResponse["bindingUser"] | null {
    return this.bindingUser;
  }

  /**
   * 强制刷新 Token
   */
  async refreshToken(): Promise<string> {
    const url = `${this.baseUrl}/seeyon/rest/token`;

    const body: Record<string, string> = {
      userName: this.userName,
      password: this.password,
    };
    if (this.loginName) {
      body.loginName = this.loginName;
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`致远OA 认证失败 (${response.status}): ${text}`);
    }

    const data: TokenResponse = await response.json();
    if (data.id === "-1" || !data.id) {
      throw new Error("致远OA 认证失败: 用户名或密码错误");
    }

    this.token = data.id;
    this.tokenExpiry = Date.now() + this.TOKEN_TTL;
    this.bindingUser = data.bindingUser || null;
    return this.token;
  }

  /**
   * 获取基础 URL
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }
}
