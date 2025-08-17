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

export default function MagneticCardThemeTable({ rows, loading, onMenuClick }) {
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

  return (
    <TableContainer>
      <Table sx={{ minWidth: 650 }} size="medium">
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Mã thẻ</TableCell>
            <TableCell>Trạng thái</TableCell>
            <TableCell>Ngày tạo</TableCell>
            <TableCell>Ngày cập nhật</TableCell>
            <TableCell></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={6} align="center">
                <CircularProgress />
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} align="center">
                {!loading && "Không có dữ liệu"}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{row.id}</TableCell>
                <TableCell>{row.card_code}</TableCell>
                <TableCell>
                  <Chip 
                    label={getStatusText(row.status)} 
                    color={getStatusColor(row.status)}
                    size="small"
                  />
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
