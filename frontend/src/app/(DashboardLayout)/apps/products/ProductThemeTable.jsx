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

export default function ProductThemeTable({ rows, loading, onMenuClick }) {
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
            <TableCell>Mã sản phẩm</TableCell>
            <TableCell>Tên sản phẩm</TableCell>
            <TableCell>Mô tả</TableCell>
            <TableCell>Màu sắc</TableCell>
            <TableCell>Ngày tạo</TableCell>
            <TableCell>Ngày cập nhật</TableCell>
            <TableCell></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={8} align="center">
                <CircularProgress />
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} align="center">
                {!loading && "Không có dữ liệu"}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{row.id}</TableCell>
                <TableCell>{row.product_code}</TableCell>
                <TableCell>{row.product_name}</TableCell>
                <TableCell>{row.description || "-"}</TableCell>
                <TableCell>
                  <Chip
                    label={row.color}
                    size="small"
                    sx={{
                      backgroundColor: row.color.toLowerCase(),
                      color: "white",
                      fontWeight: "bold",
                    }}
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
