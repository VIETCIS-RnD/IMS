import { Instance, SnapshotOut, types, flow } from "mobx-state-tree"
import { AuthApi, LoginRequest, RegisterRequest, ChangePasswordRequest } from "../services/api/authApi"
import { saveTokens, clearTokens } from "../api/globalFetcher"


// Model user
export const UserModel = types.model("User", {
  id: types.identifierNumber,
  username: types.string,
  full_name: types.string,
  email: types.maybeNull(types.string),
  phone: types.maybeNull(types.string),
  tenant_id: types.maybeNull(types.number),
  created_at: types.maybeNull(types.string),
  updated_at: types.maybeNull(types.string),
  is_active: types.union(types.boolean, types.number), // API trả 1, 0 → cho phép cả 2
  roles: types.optional(types.array(types.string), []),
  permissions: types.optional(types.frozen(), {}), // Dữ liệu phức tạp → giữ nguyên JSON
})

export const AuthenticationStoreModel = types
  .model("AuthenticationStore")
  .props({
    authToken: types.maybe(types.string),
    authUsername: "",
    authPassword: "",
    tenantCode: "",
    user: types.maybe(UserModel),
    isLoading: false,
    error: types.maybe(types.string),
  })
  .views((store) => ({
    get isAuthenticated() {
      return !!store.authToken && !!store.user
    },
    get validationError() {
      if (store.authUsername.length === 0) return "Tên đăng nhập không được để trống"
      if (store.authUsername.length < 3) return "Tên đăng nhập phải có ít nhất 3 ký tự"
      if (store.authPassword.length === 0) return "Mật khẩu không được để trống"
      if (store.authPassword.length < 6) return "Mật khẩu phải có ít nhất 6 ký tự"
      if (store.tenantCode.length === 0) return "Mã tenant không được để trống"
      return ""
    },
    get hasPermission() {
      return (module: string, action: string) => {
        if (!store.user?.permissions) return false
        return store.user.permissions.includes(`${module}.${action}`)
      }
    },
    get isAdmin() {
      return store.user?.roles?.includes("admin") || store.user?.roles?.includes("root")
    },
  }))
  .actions((store) => ({
    setAuthToken(value?: string) {
      store.authToken = value
    },
    setAuthUsername(value: string) {
      store.authUsername = value.replace(/ /g, "")
    },
    setAuthPassword(value: string) {
      store.authPassword = value
    },
    setTenantCode(value: string) {
      store.tenantCode = value
    },
    setUser(user: any) {
      store.user = user
    },
    setLoading(loading: boolean) {
      store.isLoading = loading
    },
    setError(error?: string) {
      store.error = error
    },
    clearError() {
      store.error = undefined
    },

    // ✅ LOGIN (flow)
    login: flow(function* (authApi: AuthApi) {
      store.isLoading = true
      store.error = undefined

      try {
        console.log("Logging in with:", {
          username: store.authUsername,
          tenant_code: store.tenantCode,
        });

        const credentials: LoginRequest = {
          username: store.authUsername,
          password: store.authPassword,
          tenant_code: store.tenantCode,
        }

        const result = yield authApi.login(credentials)

        if (result.kind === "ok") {
          // Lưu token vào store
          store.authToken = result.data.access_token
          store.user = result.data.user as any
          
          // Lưu token vào AsyncStorage
          yield saveTokens(result.data.access_token, result.data.refresh_token || '')
          return { success: true }
        } else {
          store.error = "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin."
          return { success: false, error: store.error }
        }
        
      } catch (error) {
        console.log(error)
        store.error = "Lỗi kết nối. Vui lòng thử lại."
        return { success: false, error: store.error }
      } finally {
        store.isLoading = false
      }
    }),

    // ✅ REGISTER (flow)
    register: flow(function* (authApi: AuthApi) {
      store.isLoading = true
      store.error = undefined

      try {
        const userData: RegisterRequest = {
          username: store.authUsername,
          email: store.authUsername + "@example.com",
          password: store.authPassword,
          full_name: store.authUsername,
          tenant_code: store.tenantCode,
        }

        const result = yield authApi.register(userData)

        if (result.kind === "ok") {
          store.authToken = result.data.access_token
          store.user = result.data.user as any
          return { success: true }
        } else {
          store.error = "Đăng ký thất bại. Vui lòng thử lại."
          return { success: false, error: store.error }
        }
      } catch (error) {
        store.error = "Lỗi kết nối. Vui lòng thử lại."
        return { success: false, error: store.error }
      } finally {
        store.isLoading = false
      }
    }),

    // ✅ REFRESH TOKEN (flow)
    refreshToken: flow(function* (authApi: AuthApi) {
      try {
        const result = yield authApi.refreshToken()

        if (result.kind === "ok") {
          store.authToken = result.data.access_token
          store.user = result.data.user as any
          return { success: true }
        } else {
          store.authToken = undefined
          store.user = undefined
          return { success: false }
        }
      } catch (error) {
        store.authToken = undefined
        store.user = undefined
        return { success: false }
      } finally {
        store.isLoading = false
      }
    }),

    // ✅ LOGOUT (flow)
    logout: flow(function* (authApi: AuthApi) {
      try {
        yield authApi.logout()
      } catch (error) {
        console.log("Logout error:", error)
      } finally {
        store.authToken = undefined
        store.user = undefined
        store.authUsername = ""
        store.authPassword = ""
        store.error = undefined
        store.isLoading = false
      }
    }),

    // ✅ CHANGE PASSWORD (flow)
    changePassword: flow(function* (authApi: AuthApi, passwordData: ChangePasswordRequest) {
      if (!store.authToken) return { success: false, error: "Chưa đăng nhập" }

      store.isLoading = true
      store.error = undefined

      try {
        const result = yield authApi.changePassword(passwordData, store.authToken)

        if (result.kind === "ok") {
          return { success: true }
        } else {
          store.error = "Đổi mật khẩu thất bại. Vui lòng thử lại."
          return { success: false, error: store.error }
        }
      } catch (error) {
        store.error = "Lỗi kết nối. Vui lòng thử lại."
        return { success: false, error: store.error }
      } finally {
        store.isLoading = false
      }
    }),
  }))

export interface AuthenticationStore extends Instance<typeof AuthenticationStoreModel> {}
export interface AuthenticationStoreSnapshot extends SnapshotOut<typeof AuthenticationStoreModel> {}
