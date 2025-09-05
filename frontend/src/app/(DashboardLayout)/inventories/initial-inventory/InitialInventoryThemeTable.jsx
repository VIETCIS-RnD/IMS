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
} from "@mui/material";
import { IconDotsVertical } from "@tabler/icons-react";

export default function InitialInventoryThemeTable({ rows, loading, onMenuClick, getBranchName, getProductName }) {
  return (
    <TableContainer>
      <Table
        size="medium"
        sx={{
          mb: 2,
          minWidth: 650,
          border: (theme) =>
            `1px solid ${
              theme.palette.mode === "dark" ? theme.palette.divider : "#e0e0e0"
            }`,
          "& .MuiTableCell-root": {
            border: (theme) =>
              `1px solid ${
                theme.palette.mode === "dark"
                  ? theme.palette.divider
                  : "#e0e0e0"
              }`,
            p: "6px 16px 6px 8px",
            backgroundColor: (theme) => theme.palette.background.paper,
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
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Sản phẩm</TableCell>
            <TableCell>Chi nhánh</TableCell>
            <TableCell>Ngày hiệu lực</TableCell>
            <TableCell align="right">Tồn ban đầu (Lít)</TableCell>
            <TableCell>Ghi chú</TableCell>
            <TableCell></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={7} align="center">
                <CircularProgress />
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} align="center">
                {!loading && "Không có dữ liệu"}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{row.id}</TableCell>
                <TableCell>{getProductName(row.product_id)}</TableCell>
                <TableCell>{getBranchName(row.branch_id)}</TableCell>
                <TableCell>
                  {row.effective_date
                    ? new Date(row.effective_date).toLocaleDateString("vi-VN")
                    : ""}
                </TableCell>
                <TableCell align="right">
                  {row.initial_quantity
                    ? Number(row.initial_quantity).toLocaleString("vi-VN")
                    : "0"}
                </TableCell>
                <TableCell>{row.note}</TableCell>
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


