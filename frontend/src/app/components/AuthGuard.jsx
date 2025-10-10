"use client";

import { useContext, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { AuthContext } from "@/app/context/AuthContext";
import { Box, CircularProgress, Typography } from "@mui/material";

const AuthGuard = ({ children }) => {
  const { user, isLoading } = useContext(AuthContext);
  const router = useRouter();
  const pathname = usePathname();

  // Danh sách các route không cần authentication
  const publicRoutes = [
    "/auth/auth1/login",
    "/auth/auth2/login", 
    "/auth/error",
    "/auth/maintenance"
  ];

  // Kiểm tra xem route hiện tại có phải là public route không
  const isPublicRoute = publicRoutes.some(route => 
    pathname.startsWith(route)
  );

  useEffect(() => {
    // Nếu đang loading, không làm gì
    if (isLoading) return;

    // Nếu đang ở public route, không cần kiểm tra auth
    if (isPublicRoute) return;

    // Nếu không có user và không phải public route, redirect to login
    if (!user) {
      console.log("No user found, redirecting to login");
      router.push("/auth/auth1/login");
      return;
    }
  }, [user, isLoading, isPublicRoute, router, pathname]);

  // Nếu đang loading, hiển thị loading spinner
  if (isLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          gap: 2,
        }}
      >
        <CircularProgress size={60} />
        <Typography variant="h6" color="text.secondary">
          Đang kiểm tra xác thực...
        </Typography>
      </Box>
    );
  }

  // Nếu đang ở public route, hiển thị children
  if (isPublicRoute) {
    return children;
  }

  // Nếu không có user và không phải public route, hiển thị loading
  if (!user) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          gap: 2,
        }}
      >
        <CircularProgress size={60} />
        <Typography variant="h6" color="text.secondary">
          Đang chuyển hướng đến trang đăng nhập...
        </Typography>
      </Box>
    );
  }

  // Nếu có user, hiển thị children
  return children;
};

export default AuthGuard;
