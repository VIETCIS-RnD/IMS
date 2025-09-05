"use client";
import React, { useEffect, useState } from "react";
import UserFormDialog from "./UserFormDialog";
import { getFetcher, deleteFetcher } from "@/app/api/globalFetcher";
import {
  Typography,
  Menu,
  MenuItem,
  Box,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Snackbar,
  Alert,
  TextField,
  TablePagination,
} from "@mui/material";
import UserThemeTable from "@/app/components/tables/UserThemeTable";
import { IconEdit, IconTrash } from "@tabler/icons-react";

const fetchUsers = async (page, pageSize, search) => {
  // getFetcher sẽ tự động lấy token từ localStorage
  const url = `/api/users?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data)
    throw new Error("Lỗi khi tải danh sách người dùng hoặc chưa đăng nhập");
  return data;
};
const deleteUser = async (id) => {
  // deleteFetcher sẽ tự động lấy token từ localStorage
  const url = `/api/users/${id}`;
  const data = await deleteFetcher(url);
  if (!data) throw new Error("Xoá người dùng thất bại hoặc chưa đăng nhập");
  return data;
};

export default function UserTableTemplate({
  reload,
  onActionDone,
  canUpdate = false,
  canDelete = false,
}) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [rowCount, setRowCount] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuRow, setMenuRow] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  // Snackbar state
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  // Dialog state
  const [formDialog, setFormDialog] = useState({ open: false, user: null });

  const openMenu = Boolean(anchorEl);
  const handleMenuClick = (event, row) => {
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };
  // Mở dialog sửa
  const handleEdit = (user) => {
    setFormDialog({ open: true, user });
  };
  // Đóng dialog và nhận notify từ form
  const handleFormClose = (success, message, severity = "success") => {
    setFormDialog({ open: false, user: null });
    if (message)
      setSnackbar({
        open: true,
        message,
        severity: severity || (success ? "success" : "error"),
      });
    if (success) loadData();
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuRow(null);
  };

  const loadData = async () => {
    try {
      const data = await fetchUsers(page, pageSize, search);
      setRows(data.data || []);
      setRowCount(data.total || 0);
    } catch (e) {
      setRows([]);
      setRowCount(0);
      setSnackbar({ open: true, message: e.message, severity: "error" });
      if (onActionDone) onActionDone(false, e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500); // 500ms debounce
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    loadData();
  }, [page, pageSize, debouncedSearch, reload]);

  const handleDelete = async () => {
    try {
      await deleteUser(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá người dùng thành công",
        severity: "success",
      });
      setDeleteId(null);
      setConfirmOpen(false);
      loadData();
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
      if (onActionDone) onActionDone(false, e.message, "error");
    }
  };

  return (
    <Box
      sx={{ borderRadius: 2, p: 2, bgcolor: "background.paper", mt: 2, border: (theme) =>
            `1px solid ${
              theme.palette.mode === "dark" ? theme.palette.divider : "#e0e0e0"
            }`, }}
    >
      <Stack
        direction="row"
        spacing={1}
        mb={2}
        alignItems="center"
        justifyContent={"space-between"}
      >
        <Typography variant="h6" fontWeight={600}>
          Danh sách người dùng
        </Typography>
        <Box width={500}>
          <TextField
            fullWidth
            placeholder="Tìm kiếm..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Box>
      </Stack>
      <UserThemeTable
        rows={rows}
        loading={loading}
        onMenuClick={handleMenuClick}
      />
      {/* Material-UI TablePagination */}
      <TablePagination
        component="div"
        count={rowCount}
        page={page}
        onPageChange={(event, newPage) => setPage(newPage)}
        rowsPerPage={pageSize}
        onRowsPerPageChange={(event) => {
          setPageSize(parseInt(event.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[5, 10, 25, 50]}
        labelDisplayedRows={({ from, to, count }) => `${from}-${to} của ${count !== -1 ? count : `nhiều hơn ${to}`}`}
        labelRowsPerPage="Số dòng mỗi trang:"
        slotProps={{
          select: {
            native: true,
          },
        }}
        sx={{
          borderTop: 1,
          borderColor: 'divider',
          '& .MuiTablePagination-toolbar': {
            paddingLeft: 0,
            paddingRight: 0,
          },
        }}
      />
      {/* Menu for actions */}
      <Menu anchorEl={anchorEl} open={openMenu} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => {
            handleMenuClose();
            handleEdit(menuRow);
          }}
          disabled={!canUpdate || menuRow?.roles?.includes("root")}
        >
          <IconEdit width={18} style={{ marginRight: 8 }} />
          Sửa
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleMenuClose();
            setDeleteId(menuRow.id);
            setConfirmOpen(true);
          }}
          disabled={!canDelete || menuRow?.roles?.includes("root")}
        >
          <IconTrash width={18} style={{ marginRight: 8 }} color="red" />
          Xoá
        </MenuItem>
      </Menu>
      {/* Confirm delete dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Xác nhận xoá</DialogTitle>
        <DialogContent>Bạn có chắc chắn muốn xoá người dùng này?</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Huỷ</Button>
          <Button color="error" onClick={handleDelete}>
            Xoá
          </Button>
        </DialogActions>
      </Dialog>
      {/* Form dialog (edit/create) */}
      {formDialog.open && (
        <UserFormDialog
          open={formDialog.open}
          onClose={handleFormClose}
          user={formDialog.user}
        />
      )}
      {/* Snackbar notify */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
