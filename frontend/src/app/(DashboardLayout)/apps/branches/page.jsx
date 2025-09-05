"use client";
import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Button,
  Stack,
  Snackbar,
  Alert,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
} from "@mui/material";
import { IconEdit, IconTrash } from "@tabler/icons-react";
import AddIcon from "@mui/icons-material/Add";
import { Card } from "@mui/material";
import {
  getFetcher,
  postFetcher,
  putFetcher,
  deleteFetcher,
} from "@/app/api/globalFetcher";
import BranchThemeTable from "./BranchThemeTable";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { TablePagination } from "@mui/material";

const fetchBranches = async (page, pageSize, search) => {
  const url = `/api/branches?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách chi nhánh hoặc chưa đăng nhập");
  return data;
};
const deleteBranch = async (id) => {
  const url = `/api/branches/${id}`;
  await deleteFetcher(url);
  return true;
};

export default function BranchManagementPage() {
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
  const [formDialog, setFormDialog] = useState({ open: false, branch: null });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Quyền
  const canCreate = useHasPermission("branch", "create");
  const canUpdate = useHasPermission("branch", "update");
  const canDelete = useHasPermission("branch", "delete");

  const openMenu = Boolean(anchorEl);
  const handleMenuClick = (event, row) => {
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuRow(null);
  };
  const handleAdd = () => {
    setFormDialog({ open: true, branch: null });
  };
  const handleEdit = (branch) => {
    setFormDialog({ open: true, branch });
  };
  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, branch: null });
    if (msg) setSnackbar({ open: true, message: msg, severity });
    if (success) loadData();
  };
  const handleDeleteClick = (branch) => {
    setDeleteId(branch.id);
    setConfirmOpen(true);
    handleMenuClose();
  };
  const handleDelete = async () => {
    try {
      await deleteBranch(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá chi nhánh thành công",
        severity: "success",
      });
      loadData();
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    }
    setConfirmOpen(false);
    setDeleteId(null);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchBranches(page, pageSize, search);
      setRows(data.data || []);
      setRowCount(data.total || 0);
    } catch (e) {
      setRows([]);
      setRowCount(0);
      setSnackbar({ open: true, message: e.message, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    loadData();
  }, [page, pageSize, debouncedSearch]);

  // Form dialog
  const [form, setForm] = useState({ branch_code: "", branch_name: "" });
  const [formLoading, setFormLoading] = useState(false);
  useEffect(() => {
    if (formDialog.open) {
      setForm({
        branch_code: formDialog.branch?.branch_code || "",
        branch_name: formDialog.branch?.branch_name || "",
      });
    }
  }, [formDialog]);
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      let res;
      if (formDialog.branch) {
        res = await putFetcher(`/api/branches/${formDialog.branch.id}`, form);
      } else {
        res = await postFetcher(`/api/branches`, form);
      }
      if (!res) throw new Error("Lưu chi nhánh thất bại");
      setSnackbar({
        open: true,
        message: formDialog.branch
          ? "Cập nhật thành công"
          : "Thêm mới thành công",
        severity: "success",
      });
      handleFormClose(true);
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
      handleFormClose(false);
    } finally {
      setFormLoading(false);
    }
  };
  const isEditMode = !!formDialog.branch;
  const canSubmit = isEditMode ? canUpdate : canCreate;

  return (
    <Box>
        <Card variant="outlined" sx={{ borderRadius: 2 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ minHeight: 64 }} // đảm bảo chiều cao tối thiểu để căn giữa đẹp hơn
          >
            <Typography
              variant="h4"
              fontWeight={700}
              color="primary.main"
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Quản lý chi nhánh
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              disabled={!canCreate}
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Thêm chi nhánh
            </Button>
          </Stack>
        </Card>
      <Box
        sx={{
          borderRadius: 2,
          border: (theme) =>
            `1px solid ${
              theme.palette.mode === "dark" ? theme.palette.divider : "#e0e0e0"
            }`,
          p: 2,
          mt: 2,
          bgcolor: "background.paper",
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          mb={2}
          alignItems="center"
          justifyContent={"space-between"}
        >
          <Typography variant="h6" fontWeight={600}>
            Danh sách chi nhánh
          </Typography>
          <Box width={400}>
            <TextField
              fullWidth
              placeholder="Tìm kiếm..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Box>
        </Stack>
        <BranchThemeTable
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
          {canUpdate && (
            <MenuItem
              onClick={() => {
                handleEdit(menuRow);
                handleMenuClose();
              }}
            >
              <IconEdit size={16} style={{ marginRight: 8 }} />
              Chỉnh sửa
            </MenuItem>
          )}
          {canDelete && (
            <MenuItem onClick={() => handleDeleteClick(menuRow)}>
              <IconTrash size={16} style={{ marginRight: 8 }} />
              Xóa
            </MenuItem>
          )}
        </Menu>
      </Box>

      {/* Form Dialog */}
      <Dialog
        open={formDialog.open}
        onClose={() => handleFormClose()}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleFormSubmit}>
          <DialogTitle>
            {isEditMode ? "Chỉnh sửa chi nhánh" : "Thêm chi nhánh mới"}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <TextField
                fullWidth
                label="Mã chi nhánh"
                name="branch_code"
                value={form.branch_code}
                onChange={handleFormChange}
                required
                disabled={formLoading}
              />
              <TextField
                fullWidth
                label="Tên chi nhánh"
                name="branch_name"
                value={form.branch_name}
                onChange={handleFormChange}
                required
                disabled={formLoading}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => handleFormClose()} disabled={formLoading}>
              Hủy
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={formLoading || !canSubmit}
            >
              {formLoading ? (
                <CircularProgress size={20} />
              ) : isEditMode ? (
                "Cập nhật"
              ) : (
                "Thêm mới"
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa chi nhánh này không? Hành động này không
            thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Hủy</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Xóa
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
