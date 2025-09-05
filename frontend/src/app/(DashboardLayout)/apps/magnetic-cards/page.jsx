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
  fetchMagneticCards,
  createMagneticCard,
  updateMagneticCard,
  deleteMagneticCard,
} from "@/app/api/magnetic-cards";
import MagneticCardThemeTable from "./MagneticCardThemeTable";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { TablePagination } from "@mui/material";

export default function MagneticCardManagementPage() {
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
  const [formDialog, setFormDialog] = useState({ open: false, card: null });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Quyền
  const canCreate = useHasPermission("magnetic_card", "create");
  const canUpdate = useHasPermission("magnetic_card", "update");
  const canDelete = useHasPermission("magnetic_card", "delete");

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
    setFormDialog({ open: true, card: null });
  };
  const handleEdit = (card) => {
    setFormDialog({ open: true, card });
  };
  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, card: null });
    if (msg) setSnackbar({ open: true, message: msg, severity });
    if (success) loadData();
  };
  const handleDeleteClick = (card) => {
    setDeleteId(card.id);
    setConfirmOpen(true);
    handleMenuClose();
  };
  const handleDelete = async () => {
    try {
      await deleteMagneticCard(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá thẻ từ thành công",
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
      const data = await fetchMagneticCards(page, pageSize, search);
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
  const [form, setForm] = useState({ card_code: "", status: 1 });
  const [formLoading, setFormLoading] = useState(false);
  useEffect(() => {
    if (formDialog.open) {
      setForm({
        card_code: formDialog.card?.card_code || "",
        status: formDialog.card?.status || 1,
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
      if (formDialog.card) {
        // Khi cập nhật, gửi cả status
        res = await updateMagneticCard(formDialog.card.id, form);
      } else {
        // Khi tạo mới, chỉ gửi card_code
        const createData = { card_code: form.card_code };
        res = await createMagneticCard(createData);
      }
      if (!res) throw new Error("Lưu thẻ từ thất bại");
      setSnackbar({
        open: true,
        message: formDialog.card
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
  const isEditMode = !!formDialog.card;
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
              Quản lý thẻ từ
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              disabled={!canCreate}
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Thêm thẻ từ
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
            Danh sách thẻ từ
          </Typography>
          <Box width={400}>
            <TextField
              fullWidth
              placeholder="Tìm kiếm theo mã thẻ..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Box>
        </Stack>
        <MagneticCardThemeTable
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
            disabled={!canDelete || (menuRow && menuRow.status === 0)}
          >
            <IconTrash width={18} style={{ marginRight: 8 }} color="red" />
            Xoá
          </MenuItem>
        </Menu>
        {/* Confirm delete dialog */}
        <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
          <DialogTitle>Xác nhận xoá</DialogTitle>
          <DialogContent>Bạn có chắc chắn muốn xoá thẻ từ này?</DialogContent>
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
            <DialogTitle>{isEditMode ? "Sửa thẻ từ" : "Thêm thẻ từ"}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} mt={1}>
                <TextField
                  label="Mã thẻ"
                  name="card_code"
                  value={form.card_code}
                  onChange={handleFormChange}
                  required
                  fullWidth
                />
                {isEditMode && (
                  <FormControl fullWidth required>
                    <InputLabel>Trạng thái</InputLabel>
                    <Select
                      name="status"
                      disabled
                      value={form.status}
                      onChange={handleFormChange}
                      label="Trạng thái"
                    >
                      <MenuItem value={1}>Đang rảnh</MenuItem>
                      <MenuItem value={0}>Đang sử dụng</MenuItem>
                    </Select>
                  </FormControl>
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => handleFormClose(false)}>Huỷ</Button>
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
                  "Tạo"
                )}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
