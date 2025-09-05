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
  FormControl,
  InputLabel,
  Card,
  Select,
} from "@mui/material";
import { IconEdit, IconTrash } from "@tabler/icons-react";
import AddIcon from "@mui/icons-material/Add";
import {
  getFetcher,
  postFetcher,
  putFetcher,
  deleteFetcher,
} from "@/app/api/globalFetcher";
import TankThemeTable from "./TankThemeTable";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { getProducts } from "@/app/api/products";
import { TablePagination } from "@mui/material";

const fetchTanks = async (page, pageSize, search) => {
  const url = `/api/tanks?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách bồn chứa hoặc chưa đăng nhập");
  return data;
};

const deleteTank = async (id) => {
  const url = `/api/tanks/${id}`;
  await deleteFetcher(url);
  return true;
};

export default function TankManagementPage() {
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
  const [formDialog, setFormDialog] = useState({ open: false, tank: null });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [products, setProducts] = useState([]);

  // Quyền
  const canCreate = useHasPermission("tank", "create");
  const canUpdate = useHasPermission("tank", "update");
  const canDelete = useHasPermission("tank", "delete");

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
    setFormDialog({ open: true, tank: null });
  };
  const handleEdit = (tank) => {
    setFormDialog({ open: true, tank });
  };
  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, tank: null });
    if (msg) setSnackbar({ open: true, message: msg, severity });
    if (success) loadData();
  };
  const handleDeleteClick = (tank) => {
    setDeleteId(tank.id);
    setConfirmOpen(true);
    handleMenuClose();
  };
  const handleDelete = async () => {
    try {
      await deleteTank(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá bồn chứa thành công",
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
      const data = await fetchTanks(page, pageSize, search);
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

  // Load products for select
  useEffect(() => {
    const loadProducts = async () => {
      try {
        const productsData = await getProducts();
        setProducts(productsData);
      } catch (error) {
        console.error("Error loading products:", error);
      }
    };
    loadProducts();
  }, []);

  // Form dialog
  const [form, setForm] = useState({ 
    tank_code: "", 
    tank_name: "", 
    capacity: "", 
    tank_type: "", 
    product_id: "" 
  });
  const [formLoading, setFormLoading] = useState(false);
  useEffect(() => {
    if (formDialog.open) {
      setForm({
        tank_code: formDialog.tank?.tank_code || "",
        tank_name: formDialog.tank?.tank_name || "",
        capacity: formDialog.tank?.capacity || "",
        tank_type: formDialog.tank?.tank_type || "",
        product_id: formDialog.tank?.product_id || "",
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
      if (formDialog.tank) {
        res = await putFetcher(`/api/tanks/${formDialog.tank.id}`, form);
      } else {
        res = await postFetcher(`/api/tanks`, form);
      }
      if (!res) throw new Error("Lưu bồn chứa thất bại");
      setSnackbar({
        open: true,
        message: formDialog.tank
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
  const isEditMode = !!formDialog.tank;
  const canSubmit = isEditMode ? canUpdate : canCreate;

  return (
    <Box>
 <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ minHeight: 64 }}
          >
            <Typography
              variant="h4"
              fontWeight={700}
              color="primary.main"
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Quản lý bồn chứa
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              disabled={!canCreate}
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Thêm bồn chứa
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
          spacing={1}
          mb={2}
          alignItems="center"
          justifyContent={"space-between"}
        >
          <Typography variant="h6" fontWeight={600}>
            Danh sách bồn chứa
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
        <TankThemeTable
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
          <DialogContent>Bạn có chắc chắn muốn xoá bồn chứa này?</DialogContent>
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
            <DialogTitle>{isEditMode ? "Sửa bồn chứa" : "Thêm bồn chứa"}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} mt={1}>
                <TextField
                  label="Mã bồn chứa"
                  name="tank_code"
                  value={form.tank_code}
                  onChange={handleFormChange}
                  required
                  fullWidth
                />
                <TextField
                  label="Tên bồn chứa"
                  name="tank_name"
                  value={form.tank_name}
                  onChange={handleFormChange}
                  required
                  fullWidth
                />
                <TextField
                  label="Dung tích"
                  name="capacity"
                  type="number"
                  value={form.capacity}
                  onChange={handleFormChange}
                  required
                  fullWidth
                  inputProps={{ step: "0.01", min: "0" }}
                />
                <FormControl fullWidth required>
                  <InputLabel>Loại bồn</InputLabel>
                  <Select
                    name="tank_type"
                    value={form.tank_type}
                    onChange={handleFormChange}
                    label="Loại bồn"
                  >
                    <MenuItem value={1}>Chôn ngầm</MenuItem>
                    <MenuItem value={2}>Đặt nổi</MenuItem>
                    <MenuItem value={3}>Di động</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth required>
                  <InputLabel>Sản phẩm</InputLabel>
                  <Select
                    name="product_id"
                    value={form.product_id}
                    onChange={handleFormChange}
                    label="Sản phẩm"
                  >
                    {products.map((product) => (
                      <MenuItem key={product.id} value={product.id}>
                        {product.product_code} - {product.product_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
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
