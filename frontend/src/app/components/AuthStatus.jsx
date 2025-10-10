"use client";

import { useContext } from "react";
import { AuthContext } from "@/app/context/AuthContext";
import { Box, Typography, Chip, Button } from "@mui/material";

const AuthStatus = () => {
  const { user, accessToken, isLoading } = useContext(AuthContext);

  if (isLoading) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography variant="h6">Trạng thái xác thực: Đang kiểm tra...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2, border: 1, borderColor: "divider", borderRadius: 1 }}>
      <Typography variant="h6" gutterBottom>
        Trạng thái xác thực
      </Typography>
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>User:</strong> {user ? `${user.username} (${user.email})` : "Chưa đăng nhập"}
        </Typography>
      </Box>
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>Token:</strong> {accessToken ? "Có" : "Không có"}
        </Typography>
      </Box>
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>Roles:</strong> {user?.roles ? user.roles.join(", ") : "Không có"}
        </Typography>
      </Box>
      
      <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
        <Chip 
          label={user ? "Đã đăng nhập" : "Chưa đăng nhập"} 
          color={user ? "success" : "error"} 
          size="small"
        />
        <Chip 
          label={accessToken ? "Token hợp lệ" : "Không có token"} 
          color={accessToken ? "success" : "error"} 
          size="small"
        />
      </Box>
    </Box>
  );
};

export default AuthStatus;
