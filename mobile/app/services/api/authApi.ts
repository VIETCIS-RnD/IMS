import { ApiResponse, ApisauceInstance } from "apisauce"
import { GeneralApiProblem, getGeneralApiProblem } from "./apiProblem"

export interface LoginRequest {
  username: string
  password: string
  tenant_code: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: {
    id: number
    username: string
    email: string
    full_name: string
    roles: string[]
    permissions: string[]
    tenant_id: number
  }
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
  full_name: string
  tenant_code: string
}

export interface RefreshResponse {
  access_token: string
  user: {
    id: number
    username: string
    email: string
    full_name: string
    roles: string[]
    permissions: string[]
    tenant_id: number
  }
}

export interface ChangePasswordRequest {
  current_password: string
  new_password: string
}

export class AuthApi {
  apisauce: ApisauceInstance

  constructor(apisauce: ApisauceInstance) {
    this.apisauce = apisauce
  }

  /**
   * Login with username and password
   */
  async login(credentials: LoginRequest): Promise<{ kind: "ok"; data: LoginResponse } | GeneralApiProblem> {
    const response: ApiResponse<LoginResponse> = await this.apisauce.post("/api/auth/login", credentials)

    if (!response.ok) {
      const problem = getGeneralApiProblem(response)
      if (problem) return problem
    }

    if (!response.data) {
      return { kind: "bad-data" }
    }

    return { kind: "ok", data: response.data }
  }

  /**
   * Register new user
   */
  async register(userData: RegisterRequest): Promise<{ kind: "ok"; data: LoginResponse } | GeneralApiProblem> {
    const response: ApiResponse<LoginResponse> = await this.apisauce.post("/api/auth/register", userData)

    if (!response.ok) {
      const problem = getGeneralApiProblem(response)
      if (problem) return problem
    }

    if (!response.data) {
      return { kind: "bad-data" }
    }

    return { kind: "ok", data: response.data }
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<{ kind: "ok"; data: RefreshResponse } | GeneralApiProblem> {
    const response: ApiResponse<RefreshResponse> = await this.apisauce.post("/api/auth/refresh")

    if (!response.ok) {
      const problem = getGeneralApiProblem(response)
      if (problem) return problem
    }

    if (!response.data) {
      return { kind: "bad-data" }
    }

    return { kind: "ok", data: response.data }
  }

  /**
   * Logout user
   */
  async logout(): Promise<{ kind: "ok" } | GeneralApiProblem> {
    const response: ApiResponse<null> = await this.apisauce.post("/api/auth/logout")

    if (!response.ok) {
      const problem = getGeneralApiProblem(response)
      if (problem) return problem
    }

    return { kind: "ok" }
  }

  /**
   * Change password
   */
  async changePassword(
    passwordData: ChangePasswordRequest,
    accessToken: string,
  ): Promise<{ kind: "ok" } | GeneralApiProblem> {
    const response: ApiResponse<null> = await this.apisauce.put(
      "/api/auth/change-password",
      passwordData,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    )

    if (!response.ok) {
      const problem = getGeneralApiProblem(response)
      if (problem) return problem
    }

    return { kind: "ok" }
  }

  /**
   * Get current user profile
   */
  async getProfile(accessToken: string): Promise<{ kind: "ok"; data: LoginResponse["user"] } | GeneralApiProblem> {
    const response: ApiResponse<LoginResponse["user"]> = await this.apisauce.get("/api/users/me", {}, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    if (!response.ok) {
      const problem = getGeneralApiProblem(response)
      if (problem) return problem
    }

    if (!response.data) {
      return { kind: "bad-data" }
    }

    return { kind: "ok", data: response.data }
  }
}
