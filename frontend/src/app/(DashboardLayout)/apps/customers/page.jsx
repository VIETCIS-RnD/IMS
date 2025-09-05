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
import CustomerThemeTable from "./CustomerThemeTable";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { TablePagination } from "@mui/material";

const fetchCustomers = async (page, pageSize, search) => {
  const url = `/api/customers?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách khách hàng hoặc chưa đăng nhập");
  return data;
};
const deleteCustomer = async (id) => {
  const url = `/api/customers/${id}`;
  await deleteFetcher(url);
  return true;
};

export default function CustomerManagementPage() {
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
  const [formDialog, setFormDialog] = useState({ open: false, customer: null });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Quyền
  const canCreate = useHasPermission("customer", "create");
  const canUpdate = useHasPermission("customer", "update");
  const canDelete = useHasPermission("customer", "delete");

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
    setFormDialog({ open: true, customer: null });
  };
  const handleEdit = (customer) => {
    setFormDialog({ open: true, customer });
  };
  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, customer: null });
    if (msg) setSnackbar({ open: true, message: msg, severity });
    if (success) loadData();
  };
  const handleDeleteClick = (customer) => {
    setDeleteId(customer.id);
    setConfirmOpen(true);
    handleMenuClose();
  };
  const handleDelete = async () => {
    try {
      await deleteCustomer(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá khách hàng thành công",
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
      const data = await fetchCustomers(page, pageSize, search);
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
    customer_code: "", 
    customer_name: "", 
    address: "", 
    taxcode: "" 
  });
  const [formLoading, setFormLoading] = useState(false);
  useEffect(() => {
    if (formDialog.open) {
      setForm({
        customer_code: formDialog.customer?.customer_code || "",
        customer_name: formDialog.customer?.customer_name || "",
        address: formDialog.customer?.address || "",
        taxcode: formDialog.customer?.taxcode || "",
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
      if (formDialog.customer) {
        res = await putFetcher(`/api/customers/${formDialog.customer.id}`, form);
      } else {
        res = await postFetcher(`/api/customers`, form);
      }
      if (!res) throw new Error("Lưu khách hàng thất bại");
      setSnackbar({
        open: true,
        message: formDialog.customer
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
  const isEditMode = !!formDialog.customer;
  const canSubmit = isEditMode ? canUpdate : canCreate;

  return (
    <Box>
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
              Quản lý khách hàng
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              disabled={!canCreate}
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Thêm khách hàng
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
          bgcolor: "background.paper",
          mt: 2,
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
            Danh sách khách hàng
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
        <CustomerThemeTable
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
            {isEditMode ? "Chỉnh sửa khách hàng" : "Thêm khách hàng mới"}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <TextField
                fullWidth
                label="Mã khách hàng"
                name="customer_code"
                value={form.customer_code}
                onChange={handleFormChange}
                required
                disabled={formLoading}
              />
              <TextField
                fullWidth
                label="Tên khách hàng"
                name="customer_name"
                value={form.customer_name}
                onChange={handleFormChange}
                required
                disabled={formLoading}
              />
              <TextField
                fullWidth
                label="Địa chỉ"
                name="address"
                value={form.address}
                onChange={handleFormChange}
                multiline
                rows={3}
                disabled={formLoading}
                InputProps={{
                  sx: { p: 0 }
                }}
                InputLabelProps={{
                  sx: { p: 0 }
                }}
              />
              <TextField
                fullWidth
                label="Mã số thuế"
                name="taxcode"
                value={form.taxcode}
                onChange={handleFormChange}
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
            Bạn có chắc chắn muốn xóa khách hàng này không? Hành động này không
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
