"use client";
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Snackbar,
  TextField,
  Stack,
  Card,
  TablePagination,
} from "@mui/material";
import { getFetcher } from "@/app/api/globalFetcher";

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    getFetcher(
      `/api/audit-logs?page=${page}&page_size=${pageSize}&search=${encodeURIComponent(
        debouncedSearch
      )}`
    )
      .then((res) => {
        setLogs(res.data || []);
        setTotal(res.total || 0);
      })
      .catch((e) => {
        setSnackbar({
          open: true,
          message: e?.response?.data?.detail || e.message,
          severity: "error",
        });
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, debouncedSearch]);

  return (
    <Box>
      <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
        <Stack
          direction="row"
          spacing={1}
          mb={2}
          alignItems="center"
          justifyContent="space-between"
        >
          <Typography variant="h6" fontWeight={600}>
            Nhật ký hệ thống
          </Typography>
          <Box width={400}>
            <TextField
              fullWidth
              placeholder="Tìm kiếm..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
            />
          </Box>
        </Stack>
        {loading ? (
          <CircularProgress />
        ) : logs.length > 0 ? (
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
                  <TableCell>Thời gian</TableCell>
                  <TableCell>Người thực hiện</TableCell>
                  <TableCell>Hành động</TableCell>
                  <TableCell>Bảng</TableCell>
                  <TableCell>ID bản ghi</TableCell>
                  <TableCell>Giá trị cũ</TableCell>
                  <TableCell>Giá trị mới</TableCell>
                  <TableCell>Mô tả</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell>
                      {new Date(log.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell>{log.user?.username ?? "-"}</TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell>{log.table_name}</TableCell>
                    <TableCell>{log.record_id ?? "-"}</TableCell>
                    <TableCell>{log.old_value ?? ""}</TableCell>
                    <TableCell>{log.new_value ?? ""}</TableCell>
                    <TableCell>{log.description ?? ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Alert severity="info">Không có dữ liệu audit log.</Alert>
        )}
        {/* Material-UI TablePagination */}
        <TablePagination
          component="div"
          count={total}
          page={page - 1} // Convert to 0-based index
          onPageChange={(event, newPage) => setPage(newPage + 1)} // Convert back to 1-based
          rowsPerPage={pageSize}
          onRowsPerPageChange={(event) => {
            setPageSize(parseInt(event.target.value, 10));
            setPage(1); // Reset to first page
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelDisplayedRows={({ from, to, count }) =>
            `${from}-${to} của ${count !== -1 ? count : `nhiều hơn ${to}`}`
          }
          labelRowsPerPage="Số dòng mỗi trang:"
          slotProps={{
            select: {
              native: true,
            },
          }}
          sx={{
            borderTop: 1,
            borderColor: "divider",
            "& .MuiTablePagination-toolbar": {
              paddingLeft: 0,
              paddingRight: 0,
            },
          }}
        />
        <Snackbar
          open={snackbar.open}
          autoHideDuration={3000}
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        >
          <Alert severity={snackbar.severity} sx={{ width: "100%" }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Card>
    </Box>
  );
}
