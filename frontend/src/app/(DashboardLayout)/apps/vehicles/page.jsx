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
  Grid,
  Card,
  CardContent,
} from "@mui/material";
import { IconPlus, IconEdit, IconTrash } from "@tabler/icons-react";
import VehicleThemeTable from "./VehicleThemeTable";
import {
  fetchVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from "@/app/api/vehicles";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import dayjs from "dayjs";
import { TablePagination } from "@mui/material";

export default function VehiclesPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rowCount, setRowCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [formDialog, setFormDialog] = useState({ open: false, vehicle: null });
  const [form, setForm] = useState({
    driver_name: "",
    license_plate: "",
    vehicle_type: "1",
    barem_deadline: "",
    compartments: [],
  });
  const [formLoading, setFormLoading] = useState(false);
  const [compartmentCount, setCompartmentCount] = useState(1);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const hasViewPermission = useHasPermission("vehicle", "view");
  const hasCreatePermission = useHasPermission("vehicle", "create");
  const hasUpdatePermission = useHasPermission("vehicle", "update");
  const hasDeletePermission = useHasPermission("vehicle", "delete");

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchVehicles(page, pageSize, search);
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
    if (hasViewPermission) {
      loadData();
    }
  }, [page, pageSize, search, hasViewPermission]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCompartmentChange = (index, field, value) => {
    setForm((prev) => {
      const newCompartments = [...prev.compartments];
      newCompartments[index] = { ...newCompartments[index], [field]: value };
      return { ...prev, compartments: newCompartments };
    });
  };

  const handleCompartmentCountChange = (e) => {
    const count = parseInt(e.target.value);
    setCompartmentCount(count);

    // Cập nhật compartments array
    setForm((prev) => {
      const newCompartments = [];
      for (let i = 0; i < count; i++) {
        newCompartments.push(
          prev.compartments[i] || { slot_number: i + 1, capacity: "" }
        );
      }
      return { ...prev, compartments: newCompartments };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const vehicleData = {
        ...form,
        vehicle_type: parseInt(form.vehicle_type),
        barem_deadline: form.barem_deadline || null,
        compartments: form.compartments.map((c) => ({
          ...c,
          slot_number: parseInt(c.slot_number),
          capacity: parseFloat(c.capacity),
        })),
      };

      if (formDialog.vehicle) {
        await updateVehicle(formDialog.vehicle.id, vehicleData);
        setSnackbar({
          open: true,
          message: "Cập nhật phương tiện thành công",
          severity: "success",
        });
      } else {
        await createVehicle(vehicleData);
        setSnackbar({
          open: true,
          message: "Tạo phương tiện thành công",
          severity: "success",
        });
      }

      setFormDialog({ open: false, vehicle: null });
      setForm({
        driver_name: "",
        license_plate: "",
        vehicle_type: "",
        barem_deadline: "",
        compartments: [],
      });
      setCompartmentCount(1);
      loadData();
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    } finally {
      setFormLoading(false);
    }
  };

  const handleMenuClick = (event, row) => {
    setAnchorEl(event.currentTarget);
    setSelectedRow(row);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedRow(null);
  };

  const handleEdit = () => {
    if (selectedRow && hasUpdatePermission) {
      openForm(selectedRow);
    }
    handleMenuClose();
  };

  const handleDeleteClick = (vehicle) => {
    setDeleteId(vehicle.id);
    setConfirmOpen(true);
    handleMenuClose();
  };

  const handleDelete = async () => {
    try {
      await deleteVehicle(deleteId);
      setSnackbar({
        open: true,
        message: "Xóa phương tiện thành công",
        severity: "success",
      });
      loadData();
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    }
    setConfirmOpen(false);
    setDeleteId(null);
  };

  const openForm = (vehicle = null) => {
    if (vehicle) {
      setForm({
        driver_name: vehicle.driver_name || "",
        license_plate: vehicle.license_plate || "",
        vehicle_type: vehicle.vehicle_type?.toString() || "",
        barem_deadline: vehicle.barem_deadline
          ? vehicle.barem_deadline.split("T")[0]
          : "",
        compartments:
          vehicle.vehicle_compartments?.map((c) => ({
            slot_number: c.slot_number,
            capacity: c.capacity,
          })) || [],
      });
      setCompartmentCount(vehicle.vehicle_compartments?.length || 1);
    } else {
      setForm({
        driver_name: "",
        license_plate: "",
        vehicle_type: "1",
        barem_deadline: "",
        compartments: [{ slot_number: 1, capacity: "" }],
      });
      setCompartmentCount(1);
    }
    setFormDialog({ open: true, vehicle });
  };

  if (!hasViewPermission) {
    return (
      <Box p={3}>
        <Typography variant="h6" color="error">
          Bạn không có quyền truy cập trang này
        </Typography>
      </Box>
    );
  }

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
              Quản lý phương tiện
            </Typography>
            <Button
              variant="contained"
              startIcon={<IconPlus size={20} />}
              onClick={() => openForm()}
              disabled={!hasCreatePermission}
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Thêm phương tiện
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
            Danh sách phương tiện
          </Typography>
          <Box width={400}>
            <TextField
              fullWidth
              placeholder="Tìm kiếm theo tên tài xế hoặc biển số..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Box>
        </Stack>
        <VehicleThemeTable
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
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
        >
          <MenuItem
            onClick={() => {
              handleMenuClose();
              handleEdit();
            }}
            disabled={!hasUpdatePermission}
          >
            <IconEdit width={18} style={{ marginRight: 8 }} />
            Sửa
          </MenuItem>
          <MenuItem
            onClick={() => {
              handleMenuClose();
              handleDeleteClick(selectedRow);
            }}
            disabled={
              !hasDeletePermission || (selectedRow && selectedRow.status === 0)
            }
          >
            <IconTrash width={18} style={{ marginRight: 8 }} color="red" />
            Xoá
          </MenuItem>
        </Menu>
        {/* Confirm delete dialog */}
        <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
          <DialogTitle>Xác nhận xoá</DialogTitle>
          <DialogContent>
            Bạn có chắc chắn muốn xoá phương tiện này?
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmOpen(false)}>Huỷ</Button>
            <Button
              color="error"
              onClick={handleDelete}
              disabled={!hasDeletePermission}
            >
              Xoá
            </Button>
          </DialogActions>
        </Dialog>
      </Box>

      {/* Form Dialog */}
      <Dialog
        open={formDialog.open}
        onClose={() => setFormDialog({ open: false, vehicle: null })}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
          },
        }}
      >
        <form onSubmit={handleSubmit}>
          <DialogTitle
            sx={{
              borderBottom: "1px solid",
              borderColor: "divider",
              pb: 2,
              backgroundColor: "background.paper",
              fontSize: "1.5rem",
              fontWeight: 600,
            }}
          >
            {formDialog.vehicle
              ? "Cập nhật phương tiện"
              : "Thêm phương tiện mới"}
          </DialogTitle>
          <DialogContent sx={{ pt: 3, pb: 2 }}>
            <Box sx={{ mb: 3, mt: 2 }}>
              <Typography
                variant="h6"
                sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
              >
                Thông tin phương tiện
              </Typography>
              <Grid container spacing={3}>
                <Grid item size={{ xs: 12, sm: 6, md: 3, lg: 3, xl: 3}}>
                  <TextField
                    name="driver_name"
                    label="Tên tài xế"
                    value={form.driver_name}
                    onChange={handleFormChange}
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                    }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 3, lg: 3, xl: 3}}>
                  <TextField
                    name="license_plate"
                    label="Biển số xe"
                    value={form.license_plate}
                    onChange={handleFormChange}
                    required
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                    }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 3, lg: 3, xl: 3}}>
                  <FormControl fullWidth required variant="outlined">
                    <InputLabel>Loại phương tiện</InputLabel>
                    <Select
                      name="vehicle_type"
                      value={form.vehicle_type}
                      onChange={handleFormChange}
                      label="Loại phương tiện"
                      sx={{
                        borderRadius: 2,
                      }}
                    >
                      <MenuItem value={1}>🚛 Xe bồn</MenuItem>
                      <MenuItem value={2}>🚢 Tàu thủy</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 3, lg: 3, xl: 3}}>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <DatePicker
                      label="Hạn định barem"
                      format="DD/MM/YYYY"
                      value={
                        form.barem_deadline ? dayjs(form.barem_deadline) : null
                      }
                      onChange={(date) => {
                        setForm((prev) => ({
                          ...prev,
                          barem_deadline: date ? date.format('YYYY-MM-DD') + 'T00:00:00' : "",
                        }));
                      }}
                      slotProps={{
                        textField: {
                          fullWidth: true,
                          variant: "outlined",
                          sx: {
                            "& .MuiOutlinedInput-root": { borderRadius: 2 },
                          },
                        },
                      }}
                    />
                  </LocalizationProvider>
                </Grid>
              </Grid>
            </Box>

            <Box sx={{ mb: 3 }}>
              <Typography
                variant="h6"
                sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
              >
                Cấu hình ngăn
              </Typography>
              <FormControl fullWidth variant="outlined" sx={{ mb: 2 }}>
                <InputLabel>Số lượng Ngăn</InputLabel>
                <Select
                  value={compartmentCount}
                  onChange={handleCompartmentCountChange}
                  label="Số lượng Ngăn"
                  sx={{
                    borderRadius: 2,
                  }}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <MenuItem key={num} value={num}>
                      {num}
                      {" ngăn"}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Compartments */}
              <Grid container justifyContent={"space-between"} spacing={2}>
                {form.compartments.map((compartment, index) => (
                  <Grid item size={{ xs: 12, sm: 6 }} key={index}>
                    <Card
                      variant="outlined"
                      sx={{
                        borderRadius: 2,
                        border: "1px solid #e3f2fd",
                        backgroundColor: "#fafbfc",
                        "&:hover": {
                          borderColor: "#1976d2",
                          backgroundColor: "#f8f9fa",
                        },
                      }}
                    >
                      <CardContent sx={{ p: 2 }}>
                        <Grid container spacing={2}>
                          <Grid item xs={6}>
                            <TextField
                              label="Ngăn số"
                              type="number"
                              value={compartment.slot_number || index + 1}
                              onChange={(e) =>
                                handleCompartmentChange(
                                  index,
                                  "slot_number",
                                  e.target.value
                                )
                              }
                              fullWidth
                              size="small"
                              variant="outlined"
                              disabled
                              sx={{
                                "& .MuiOutlinedInput-root": {
                                  borderRadius: 1.5,
                                },
                              }}
                            />
                          </Grid>
                          <Grid item xs={6}>
                            <TextField
                              label="Dung tích (lít)"
                              type="number"
                              value={compartment.capacity || ""}
                              onChange={(e) =>
                                handleCompartmentChange(
                                  index,
                                  "capacity",
                                  e.target.value
                                )
                              }
                              required
                              fullWidth
                              size="small"
                              variant="outlined"
                              inputProps={{
                                min: 0.01,
                                step: 0.01,
                              }}
                              sx={{
                                "& .MuiOutlinedInput-root": {
                                  borderRadius: 1.5,
                                },
                              }}
                            />
                          </Grid>
                        </Grid>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions
            sx={{
              borderTop: "1px solid",
              borderColor: "divider",
              pt: 2,
              px: 3,
              backgroundColor: "background.paper",
            }}
          >
            <Button
              onClick={() => setFormDialog({ open: false, vehicle: null })}
              variant="outlined"
              sx={{
                borderRadius: 2,
                px: 3,
                py: 1,
              }}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={formLoading}
              sx={{
                borderRadius: 2,
                px: 3,
                py: 1,
                boxShadow: "0 2px 8px rgba(25, 118, 210, 0.3)",
              }}
            >
              {formLoading ? (
                <CircularProgress size={20} />
              ) : formDialog.vehicle ? (
                "Cập nhật"
              ) : (
                "Tạo"
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
