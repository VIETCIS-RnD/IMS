import { observer } from "mobx-react-lite"
import { ComponentType, FC, useEffect, useMemo, useRef, useState } from "react"
// eslint-disable-next-line no-restricted-imports
import { TextInput, TextStyle, ViewStyle, Alert } from "react-native"
import {
  Button,
  PressableIcon,
  Screen,
  Text,
  TextField,
  TextFieldAccessoryProps,
} from "../components"
import { useStores } from "../models"
import { AppStackScreenProps } from "../navigators"
import type { ThemedStyle } from "@/theme"
import { useAppTheme } from "@/utils/useAppTheme"
import { api } from "../services/api/api"

interface LoginScreenProps extends AppStackScreenProps<"Login"> {}

export const LoginScreen: FC<LoginScreenProps> = observer(function LoginScreen(_props) {
  const authPasswordInput = useRef<TextInput>(null)
  const [isAuthPasswordHidden, setIsAuthPasswordHidden] = useState(true)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [attemptsCount, setAttemptsCount] = useState(0)
  const {
    authenticationStore: { 
      authUsername, 
      setAuthUsername, 
      authPassword,
      setAuthPassword,
      tenantCode,
      setTenantCode,
      login: storeLogin,
      validationError 
    },
  } = useStores()

  const {
    themed,
    theme: { colors },
  } = useAppTheme()

  // No need to reset form on mount

  const displayError = isSubmitted ? validationError : ""

  async function login() {
    setIsSubmitted(true)
    setAttemptsCount(attemptsCount + 1)

    if (validationError) return
    // Call the store's login method
    const result = await storeLogin(api.auth)
    
    if (!result.success) {
      Alert.alert("Lỗi", result.error || "Đăng nhập thất bại")
    } else {
      // Navigate to Dashboard after successful login
      _props.navigation.reset({
        index: 0,
        routes: [{ name: "Dashboard" }],
      })
    }
  }

  const PasswordRightAccessory: ComponentType<TextFieldAccessoryProps> = useMemo(
    () =>
      function PasswordRightAccessory(props: TextFieldAccessoryProps) {
        return (
          <PressableIcon
            icon={isAuthPasswordHidden ? "view" : "hidden"}
            color={colors.palette.neutral800}
            containerStyle={props.style}
            size={20}
            onPress={() => setIsAuthPasswordHidden(!isAuthPasswordHidden)}
          />
        )
      },
    [isAuthPasswordHidden, colors.palette.neutral800],
  )

  return (
    <Screen
      preset="auto"
      contentContainerStyle={themed($screenContentContainer)}
      safeAreaEdges={["top", "bottom"]}
    >
      <Text testID="login-heading" text="Đăng nhập" preset="heading" style={themed($logIn)} />
      <Text text="Nhập thông tin đăng nhập" preset="subheading" style={themed($enterDetails)} />
      {attemptsCount > 2 && (
        <Text text="Gợi ý: Kiểm tra lại thông tin đăng nhập" size="sm" weight="light" style={themed($hint)} />
      )}

      <TextField
        value={authUsername}
        onChangeText={(value: string) => {
          setAuthUsername(value)
        }}
        containerStyle={themed($textField)}
        autoCapitalize="none"
        autoComplete="username"
        autoCorrect={false}
        label="Tên đăng nhập"
        placeholder="Nhập tên đăng nhập"
        helper={displayError}
        status={displayError ? "error" : undefined}
        onSubmitEditing={() => authPasswordInput.current?.focus()}
      />

      <TextField
        ref={authPasswordInput}
        value={authPassword}
        onChangeText={(value: string) => {
          setAuthPassword(value)
        }}
        containerStyle={themed($textField)}
        autoCapitalize="none"
        autoComplete="password"
        autoCorrect={false}
        secureTextEntry={isAuthPasswordHidden}
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
        onSubmitEditing={login}
        RightAccessory={PasswordRightAccessory}
      />

      <TextField
        value={tenantCode}
        onChangeText={(value: string) => {
          setTenantCode(value)
        }}
        containerStyle={themed($textField)}
        autoCapitalize="none"
        autoCorrect={false}
        label="Mã Tenant"
        placeholder="Nhập mã tenant"
      />

      <Button
        testID="login-button"
        text={"Đăng nhập"}
        style={themed($tapButton)}
        preset="reversed"
        onPress={login}
      />
    </Screen>
  )
})

const $screenContentContainer: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  paddingVertical: spacing.xxl,
  paddingHorizontal: spacing.lg,
})

const $logIn: ThemedStyle<TextStyle> = ({ spacing }) => ({
  marginBottom: spacing.sm,
})

const $enterDetails: ThemedStyle<TextStyle> = ({ spacing }) => ({
  marginBottom: spacing.lg,
})

const $hint: ThemedStyle<TextStyle> = ({ colors, spacing }) => ({
  color: colors.tint,
  marginBottom: spacing.md,
})

const $textField: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginBottom: spacing.lg,
})

const $tapButton: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginTop: spacing.xs,
})
