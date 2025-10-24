import { observer } from "mobx-react-lite"
import { FC } from "react"
import { ViewStyle, Alert, View } from "react-native"
import { Screen, Text, Button } from "../components"
import { useStores } from "../models"
import { AppStackScreenProps } from "../navigators"
import type { ThemedStyle } from "@/theme"
import { useAppTheme } from "@/utils/useAppTheme"
import { api } from "../services/api/api"
import {Ionicons} from "@expo/vector-icons"
import ProductChart from "../components/ProductChart"

interface DashboardScreenProps extends AppStackScreenProps<"Dashboard"> {}

interface DashboardSummaryCardProps {
  title: string
  value: number | string
  color: string
  icon: string
}


export const DashboardSummaryCard: FC<DashboardSummaryCardProps> = ({
  title,
  value,
  color,
  icon,
}) => {
  return (
    <View
      style={{
        backgroundColor: "#EBF9FA",
        padding: 16,
        borderRadius: 8,
        marginVertical: 4,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={24} color={color} />
      <Text style={{ fontSize: 14, color: color }}>{title}</Text>
      <Text style={{ fontSize: 20, fontWeight: "bold", marginTop: 4, color: color }}>{value}</Text>
    </View>
  )
}

export const DashboardScreen: FC<DashboardScreenProps> = observer(function DashboardScreen(_props) {
  const {
    authenticationStore: { user, logout, isAuthenticated },
  } = useStores()

  const { themed } = useAppTheme()

  const handleLogout = async () => {
    Alert.alert("Đăng xuất", "Bạn có chắc chắn muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: async () => {
          await logout(api.auth)
        },
      },
    ])
  }

  return (
    <Screen style={themed($root)} preset="scroll">
      {/* <Text text="Dashboard" preset="heading" style={themed($heading)} /> */}

      <DashboardSummaryCard title="Tổng phiếu nhập trong tháng" value={500} icon="document" color="#1709e4ff" />
      <DashboardSummaryCard title="Tổng phiếu xuất trong tháng" value={300} icon="document" color="#d31a1aff" />
      <DashboardSummaryCard title="Tổng nhập trong tháng (lít)" value={1000} icon="document" color="#b700ffff" />
      <DashboardSummaryCard title="Tổng xuất trong tháng (lít)" value={800} icon="document" color="#000000ff" />
      <DashboardSummaryCard title="Tồn kho (lít)" value={800} icon="document" color="#ff9100ff" />
      
      <ProductChart type="import" title="Thống kê nhập kho" />

      {/* <Button
        text="Đăng xuất"
        style={themed($logoutButton)}
        preset="reversed"
        onPress={handleLogout}
      /> */}
    </Screen>
  )
})

const $root: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  flex: 1,
  padding: spacing.lg,
})

const $heading: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginBottom: spacing.lg,
})

const $welcome: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginBottom: spacing.md,
})

const $info: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginBottom: spacing.sm,
})

const $logoutButton: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginTop: spacing.xl,
})
