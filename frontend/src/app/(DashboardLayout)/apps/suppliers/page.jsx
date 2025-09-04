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
  Card,
} from "@mui/material";
import { IconEdit, IconTrash } from "@tabler/icons-react";
import AddIcon from "@mui/icons-material/Add";
import {
  getFetcher,
  postFetcher,
  putFetcher,
  deleteFetcher,
} from "@/app/api/globalFetcher";
import SupplierThemeTable from "./SupplierThemeTable";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { TablePagination } from "@mui/material";

const fetchSuppliers = async (page, pageSize, search) => {
  const url = `/api/suppliers?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách nhà cung cấp hoặc chưa đăng nhập");
  return data;
};

const deleteSupplier = async (id) => {
  const url = `/api/suppliers/${id}`;
  await deleteFetcher(url);
  return true;
};

export default function SupplierManagementPage() {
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
  const [formDialog, setFormDialog] = useState({ open: false, supplier: null });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Quyền
  const canCreate = useHasPermission("supplier", "create");
  const canUpdate = useHasPermission("supplier", "update");
  const canDelete = useHasPermission("supplier", "delete");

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
    setFormDialog({ open: true, supplier: null });
  };
  const handleEdit = (supplier) => {
    setFormDialog({ open: true, supplier });
  };
  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, supplier: null });
    if (msg) setSnackbar({ open: true, message: msg, severity });
    if (success) loadData();
  };
  const handleDeleteClick = (supplier) => {
    setDeleteId(supplier.id);
    setConfirmOpen(true);
    handleMenuClose();
  };
  const handleDelete = async () => {
    try {
      await deleteSupplier(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá nhà cung cấp thành công",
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
      const data = await fetchSuppliers(page, pageSize, search);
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
  const [form, setForm] = useState({ 
    supplier_code: "", 
    supplier_name: "", 
    tax_code: "", 
    address: "" 
  });
  const [formLoading, setFormLoading] = useState(false);
  useEffect(() => {
    if (formDialog.open) {
      setForm({
        supplier_code: formDialog.supplier?.supplier_code || "",
        supplier_name: formDialog.supplier?.supplier_name || "",
        tax_code: formDialog.supplier?.tax_code || "",
        address: formDialog.supplier?.address || "",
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
      if (formDialog.supplier) {
        res = await putFetcher(`/api/suppliers/${formDialog.supplier.id}`, form);
      } else {
        res = await postFetcher(`/api/suppliers`, form);
      }
      if (!res) throw new Error("Lưu nhà cung cấp thất bại");
      setSnackbar({
        open: true,
        message: formDialog.supplier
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
  const isEditMode = !!formDialog.supplier;
  const canSubmit = isEditMode ? canUpdate : canCreate;

  return (
    <Box sx={{ p: { xs: 1, sm: 3 } }}>
    
        <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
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
              Quản lý nhà cung cấp
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              disabled={!canCreate}
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Thêm nhà cung cấp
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
          mt: 2,
          p: 2,
          bgcolor: "background.paper",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          mb={2}
          justifyContent={"space-between"}
        >
          <Typography variant="h6" fontWeight={600}>
            Danh sách nhà cung cấp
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
        <SupplierThemeTable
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
            disabled={!canUpdate}
          >
            <IconEdit width={18} style={{ marginRight: 8 }} />
            Sửa
          </MenuItem>
          <MenuItem
            onClick={() => {
              handleMenuClose();
              handleDeleteClick(menuRow);
            }}
            disabled={!canDelete}
          >
            <IconTrash width={18} style={{ marginRight: 8 }} color="red" />
            Xoá
          </MenuItem>
        </Menu>
        {/* Confirm delete dialog */}
        <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
          <DialogTitle>Xác nhận xoá</DialogTitle>
          <DialogContent>Bạn có chắc chắn muốn xoá nhà cung cấp này?</DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmOpen(false)}>Huỷ</Button>
            <Button color="error" onClick={handleDelete} disabled={!canDelete}>
              Xoá
            </Button>
          </DialogActions>
        </Dialog>
        {/* Form dialog (edit/create) */}
        <Dialog
          open={formDialog.open}
          onClose={() => handleFormClose(false)}
          maxWidth="xs"
          fullWidth
        >
          <form onSubmit={handleFormSubmit}>
            <DialogTitle>{isEditMode ? "Sửa nhà cung cấp" : "Thêm nhà cung cấp"}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} mt={1}>
                <TextField
                  label="Mã nhà cung cấp"
                  name="supplier_code"
                  value={form.supplier_code}
                  onChange={handleFormChange}
                  required
                  fullWidth
                />
                <TextField
                  label="Tên nhà cung cấp"
                  name="supplier_name"
                  value={form.supplier_name}
                  onChange={handleFormChange}
                  required
                  fullWidth
                />
                <TextField
                  label="Mã số thuế"
                  name="tax_code"
                  value={form.tax_code}
                  onChange={handleFormChange}
                  fullWidth
                />
                <TextField
                  label="Địa chỉ"
                  name="address"
                  value={form.address}
                  onChange={handleFormChange}
                  fullWidth
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => handleFormClose(false)}>Huỷ</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={formLoading || !canSubmit}
              >
                {formLoading ? <CircularProgress size={20} /> : "Lưu"}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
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
    </Box>
  );
}
