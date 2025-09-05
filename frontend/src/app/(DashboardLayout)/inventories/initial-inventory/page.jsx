"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Stack,
  Typography,
  Card,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Snackbar,
  Alert,
  CircularProgress,
  TablePagination,
  Menu,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { IconEdit, IconTrash } from "@tabler/icons-react";
import InitialInventoryThemeTable from "./InitialInventoryThemeTable";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import {
  getFetcher,
  postFetcher,
  putFetcher,
  deleteFetcher,
} from "@/app/api/globalFetcher";

const fetchBranches = async () => getFetcher(`/api/branches/list`);
const fetchProducts = async () => getFetcher(`/api/products/list`);

const listInitial = async ({ product_id, branch_id, page, page_size }) => {
  const params = [
    product_id ? `product_id=${product_id}` : null,
    branch_id ? `branch_id=${branch_id}` : null,
    page ? `page=${page}` : null,
    page_size ? `page_size=${page_size}` : null,
  ]
    .filter(Boolean)
    .join("&");
  const url = `/api/initial-inventory/list${params ? `?${params}` : ""}`;
  return getFetcher(url);
};

const upsertInitial = async (payload) =>
  postFetcher(`/api/initial-inventory/upsert`, payload);

const updateInitial = async (id, payload) =>
  putFetcher(`/api/initial-inventory/${id}`, payload);

export default function InitialInventoryPage() {
  const [branches, setBranches] = useState([]);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [filters, setFilters] = useState({ product_id: "", branch_id: "" });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ product_id: "", branch_id: "", effective_date: new Date().toISOString().slice(0,10), initial_quantity: "", note: "" });
  const [formLoading, setFormLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [rowCount, setRowCount] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuRow, setMenuRow] = useState(null);

  const getBranchName = (id) => branches.find((b) => b.id === id)?.branch_name || id;
  const getProductName = (id) => products.find((p) => p.id === id)?.product_name || id;

  const loadMasters = async () => {
    const [b, p] = await Promise.all([fetchBranches(), fetchProducts()]);
    setBranches(b?.data || b || []);
    setProducts(p?.data || p || []);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await listInitial({
        product_id: filters.product_id || undefined,
        branch_id: filters.branch_id || undefined,
        page: page + 1,
        page_size: rowsPerPage,
      });
      setRows(data?.items || []);
      setRowCount(data?.total || 0);
    } catch (e) {
      setRows([]);
      setRowCount(0);
      setSnackbar({ open: true, message: e.message, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasters();
  }, []);

  useEffect(() => {
    loadData();
  }, [filters, page, rowsPerPage]);

  const handleAdd = () => {
    setEditing(null);
    setForm({ product_id: "", branch_id: "", effective_date: new Date().toISOString().slice(0,10), initial_quantity: "", note: "" });
    setDialogOpen(true);
  };

  const handleEdit = (row) => {
    setEditing(row);
    setForm({
      product_id: row.product_id,
      branch_id: row.branch_id,
      effective_date: (row.effective_date || "").toString().slice(0,10),
      initial_quantity: Number(row.initial_quantity),
      note: row.note || "",
    });
    setDialogOpen(true);
  };

  const handleDeleteClick = (row) => {
    setDeleteId(row.id);
    setConfirmOpen(true);
  };

  const handleDelete = async () => {
    try {
      await deleteFetcher(`/api/initial-inventory/${deleteId}`);
      setSnackbar({ open: true, message: "Xoá thành công", severity: "success" });
      setConfirmOpen(false);
      setDeleteId(null);
      loadData();
    } catch (e) {
      setSnackbar({ open: true, message: e.message || "Xoá thất bại", severity: "error" });
    }
  };

  const exportCsv = () => {
    const headers = ["ID","Sản phẩm","Chi nhánh","Ngày hiệu lực","Tồn ban đầu","Ghi chú"];
    const lines = rows.map((r) => [
      r.id,
      JSON.stringify(getProductName(r.product_id)),
      JSON.stringify(getBranchName(r.branch_id)),
      (r.effective_date || "").toString().slice(0,10),
      r.initial_quantity,
      JSON.stringify(r.note || ""),
    ].join(","));
    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `initial_inventory_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (!form.product_id || !form.branch_id || !form.effective_date || form.initial_quantity === "") {
        throw new Error("Vui lòng nhập đầy đủ thông tin");
      }
      if (editing) {
        const res = await updateInitial(editing.id, {
          initial_quantity: Number(form.initial_quantity),
          note: form.note || null,
        });
        if (!res) throw new Error("Cập nhật thất bại");
      } else {
        const res = await upsertInitial({
          product_id: Number(form.product_id),
          branch_id: Number(form.branch_id),
          effective_date: form.effective_date,
          initial_quantity: Number(form.initial_quantity),
          note: form.note || null,
        });
        if (!res) throw new Error("Thêm mới thất bại");
      }
      setSnackbar({ open: true, message: "Lưu thành công", severity: "success" });
      setDialogOpen(false);
      setEditing(null);
      loadData();
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Box>
      <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ minHeight: 64 }}>
          <Typography variant="h4" fontWeight={700} color="primary.main">Tồn kho ban đầu</Typography>
          <Stack direction="row" spacing={1}>
            <TextField select size="small" label="Chi nhánh" value={filters.branch_id}
              onChange={(e) => setFilters((f) => ({ ...f, branch_id: e.target.value }))} sx={{ minWidth: 200 }}>
              <MenuItem value="">Tất cả</MenuItem>
              {branches.map((b) => (
                <MenuItem key={b.id} value={b.id}>{b.branch_name}</MenuItem>
              ))}
            </TextField>
            <TextField select size="small" label="Sản phẩm" value={filters.product_id}
              onChange={(e) => setFilters((f) => ({ ...f, product_id: e.target.value }))} sx={{ minWidth: 220 }}>
              <MenuItem value="">Tất cả</MenuItem>
              {products.map((p) => (
                <MenuItem key={p.id} value={p.id}>{p.product_name}</MenuItem>
              ))}
            </TextField>
            <Button variant="outlined" onClick={exportCsv} sx={{ mr: 1 }}>Xuất CSV</Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleAdd}>Thêm</Button>
          </Stack>
        </Stack>
      </Card>
      <Box sx={{ mt: 2 }}>
        <InitialInventoryThemeTable
          rows={rows}
          loading={loading}
          onMenuClick={(e, row) => {
            // open menu at position
            setAnchorEl(e.currentTarget);
            setMenuRow(row);
          }}
          getBranchName={getBranchName}
          getProductName={getProductName}
        />
        <TablePagination
          component="div"
          count={rowCount}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Số dòng mỗi trang:"
          sx={{ borderTop: 1, borderColor: 'divider' }}
        />
      </Box>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editing ? "Sửa tồn ban đầu" : "Thêm tồn ban đầu"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <TextField select label="Chi nhánh" value={form.branch_id} onChange={(e) => setForm((f) => ({ ...f, branch_id: e.target.value }))} required fullWidth disabled={!!editing}>
                {branches.map((b) => (
                  <MenuItem key={b.id} value={b.id}>{b.branch_name}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Sản phẩm" value={form.product_id} onChange={(e) => setForm((f) => ({ ...f, product_id: e.target.value }))} required fullWidth disabled={!!editing}>
                {products.map((p) => (
                  <MenuItem key={p.id} value={p.id}>{p.product_name}</MenuItem>
                ))}
              </TextField>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  label="Ngày hiệu lực"
                  format="DD/MM/YYYY"
                  value={form.effective_date ? dayjs(form.effective_date) : null}
                  onChange={(date) => {
                    setForm((f) => ({
                      ...f,
                      effective_date: date ? dayjs(date).format("YYYY-MM-DD") : "",
                    }));
                  }}
                  disabled={!!editing}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      required: true,
                      InputLabelProps: { shrink: true },
                    },
                  }}
                />
              </LocalizationProvider>
              <TextField type="number" label="Tồn ban đầu" value={form.initial_quantity}
                onChange={(e) => setForm((f) => ({ ...f, initial_quantity: e.target.value }))} required fullWidth inputProps={{ step: "0.01", min: "0" }} />
              <TextField label="Ghi chú" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} fullWidth />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Huỷ</Button>
            <Button type="submit" variant="contained" disabled={formLoading}>{formLoading ? <CircularProgress size={20} /> : "Lưu"}</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar((s) => ({ ...s, open: false }))} anchorOrigin={{ vertical: "top", horizontal: "right" }}>
        <Alert onClose={() => setSnackbar((s) => ({ ...s, open: false }))} severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Xác nhận xoá</DialogTitle>
        <DialogContent>Bạn có chắc chắn muốn xoá bản ghi tồn ban đầu này?</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Huỷ</Button>
          <Button color="error" onClick={handleDelete}>Xoá</Button>
        </DialogActions>
      </Dialog>

      {/* Actions menu consistent with other screens */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => { setAnchorEl(null); setMenuRow(null); }}>
        <MenuItem onClick={() => { setAnchorEl(null); if (menuRow) handleEdit(menuRow); }}>Sửa</MenuItem>
        <MenuItem onClick={() => { setAnchorEl(null); if (menuRow) handleDeleteClick(menuRow); }}>Xoá</MenuItem>
      </Menu>
    </Box>
  );
}


