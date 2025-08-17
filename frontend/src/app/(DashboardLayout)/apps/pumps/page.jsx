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
import PumpThemeTable from "./PumpThemeTable";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { getTanks } from "@/app/api/tanks";

const fetchPumps = async (page, pageSize, search) => {
  const url = `/api/pumps?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách cần xuất hoặc chưa đăng nhập");
  return data;
};

const deletePump = async (id) => {
  const url = `/api/pumps/${id}`;
  await deleteFetcher(url);
  return true;
};

export default function PumpManagementPage() {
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
  const [formDialog, setFormDialog] = useState({ open: false, pump: null });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [tanks, setTanks] = useState([]);

  // Quyền
  const canCreate = useHasPermission("pump", "create");
  const canUpdate = useHasPermission("pump", "update");
  const canDelete = useHasPermission("pump", "delete");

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
    setFormDialog({ open: true, pump: null });
  };
  const handleEdit = (pump) => {
    setFormDialog({ open: true, pump });
  };
  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, pump: null });
    if (msg) setSnackbar({ open: true, message: msg, severity });
    if (success) loadData();
  };
  const handleDeleteClick = (pump) => {
    setDeleteId(pump.id);
    setConfirmOpen(true);
    handleMenuClose();
  };
  const handleDelete = async () => {
    try {
      await deletePump(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá cần xuất thành công",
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
      const data = await fetchPumps(page, pageSize, search);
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

  // Load tanks for select
  useEffect(() => {
    const loadTanks = async () => {
      try {
        const tanksData = await getTanks();
        setTanks(tanksData);
      } catch (error) {
        console.error("Error loading tanks:", error);
      }
    };
    loadTanks();
  }, []);

  // Form dialog
  const [form, setForm] = useState({ 
    pump_code: "", 
    pump_name: "", 
    tank_id: "" 
  });
  const [formLoading, setFormLoading] = useState(false);
  useEffect(() => {
    if (formDialog.open) {
      setForm({
        pump_code: formDialog.pump?.pump_code || "",
        pump_name: formDialog.pump?.pump_name || "",
        tank_id: formDialog.pump?.tank_id || "",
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
      if (formDialog.pump) {
        res = await putFetcher(`/api/pumps/${formDialog.pump.id}`, form);
      } else {
        res = await postFetcher(`/api/pumps`, form);
      }
      if (!res) throw new Error("Lưu cần xuất thất bại");
      setSnackbar({
        open: true,
        message: formDialog.pump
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
  const isEditMode = !!formDialog.pump;
  const canSubmit = isEditMode ? canUpdate : canCreate;

  return (
    <Box sx={{ p: { xs: 1, sm: 3 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        mb={3}
      >
        <Typography variant="h4" fontWeight={700} color="primary.main">
          Quản lý cần xuất
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          disabled={!canCreate}
        >
          Thêm cần xuất
        </Button>
      </Stack>
      <Box
        sx={{
          borderRadius: 2,
          boxShadow: 1,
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
            Danh sách cần xuất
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
        <PumpThemeTable
          rows={rows}
          loading={loading}
          onMenuClick={handleMenuClick}
        />
        {/* Pagination */}
        <Stack
          direction="row"
          justifyContent="flex-end"
          alignItems="center"
          spacing={2}
          mt={2}
        >
          <Typography>Trang:</Typography>
          <Button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Trước
          </Button>
          <Typography>{page + 1}</Typography>
          <Button
            disabled={(page + 1) * pageSize >= rowCount}
            onClick={() => setPage((p) => p + 1)}
          >
            Sau
          </Button>
          <Typography>Tổng: {rowCount}</Typography>
        </Stack>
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
          <DialogContent>Bạn có chắc chắn muốn xoá cần xuất này?</DialogContent>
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
            <DialogTitle>{isEditMode ? "Sửa cần xuất" : "Thêm cần xuất"}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} mt={1}>
                <TextField
                  label="Mã cần xuất"
                  name="pump_code"
                  value={form.pump_code}
                  onChange={handleFormChange}
                  required
                  fullWidth
                />
                <TextField
                  label="Tên cần xuất"
                  name="pump_name"
                  value={form.pump_name}
                  onChange={handleFormChange}
                  required
                  fullWidth
                />
                <FormControl fullWidth required>
                  <InputLabel>Bồn chứa</InputLabel>
                  <Select
                    name="tank_id"
                    value={form.tank_id}
                    onChange={handleFormChange}
                    label="Bồn chứa"
                  >
                    {tanks.map((tank) => (
                      <MenuItem key={tank.id} value={tank.id}>
                        {tank.tank_code} - {tank.tank_name}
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
