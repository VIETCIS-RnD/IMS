import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  IconButton,
  Chip,
} from "@mui/material";
import { IconDotsVertical } from "@tabler/icons-react";

export default function VehicleThemeTable({ rows, loading, onMenuClick }) {
  const getVehicleTypeText = (type) => {
    switch (type) {
      case 1: return "Xe bồn";
      case 2: return "Tàu thủy";
      default: return "Không xác định";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 1: return "Đang rảnh";
      case 0: return "Đang sử dụng";
      default: return "Không xác định";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 1: return "success";
      case 0: return "error";
      default: return "default";
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  return (
    <TableContainer>
      <Table
        size="medium"
        sx={{
          mb: 2,
          minWidth: 650,
          border: (theme) =>
            `1px solid ${
              theme.palette.mode === "dark"
                ? theme.palette.divider
                : "#e0e0e0"
            }`,
          "& .MuiTableCell-root": {
            border: (theme) =>
              `1px solid ${
                theme.palette.mode === "dark"
                  ? theme.palette.divider
                  : "#e0e0e0"
              }`,
            p: "6px 16px 6px 8px",
            backgroundColor: (theme) =>
              theme.palette.background.paper,
            whiteSpace: "pre-line",
            wordBreak: "break-word",
            overflowWrap: "break-word", 
          },
          "& .MuiTableHead-root .MuiTableCell-root": {
            fontWeight: 600,
            backgroundColor: (theme) =>
              theme.palette.mode === "dark"
                ? theme.palette.background.default
                : "#f5f5f5",
            color: (theme) =>
              theme.palette.mode === "dark"
                ? theme.palette.text.primary
                : "inherit",
            whiteSpace: "nowrap",
          },
        }}>
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Tên tài xế</TableCell>
            <TableCell>Biển số xe</TableCell>
            <TableCell>Loại phương tiện</TableCell>
            <TableCell>Trạng thái</TableCell>
            <TableCell>Hạn định barem</TableCell>
            <TableCell>Số ngăn</TableCell>
            <TableCell>Ngày tạo</TableCell>
            <TableCell>Ngày cập nhật</TableCell>
            <TableCell></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={10} align="center">
                <CircularProgress />
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10} align="center">
                {!loading && "Không có dữ liệu"}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{row.id}</TableCell>
                <TableCell>{row.driver_name || "-"}</TableCell>
                <TableCell>{row.license_plate}</TableCell>
                <TableCell>
                  <Chip 
                    label={getVehicleTypeText(row.vehicle_type)} 
                    color={row.vehicle_type === 1 ? "primary" : "secondary"}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Chip 
                    label={getStatusText(row.status)} 
                    color={getStatusColor(row.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>{formatDate(row.barem_deadline)}</TableCell>
                <TableCell>
                  {row.vehicle_compartments?.length || 0} ngăn
                </TableCell>
                <TableCell>
                  {row.created_at
                    ? new Date(row.created_at).toLocaleString()
                    : ""}
                </TableCell>
                <TableCell>
                  {row.updated_at
                    ? new Date(row.updated_at).toLocaleString()
                    : ""}
                </TableCell>
                <TableCell>
                  <IconButton onClick={(e) => onMenuClick(e, row)}>
                    <IconDotsVertical width={18} />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
