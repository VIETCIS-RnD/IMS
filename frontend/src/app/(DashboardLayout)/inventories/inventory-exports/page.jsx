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
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Paper,
  IconButton,
  Checkbox,
  FormControlLabel,
  Grid,
  Autocomplete,
  Chip,
} from "@mui/material";
import {
  IconEdit,
  IconTrash,
  IconPlus,
  IconMinus,
  IconEye,
  IconPrinter,
  IconFileTypePdf,
} from "@tabler/icons-react";
import AddIcon from "@mui/icons-material/Add";
import {
  getFetcher,
  postFetcher,
  putFetcher,
  deleteFetcher,
} from "@/app/api/globalFetcher";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { createMauNiemPhongIframe } from "@/app/utils/reportPaper/mauNiemPhong";
import dayjs from "dayjs";
import { IconPrint } from "@tabler/icons-react";
import { createPhieuXuatKhoIframe } from "@/app/utils/reportPaper/phieuXuatKho";
// API functions
const fetchInventoryExports = async (page, pageSize, search) => {
  const url = `/api/inventory-exports?page=${
    page + 1
  }&page_size=${pageSize}&search=${search || ""}`;
  const data = await getFetcher(url);
  if (!data)
    throw new Error("Lỗi khi tải danh sách xuất kho hoặc chưa đăng nhập");
  return data;
};

const fetchInventoryExportById = async (id) => {
  const url = `/api/inventory-exports/${id}`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải chi tiết xuất kho");
  return data;
};

const fetchVehicles = async () => {
  const url = `/api/vehicles/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách xe");
  return { data };
};

const fetchWorkShifts = async () => {
  const url = `/api/work-shifts/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách ca làm việc");
  return { data };
};

const getNextOrderNumber = async (exportDate) => {
  const url = `/api/inventory-exports/next-order/${exportDate}`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi lấy mã đơn hàng tiếp theo");
  return data.next_order;
};

const getNextSealSampleFrom = async () => {
  const url = `/api/inventory-exports/next-seal-sample`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi lấy số niêm mẫu tiếp theo");
  return data.next_seal_sample_from;
};

const getNextSealFrom = async () => {
  const url = `/api/inventory-exports/next-seal`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi lấy số niêm phong tiếp theo");
  return data.next_seal_from;
};

// Tính niêm mẫu/niêm phong dựa trên số ngăn đang chọn
const calcSealsWithSelectedCompartments = async (
  selectedCount,
  form,
  setForm
) => {
  // Không chọn ngăn => reset niêm
  if (!selectedCount || selectedCount <= 0) {
    setForm((prev) => ({
      ...prev,
      seal_from: null,
      seal_to: null,
      seal_sample_from: null,
      seal_sample_to: null,
    }));
    return;
  }

  let baseSealFrom = form.seal_from;
  let baseSealSampleFrom = form.seal_sample_from;

  // Nếu chưa có base, gọi API lấy giá trị bắt đầu
  if (baseSealFrom == null || baseSealSampleFrom == null) {
    try {
      const [nextSealSampleFrom, nextSealFrom] = await Promise.all([
        getNextSealSampleFrom(),
        getNextSealFrom(),
      ]);
      baseSealSampleFrom = nextSealSampleFrom;
      baseSealFrom = nextSealFrom;
    } catch (error) {
      console.error("Lỗi khi lấy số niêm mẫu/niêm phong:", error);
      return;
    }
  }

  const sealSampleTo = baseSealSampleFrom + Math.max(selectedCount - 1, 0);
  const sealTo = baseSealFrom + Math.max(selectedCount - 1, 0);

  setForm((prev) => ({
    ...prev,
    seal_sample_from: baseSealSampleFrom,
    seal_sample_to: sealSampleTo,
    seal_from: baseSealFrom,
    seal_to: sealTo,
  }));
};

const fetchBranches = async () => {
  const url = `/api/branches/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách chi nhánh");
  return { data };
};

const fetchProducts = async () => {
  const url = `/api/products/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách sản phẩm");
  return { data };
};

const fetchCustomers = async () => {
  const url = `/api/customers/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách khách hàng");
  return { data };
};

const fetchArms = async () => {
  const url = `/api/arms/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách arm");
  return { data };
};

const fetchMagneticCards = async () => {
  const url = `/api/magnetic-cards/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách thẻ từ");
  return { data };
};

const createInventoryExport = async (exportData) => {
  const data = await postFetcher("/api/inventory-exports", exportData);
  if (!data) throw new Error("Lỗi khi tạo xuất kho");
  return data;
};

const updateInventoryExport = async (id, exportData) => {
  const data = await putFetcher(`/api/inventory-exports/${id}`, exportData);
  if (!data) throw new Error("Lỗi khi cập nhật xuất kho");
  return data;
};

const deleteInventoryExport = async (id) => {
  await deleteFetcher(`/api/inventory-exports/${id}`);
  return true;
};

export default function InventoryExportManagementPage() {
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
  const [formDialog, setFormDialog] = useState({ open: false, export: null });
  const [formDialogPhieuXuatKho, setFormDialogPhieuXuatKho] = useState({
    open: false,
    export: null,
  });
  const [
    selectedCompartmentsPhieuXuatKho,
    setSelectedCompartmentsPhieuXuatKho,
  ] = useState({
    export_details: [],
  });
  const [detailDialog, setDetailDialog] = useState({
    open: false,
    export: null,
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Master data
  const [vehicles, setVehicles] = useState([]);
  const [workShifts, setWorkShifts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [arms, setArms] = useState([]);
  const [magneticCards, setMagneticCards] = useState([]);

  // Form state
  const [form, setForm] = useState({
    work_shift_id: "",
    customer_id: "",
    branch_id: "",
    vehicle_id: "",
    magnetic_card_id: "",
    export_date: dayjs().format("YYYY-MM-DD") + "T00:00:00",
    export_code: "",
    trans_type: 1,
    seal_from: null,
    seal_to: null,
    seal_sample_from: null,
    seal_sample_to: null,
    export_details: [],
  });

  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  // Quyền
  const canCreate = useHasPermission("inventory_export", "create");
  const canUpdate = useHasPermission("inventory_export", "update");
  const canDelete = useHasPermission("inventory_export", "delete");

  const openMenu = Boolean(anchorEl);
  const isEditMode = Boolean(formDialog.export);

  const handleMenuClick = (event, row) => {
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuRow(null);
  };

  const handleAdd = async () => {
    // Tìm ca làm việc mới nhất (có ID lớn nhất)
    const sortedWorkShifts = [...workShifts].sort((a, b) => b.id - a.id);
    const latestWorkShift =
      sortedWorkShifts.length > 0 ? sortedWorkShifts[0] : null;

    // Tìm chi nhánh đầu tiên
    const firstBranch = branches.length > 0 ? branches[0] : null;

    // Lấy mã đơn hàng tiếp theo cho ngày hiện tại
    const nextOrderNumber = await getNextOrderNumber(
      dayjs().format("YYYY-MM-DD")
    );

    setForm({
      work_shift_id: latestWorkShift ? latestWorkShift.id.toString() : "",
      branch_id: firstBranch ? firstBranch.id.toString() : "",
      vehicle_id: "",
      magnetic_card_id: "",
      export_date: dayjs().format("YYYY-MM-DD") + "T00:00:00",
      export_code: "",
      trans_type: 1,
      order: nextOrderNumber,
      seal_from: null,
      seal_to: null,
      seal_sample_from: null,
      seal_sample_to: null,
      export_details: [],
    });
    setSelectedVehicle(null);
    setFormDialog({ open: true, export: null });
  };

  const handleEdit = async (exportItem) => {
    try {
      const detail = await fetchInventoryExportById(exportItem.id);
      setForm({
        work_shift_id: detail.work_shift_id,
        branch_id: detail.branch_id,
        vehicle_id: detail.vehicle_id,
        magnetic_card_id: detail.magnetic_card_id,
        export_date:
          dayjs(detail.export_date).format("YYYY-MM-DD") + "T00:00:00",
        export_code: detail.export_code,
        trans_type: detail.trans_type,
        order: detail.order_no,
        seal_from: detail.seal_from,
        seal_to: detail.seal_to,
        seal_sample_from: detail.seal_sample_from,
        seal_sample_to: detail.seal_sample_to,
        export_details: detail.export_details || [],
      });
      setSelectedVehicle(detail.vehicle);
      setFormDialog({ open: true, export: detail });
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: "error" });
    }
  };

  const handleViewDetail = async (exportItem) => {
    try {
      const detail = await fetchInventoryExportById(exportItem.id);
      setDetailDialog({ open: true, export: detail });
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: "error" });
    }
  };

  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, export: null });
    if (msg) setSnackbar({ open: true, message: msg, severity });
    if (success) {
      loadData();
      // Reload master data để cập nhật trạng thái vehicle/magnetic_card
      loadMasterData();
    }
  };

  const handleFormPhieuXuatKhoClose = () => {
    setFormDialogPhieuXuatKho({ open: false, export: null });
    setSelectedCompartmentsPhieuXuatKho({
      export_details: [],
    });
    setForm({
      customer_id: "",
      branch_id: "",
      vehicle_id: "",
      magnetic_card_id: "",
      export_date: dayjs().format("YYYY-MM-DD") + "T00:00:00",
      export_code: "",
      trans_type: 1,
      order: 0,
      seal_from: null,
      seal_to: null,
      seal_sample_from: null,
      seal_sample_to: null,
      export_details: [],
    });
  };

  const handleFormPhieuXuatKhoSubmit = async (e) => {
    e.preventDefault();
    setFormDialogPhieuXuatKho({ open: true, export: null });
  };
  const handleDeleteClick = (exportItem) => {
    setDeleteId(exportItem.id);
    setConfirmOpen(true);
    handleMenuClose();
  };

  const handleDelete = async () => {
    try {
      await deleteInventoryExport(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá xuất kho thành công",
        severity: "success",
      });
      loadData();
      // Reload master data để cập nhật trạng thái vehicle/magnetic_card
      loadMasterData();
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    }
    setConfirmOpen(false);
    setDeleteId(null);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchInventoryExports(page, pageSize, search);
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

  const loadMasterData = async () => {
    try {
      const [
        vehiclesData,
        workShiftsData,
        branchesData,
        productsData,
        customersData,
        armsData,
        magneticCardsData,
      ] = await Promise.all([
        fetchVehicles(),
        fetchWorkShifts(),
        fetchBranches(),
        fetchProducts(),
        fetchCustomers(),
        fetchArms(),
        fetchMagneticCards(),
      ]);

      setVehicles(vehiclesData.data || []);
      setWorkShifts(workShiftsData.data || []);
      setBranches(branchesData.data || []);
      setProducts(productsData.data || []);
      setCustomers(customersData.data || []);
      setArms(armsData.data || []);
      setMagneticCards(magneticCardsData.data || []);
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: "error" });
    }
  };

  const handleFormChange = async (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    // Khi chọn xe, load thông tin xe và reset export details
    if (name === "vehicle_id" && value) {
      // Tìm vehicle trong danh sách đầy đủ (không filter)
      const vehicle = vehicles.find((v) => v.id === parseInt(value));
      if (vehicle) {
        setSelectedVehicle(vehicle);
        // Reset export details và các trường niêm khi chọn xe mới
        setForm((prev) => ({
          ...prev,
          export_details: [],
          seal_from: null,
          seal_to: null,
          seal_sample_from: null,
          seal_sample_to: null,
        }));
      }
    }
  };

  const handleDetailChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      export_details: prev.export_details.map((detail, i) =>
        i === index ? { ...detail, [field]: value } : detail
      ),
    }));
  };

  const addDetail = () => {
    setForm((prev) => ({
      ...prev,
      export_details: [
        ...prev.export_details,
        {
          product_id: "",
          compartment_id: "",
          quantity: 0,
          quantity_actual: 0,
          temperature: 0,
          acc_before: 0,
          acc_after: 0,
        },
      ],
    }));
  };

  const handleCompartmentToggle = async (compartment, checked) => {
    if (!selectedVehicle) return;

    // Tính trước danh sách ngăn mới
    let newExportDetails = [];
    if (checked) {
      const exists = form.export_details.some(
        (d) => d.compartment_id === compartment.id
      );
      newExportDetails = exists
        ? form.export_details
        : [
            ...form.export_details,
            {
              product_id: "",
              compartment_id: compartment.id,
              quantity: 0,
              quantity_actual: 0,
              temperature: 0,
              acc_before: 0,
              acc_after: 0,
            },
          ];
    } else {
      newExportDetails = form.export_details.filter(
        (detail) => detail.compartment_id !== compartment.id
      );
    }

    // Cập nhật export_details ngay
    setForm((prev) => ({
      ...prev,
      export_details: newExportDetails,
    }));

    // Sau đó tính lại niêm theo số ngăn được chọn
    const selectedCount = newExportDetails.length;
    await calcSealsWithSelectedCompartments(selectedCount, form, setForm);
  };

  const handleCompartmentTogglePhieuXuatKho = (
    compartment,
    checked,
    dataExport
  ) => {
    if (checked) {
      setSelectedCompartmentsPhieuXuatKho({
        ...dataExport,
        export_details: [
          ...selectedCompartmentsPhieuXuatKho.export_details,
          compartment,
        ],
      });
    } else {
      setSelectedCompartmentsPhieuXuatKho({
        ...dataExport,
        export_details: selectedCompartmentsPhieuXuatKho.export_details.filter(
          (c) => c.id !== compartment.id
        ),
      });
    }
  };
  const removeDetail = (index) => {
    setForm((prev) => ({
      ...prev,
      export_details: prev.export_details.filter((_, i) => i !== index),
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      const submitData = {
        ...form,
        work_shift_id: parseInt(form.work_shift_id),
        branch_id: parseInt(form.branch_id),
        vehicle_id: parseInt(form.vehicle_id),
        trans_type: parseInt(form.trans_type),

        seal_from: form.seal_from ? parseInt(form.seal_from) : null,
        seal_to: form.seal_to ? parseInt(form.seal_to) : null,
        seal_sample_from: form.seal_sample_from
          ? parseInt(form.seal_sample_from)
          : null,
        seal_sample_to: form.seal_sample_to
          ? parseInt(form.seal_sample_to)
          : null,
        export_details: form.export_details.map((detail) => ({
          product_id: parseInt(detail.product_id),
          compartment_id: parseInt(detail.compartment_id),
          quantity: parseFloat(detail.quantity),
          quantity_actual: parseFloat(detail.quantity_actual) || null,
          temperature: parseFloat(detail.temperature) || null,
          acc_before: parseFloat(detail.acc_before) || null,
          acc_after: parseFloat(detail.acc_after) || null,
        })),
      };

      if (isEditMode) {
        // Khi edit, không gửi order (chỉ hiển thị, không cho sửa)
        await updateInventoryExport(formDialog.export.id, submitData);
        handleFormClose(true, "Cập nhật xuất kho thành công");
      } else {
        // Khi tạo mới, không gửi order (backend sẽ tự tạo)
        await createInventoryExport(submitData);
        handleFormClose(true, "Tạo xuất kho thành công");
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: "error" });
    } finally {
      setFormLoading(false);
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

  useEffect(() => {
    loadMasterData();
  }, []);
  const handleSubmitPhieuXuatKho = (e) => {
    e.preventDefault();
    const customerName = customers.find(
      (c) => c.id === form.customer_id
    ).customer_name;
    const exportDetails = selectedCompartmentsPhieuXuatKho.export_details.map(
      (detail) => {
        const product = products.find((p) => p.id === detail.product_id);
        const arm = arms.find((a) => a.id === detail.arm_id);
        return {
          ...detail,
          product_name: product.product_name,
        };
      }
    );
    const newValue = {
      ...selectedCompartmentsPhieuXuatKho,
      export_details: exportDetails,
      customer_name: customerName,
    };
    setSelectedCompartmentsPhieuXuatKho(newValue);
    console.log(newValue);
    createPhieuXuatKhoIframe("phieuXuatKho", "100%", "800px", newValue);
  };
  const formatDateTime = (dateTimeStr) => {
    if (!dateTimeStr) return "";
    const date = new Date(dateTimeStr);
    return date.toLocaleString("vi-VN");
  };

  const formatDateOnly = (dateTimeStr) => {
    if (!dateTimeStr) return "";
    const date = new Date(dateTimeStr);
    return date.toLocaleDateString("vi-VN");
  };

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
            Quản lý xuất kho
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAdd}
            disabled={!canCreate}
            sx={{ display: "flex", alignItems: "center", height: "100%" }}
          >
            Thêm xuất kho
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
            Danh sách xuất kho
          </Typography>
          <Box
            width={500}
            display="flex"
            alignItems="center"
            justifyContent="flex-end"
            gap={2}
          >
            <TextField
              fullWidth
              placeholder="Tìm kiếm theo mã xuất kho..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{
                height: 40,
                "& .MuiInputBase-root": {
                  height: 40,
                  boxSizing: "border-box",
                },
              }}
            />
          </Box>
        </Stack>

        {/* Table */}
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
                <TableCell>Mã xuất kho</TableCell>
                <TableCell>Ngày xuất</TableCell>
                <TableCell>Mã đơn hàng</TableCell>
                <TableCell>Xe</TableCell>
                <TableCell>Ca làm việc</TableCell>
                <TableCell>Chi nhánh</TableCell>
                <TableCell>Loại giao dịch</TableCell>
                <TableCell>Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.export_code}</TableCell>
                  <TableCell>{formatDateOnly(row.export_date)}</TableCell>
                  <TableCell>{row.order_no || "-"}</TableCell>
                  <TableCell>{row.vehicle?.license_plate || "N/A"}</TableCell>
                  <TableCell>
                    {row.work_shift
                      ? `Ca ${row.work_shift.shift_number} - ${new Date(
                          row.work_shift.shift_date
                        ).toLocaleDateString("vi-VN")}`
                      : `Ca ${row.work_shift_id}`}
                  </TableCell>
                  <TableCell>Chi nhánh {row.branch_id}</TableCell>
                  <TableCell>
                    {row.trans_type == 1 ? "Xuất bộ" : "Xuất thủy"}
                  </TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={(e) => handleMenuClick(e, row)}
                    >
                      <IconEdit size={16} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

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

        {/* Menu for actions */}
        <Menu anchorEl={anchorEl} open={openMenu} onClose={handleMenuClose}>
          <MenuItem
            onClick={() => {
              handleViewDetail(menuRow);
              handleMenuClose();
            }}
          >
            <IconEye size={16} style={{ marginRight: 8 }} />
            Xem chi tiết
          </MenuItem>
          <MenuItem
            onClick={() => {
              createMauNiemPhongIframe("mauNiemPhong", "100%", "800px");
            }}
          >
            <IconPrinter size={16} style={{ marginRight: 8 }} />
            In biên bản
          </MenuItem>
          {Array.isArray(menuRow?.export_details) &&
            menuRow?.export_details?.length > 0 &&
            menuRow?.export_details?.every((d) => d.status === 3) && (
              <MenuItem
                onClick={async () => {
                  // createPhieuXuatKhoIframe("phieuXuatKho", "100%", "800px");

                  const detail = await fetchInventoryExportById(menuRow.id);
                  // Đảm bảo setFormDialogPhieuXuatKho nhận đúng detail, và log sau khi set xong
                  setFormDialogPhieuXuatKho({ open: true, export: detail });
                  console.log(detail);
                  console.log(formDialogPhieuXuatKho);
                }}
              >
                <IconFileTypePdf size={16} style={{ marginRight: 8 }} />
                In phiếu xuất kho
              </MenuItem>
            )}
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
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
          },
        }}
      >
        <form onSubmit={handleFormSubmit}>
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
            {isEditMode ? "Cập nhật xuất kho" : "Tạo xuất kho mới"}
          </DialogTitle>
          <DialogContent sx={{ pt: 3, pb: 2 }}>
            <Box style={{ padding: "16px" }}>
              <Typography
                variant="h6"
                sx={{ mb: 2, color: "primary.main", fontWeight: 600 }}
              >
                Thông tin chung
              </Typography>
              <Grid container spacing={2}>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <TextField
                    name="order"
                    label="Mã đơn hàng"
                    type="number"
                    value={form.order || ""}
                    disabled={true}
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                      minWidth: "200px",
                    }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <TextField
                    name="export_code"
                    label="Mã xuất kho"
                    value={form.export_code}
                    onChange={handleFormChange}
                    required
                    disabled={formLoading}
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                      minWidth: "200px",
                    }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <DatePicker
                      label="Ngày xuất kho"
                      format="DD/MM/YYYY"
                      value={form.export_date ? dayjs(form.export_date) : null}
                      onChange={(date) => {
                        setForm((prev) => ({
                          ...prev,
                          export_date: date
                            ? date.format("YYYY-MM-DD") + "T00:00:00"
                            : "",
                        }));
                      }}
                      slotProps={{
                        textField: {
                          fullWidth: true,
                          required: true,
                          disabled: formLoading,
                          variant: "outlined",
                          sx: {
                            "& .MuiOutlinedInput-root": { borderRadius: 2 },
                            minWidth: "200px",
                          },
                        },
                      }}
                    />
                  </LocalizationProvider>
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <FormControl fullWidth required variant="outlined">
                    <InputLabel>Ca làm việc</InputLabel>
                    <Select
                      name="work_shift_id"
                      value={form.work_shift_id}
                      onChange={handleFormChange}
                      disabled={formLoading}
                      label="Ca làm việc"
                      sx={{
                        borderRadius: 2,
                        minWidth: "200px",
                      }}
                    >
                      {workShifts.map((shift) => (
                        <MenuItem key={shift.id} value={shift.id}>
                          Ca {shift.shift_number} -{" "}
                          {new Date(
                            shift.shift_start_time
                          ).toLocaleDateString()}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <FormControl fullWidth required variant="outlined">
                    <InputLabel>Chi nhánh</InputLabel>
                    <Select
                      name="branch_id"
                      value={form.branch_id}
                      onChange={handleFormChange}
                      disabled={formLoading}
                      label="Chi nhánh"
                      sx={{
                        borderRadius: 2,
                        minWidth: "200px",
                      }}
                    >
                      {branches.map((branch) => (
                        <MenuItem key={branch.id} value={branch.id}>
                          {branch.branch_name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <FormControl fullWidth required variant="outlined">
                    <InputLabel>Loại giao dịch</InputLabel>
                    <Select
                      name="trans_type"
                      value={form.trans_type}
                      onChange={handleFormChange}
                      disabled={formLoading}
                      label="Loại giao dịch"
                      sx={{
                        borderRadius: 2,
                        minWidth: "200px",
                      }}
                    >
                      <MenuItem value={1}>Xuất bộ</MenuItem>
                      <MenuItem value={2}>Xuất thủy</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <Autocomplete
                    options={magneticCards.filter((card) => {
                      // Khi edit, hiển thị thẻ rảnh + thẻ đang được sử dụng bởi record này
                      // Khi tạo mới, chỉ hiển thị thẻ rảnh
                      if (isEditMode) {
                        return (
                          card.status === 1 ||
                          card.id == formDialog.export?.magnetic_card_id
                        );
                      } else {
                        return card.status === 1; // Chỉ hiển thị thẻ rảnh
                      }
                    })}
                    getOptionLabel={(option) => `${option.card_code}`}
                    value={
                      magneticCards.find(
                        (card) => card.id == form.magnetic_card_id
                      ) || null
                    }
                    onChange={async (event, newValue) => {
                      setForm((prev) => ({
                        ...prev,
                        magnetic_card_id: newValue
                          ? newValue.id.toString()
                          : "",
                      }));
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Thẻ từ"
                        required
                        variant="outlined"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: 2,
                          },
                        }}
                      />
                    )}
                    disabled={formLoading}
                    sx={{ minWidth: "300px" }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                  <Autocomplete
                    options={vehicles.filter((vehicle) => {
                      // Khi edit, hiển thị xe rảnh + xe đang được sử dụng bởi record này
                      // Khi tạo mới, chỉ hiển thị xe rảnh
                      if (isEditMode) {
                        return (
                          vehicle.status === 1 ||
                          vehicle.id == formDialog.export?.vehicle_id
                        );
                      } else {
                        return vehicle.status === 1; // Chỉ hiển thị xe rảnh
                      }
                    })}
                    getOptionLabel={(option) => `${option.license_plate}`}
                    value={
                      vehicles.find(
                        (vehicle) => vehicle.id == form.vehicle_id
                      ) || null
                    }
                    onChange={async (event, newValue) => {
                      setForm((prev) => ({
                        ...prev,
                        vehicle_id: newValue ? newValue.id.toString() : "",
                      }));

                      // Khi chọn xe, load thông tin xe và reset export details
                      if (newValue) {
                        setSelectedVehicle(newValue);
                        setForm((prev) => ({
                          ...prev,
                          export_details: [],
                          seal_from: null,
                          seal_to: null,
                          seal_sample_from: null,
                          seal_sample_to: null,
                        }));
                      } else {
                        setSelectedVehicle(null);
                      }
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Phương tiện"
                        required
                        variant="outlined"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: 2,
                          },
                        }}
                      />
                    )}
                    disabled={formLoading}
                    sx={{ minWidth: "300px" }}
                  />
                </Grid>
              </Grid>
            </Box>

            <Box sx={{ mb: 3 }}>
              <Typography
                variant="h6"
                sx={{ mb: 2, color: "primary.main", fontWeight: 600 }}
              >
                Thông tin niêm phong
              </Typography>
              <Grid container spacing={2}>
                <Grid item size={{ xs: 12, sm: 6, md: 6 }}>
                  <TextField
                    name="seal_from"
                    label="Niêm phong từ"
                    type="number"
                    value={form.seal_from || ""}
                    onChange={handleFormChange}
                    disabled={formLoading}
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                      minWidth: "200px",
                    }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 6 }}>
                  <TextField
                    name="seal_to"
                    label="Niêm phong đến"
                    type="number"
                    value={form.seal_to || ""}
                    onChange={handleFormChange}
                    disabled={formLoading}
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                      minWidth: "200px",
                    }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 6 }}>
                  <TextField
                    name="seal_sample_from"
                    label="Niêm mẫu từ"
                    type="number"
                    value={form.seal_sample_from || ""}
                    onChange={handleFormChange}
                    disabled={formLoading}
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                      minWidth: "200px",
                    }}
                  />
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 6 }}>
                  <TextField
                    name="seal_sample_to"
                    label="Niêm mẫu đến"
                    type="number"
                    value={form.seal_sample_to || ""}
                    onChange={handleFormChange}
                    disabled={formLoading}
                    fullWidth
                    variant="outlined"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                      },
                      minWidth: "200px",
                    }}
                  />
                </Grid>
              </Grid>
            </Box>

            <Box sx={{ mb: 3 }}>
              <Typography
                variant="h6"
                sx={{ mb: 2, color: "primary.main", fontWeight: 600 }}
              >
                Chọn ngăn xe để xuất kho
              </Typography>
              {selectedVehicle && selectedVehicle.vehicle_compartments ? (
                <Grid container spacing={2}>
                  {selectedVehicle.vehicle_compartments.map((compartment) => {
                    const isSelected = form.export_details.some(
                      (detail) => detail.compartment_id === compartment.id
                    );
                    return (
                      <Grid
                        item
                        size={{ xs: 12, sm: 6, md: 4 }}
                        key={compartment.id}
                      >
                        <Card
                          variant="outlined"
                          sx={{
                            borderRadius: 2,
                            border: (theme) =>
                              isSelected
                                ? `2px solid ${theme.palette.primary.main}`
                                : `1px solid ${theme.palette.divider}`,
                            backgroundColor: (theme) =>
                              isSelected
                                ? theme.palette.mode === "dark"
                                  ? theme.palette.primary.dark + "20"
                                  : theme.palette.primary.light + "20"
                                : theme.palette.background.paper,
                            cursor: "pointer",
                            "&:hover": {
                              borderColor: (theme) =>
                                theme.palette.primary.main,
                              backgroundColor: (theme) =>
                                isSelected
                                  ? theme.palette.mode === "dark"
                                    ? theme.palette.primary.dark + "30"
                                    : theme.palette.primary.light + "30"
                                  : theme.palette.mode === "dark"
                                  ? theme.palette.background.default
                                  : theme.palette.grey[50],
                            },
                          }}
                          onClick={(e) => {
                            // Ngăn event propagation khi click vào checkbox
                            if (e.target.type === "checkbox") return;
                            handleCompartmentToggle(compartment, !isSelected);
                          }}
                        >
                          <CardContent sx={{ p: 2 }}>
                            <FormControlLabel
                              control={
                                <Checkbox
                                  checked={isSelected}
                                  onChange={(e) => {
                                    e.stopPropagation();
                                    handleCompartmentToggle(
                                      compartment,
                                      e.target.checked
                                    );
                                  }}
                                  disabled={formLoading}
                                  color="primary"
                                />
                              }
                              label={
                                <Box>
                                  <Typography
                                    variant="subtitle1"
                                    fontWeight="bold"
                                    color="primary"
                                  >
                                    Ngăn {compartment.slot_number}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Dung tích: {compartment.capacity}L
                                  </Typography>
                                </Box>
                              }
                              onClick={(e) => e.stopPropagation()}
                              sx={{
                                width: "100%",
                                m: 0,
                                "& .MuiFormControlLabel-label": {
                                  width: "100%",
                                },
                              }}
                            />
                          </CardContent>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              ) : (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontStyle: "italic" }}
                >
                  Vui lòng chọn phương tiện để hiển thị các ngăn xe
                </Typography>
              )}
            </Box>

            {/* Chi tiết xuất kho */}
            {form.export_details.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography
                  variant="h6"
                  sx={{ mb: 2, color: "primary.main", fontWeight: 600 }}
                >
                  Chi tiết xuất kho
                </Typography>
                <TableContainer>
                  <Table
                    size="small"
                    stickyHeader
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
                        backgroundColor: (theme) =>
                          theme.palette.background.paper,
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
                        <TableCell sx={{ fontWeight: 600, minWidth: "60px" }}>
                          STT
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, minWidth: "120px" }}>
                          Ngăn xe
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, minWidth: "200px" }}>
                          Sản phẩm
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, minWidth: "150px" }}>
                          Số lượng
                        </TableCell>

                        <TableCell sx={{ fontWeight: 600, minWidth: "100px" }}>
                          Thao tác
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {form.export_details.map((detail, index) => (
                        <TableRow key={index}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell sx={{ minWidth: "120px" }}>
                            <TextField
                              size="small"
                              value={
                                selectedVehicle?.vehicle_compartments?.find(
                                  (c) => c.id === detail.compartment_id
                                )?.slot_number || detail.compartment_id
                              }
                              disabled
                              variant="outlined"
                              fullWidth
                              sx={{
                                "& .MuiOutlinedInput-root": {
                                  borderRadius: 1.5,
                                },
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ minWidth: "200px" }}>
                            <FormControl
                              fullWidth
                              size="small"
                              required
                              variant="outlined"
                            >
                              <InputLabel>Sản phẩm</InputLabel>
                              <Select
                                value={detail.product_id}
                                onChange={(e) =>
                                  handleDetailChange(
                                    index,
                                    "product_id",
                                    e.target.value
                                  )
                                }
                                disabled={formLoading}
                                label="Sản phẩm"
                                sx={{
                                  borderRadius: 1.5,
                                }}
                              >
                                {products.map((product) => (
                                  <MenuItem key={product.id} value={product.id}>
                                    {product.product_name}
                                  </MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </TableCell>
                          <TableCell sx={{ minWidth: "150px" }}>
                            <TextField
                              size="small"
                              type="number"
                              value={detail.quantity}
                              onChange={(e) =>
                                handleDetailChange(
                                  index,
                                  "quantity",
                                  e.target.value
                                )
                              }
                              required
                              disabled={formLoading}
                              variant="outlined"
                              fullWidth
                              inputProps={{
                                min: 0.01,
                                step: 0.01,
                                max:
                                  selectedVehicle?.vehicle_compartments?.find(
                                    (c) => c.id === detail.compartment_id
                                  )?.capacity || 999999,
                              }}
                              sx={{
                                "& .MuiOutlinedInput-root": {
                                  borderRadius: 1.5,
                                },
                              }}
                            />
                          </TableCell>

                          <TableCell>
                            <IconButton
                              size="small"
                              onClick={() => removeDetail(index)}
                              disabled={formLoading}
                              color="error"
                            >
                              <IconMinus size={16} />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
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
              onClick={() => handleFormClose()}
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
              ) : isEditMode ? (
                "Cập nhật"
              ) : (
                "Tạo mới"
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog
        open={detailDialog.open}
        onClose={() => setDetailDialog({ open: false, export: null })}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
          },
        }}
      >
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
          Chi tiết xuất kho
        </DialogTitle>
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          {detailDialog.export && (
            <>
              {/* Thông tin chung */}
              <Box sx={{ mb: 3 }}>
                <Typography
                  variant="h6"
                  sx={{ mb: 2, color: "primary.main", mt: 2, fontWeight: 600 }}
                >
                  Thông tin chung
                </Typography>
                <TableContainer sx={{ overflowX: "auto" }}>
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
                        backgroundColor: (theme) =>
                          theme.palette.background.paper,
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
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Mã đơn hàng
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Mã xuất kho
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Ngày xuất kho
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Ca làm việc
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Chi nhánh
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Loại giao dịch
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Thẻ từ
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Phương tiện
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {detailDialog.export.order_no || "-"}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {detailDialog.export.export_code}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {formatDateOnly(detailDialog.export.export_date)}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {detailDialog.export.work_shift
                            ? `Ca ${
                                detailDialog.export.work_shift.shift_number
                              } - ${new Date(
                                detailDialog.export.work_shift.shift_date
                              ).toLocaleDateString("vi-VN")}`
                            : `Ca ${detailDialog.export.work_shift_id}`}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          Chi nhánh {detailDialog.export.branch_id}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {detailDialog.export.trans_type == 1
                            ? "Xuất bộ"
                            : "Xuất thủy"}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {detailDialog.export.magnetic_card?.card_code ||
                            `Card${detailDialog.export.magnetic_card_id}`}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {detailDialog.export.vehicle?.license_plate} -{" "}
                          {detailDialog.export.vehicle?.driver_name ||
                            "Không có tài xế"}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>

              {/* Thông tin niêm phong */}
              <Box sx={{ mb: 2 }}>
                <Typography
                  variant="h6"
                  sx={{ mb: 2, color: "primary.main", fontWeight: 600 }}
                >
                  Thông tin niêm phong
                </Typography>
                <TableContainer sx={{ overflowX: "auto" }}>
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
                        backgroundColor: (theme) =>
                          theme.palette.background.paper,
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
                        <TableCell sx={{ fontWeight: 600 }}>
                          Niêm phong từ
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                          Niêm phong đến
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                          Niêm mẫu từ
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                          Niêm mẫu đến
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell>
                          {detailDialog.export.seal_from || "-"}
                        </TableCell>
                        <TableCell>
                          {detailDialog.export.seal_to || "-"}
                        </TableCell>
                        <TableCell>
                          {detailDialog.export.seal_sample_from || "-"}
                        </TableCell>
                        <TableCell>
                          {detailDialog.export.seal_sample_to || "-"}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>

              {/* Chi tiết xuất kho */}
              {detailDialog.export.export_details &&
                detailDialog.export.export_details.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "primary.main", fontWeight: 600 }}
                    >
                      Chi tiết xuất kho
                    </Typography>
                    <TableContainer sx={{ overflowX: "auto" }}>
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
                            backgroundColor: (theme) =>
                              theme.palette.background.paper,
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
                            <TableCell sx={{ fontWeight: 600 }}>STT</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              Ngăn xe
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              Sản phẩm
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              Trạng thái
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              Số lượng
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              Số lượng thực tế
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              Nhiệt độ
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              ACC trước
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              ACC sau
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {detailDialog.export.export_details.map(
                            (detail, index) => {
                              const getStatusText = (status) => {
                                switch (status) {
                                  case 1:
                                    return "Mới tạo";
                                  case 2:
                                    return "Đang tiến hành";
                                  case 3:
                                    return "Đã hoàn thành";
                                  default:
                                    return "Không xác định";
                                }
                              };

                              const getStatusColor = (status) => {
                                switch (status) {
                                  case 1:
                                    return "default";
                                  case 2:
                                    return "warning";
                                  case 3:
                                    return "success";
                                  default:
                                    return "default";
                                }
                              };

                              return (
                                <TableRow key={index}>
                                  <TableCell>{index + 1}</TableCell>
                                  <TableCell>
                                    Ngăn{" "}
                                    {detailDialog.export.vehicle?.vehicle_compartments?.find(
                                      (c) => c.id === detail.compartment_id
                                    )?.slot_number || detail.compartment_id}
                                  </TableCell>
                                  <TableCell>
                                    {products.find(
                                      (p) => p.id === detail.product_id
                                    )?.product_name ||
                                      `Sản phẩm ${detail.product_id}`}
                                  </TableCell>
                                  <TableCell>
                                    <Chip
                                      label={getStatusText(detail.status)}
                                      color={getStatusColor(detail.status)}
                                      size="small"
                                    />
                                  </TableCell>
                                  <TableCell>{detail.quantity}</TableCell>
                                  <TableCell>
                                    {detail.quantity_actual || "-"}
                                  </TableCell>
                                  <TableCell>
                                    {detail.temperature || "-"}
                                  </TableCell>
                                  <TableCell>
                                    {detail.acc_before || "-"}
                                  </TableCell>
                                  <TableCell>
                                    {detail.acc_after || "-"}
                                  </TableCell>
                                </TableRow>
                              );
                            }
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}
            </>
          )}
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
            onClick={() => setDetailDialog({ open: false, export: null })}
            variant="outlined"
            sx={{
              borderRadius: 2,
              px: 3,
              py: 1,
            }}
          >
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa xuất kho này không? Hành động này không
            thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Hủy</Button>
          <Button onClick={handleDelete} variant="contained">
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

      {/* Dialog in phiếu xuất kho */}
      <Dialog
        open={formDialogPhieuXuatKho.open}
        onClose={() => handleFormPhieuXuatKhoClose()}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
          },
        }}
      >
        <form onSubmit={handleSubmitPhieuXuatKho}>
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
            {"In phiếu xuất kho"}
          </DialogTitle>
          <DialogContent sx={{ pt: 3, pb: 2 }}>
            <Box sx={{ mb: 3 }}>
              <Typography
                variant="h6"
                sx={{ mb: 2, color: "primary.main", fontWeight: 600, mt: 2 }}
              >
                Chọn ngăn xe để xuất kho
              </Typography>
              {formDialogPhieuXuatKho?.export ? (
                <Grid container spacing={2}>
                  {formDialogPhieuXuatKho?.export?.export_details.map(
                    (compartment) => {
                      let isSelected =
                        selectedCompartmentsPhieuXuatKho?.export_details?.some(
                          (c) => c.id === compartment.id
                        );

                      return (
                        <Grid
                          size={{ xs: 12, sm: 6, md: 4 }}
                          key={compartment.id}
                        >
                          <Card
                            variant="outlined"
                            sx={{
                              borderRadius: 2,
                              border: (theme) =>
                                isSelected
                                  ? `2px solid ${theme.palette.primary.main}`
                                  : `1px solid ${theme.palette.divider}`,
                              backgroundColor: (theme) =>
                                isSelected
                                  ? theme.palette.mode === "dark"
                                    ? theme.palette.primary.dark + "20"
                                    : theme.palette.primary.light + "20"
                                  : theme.palette.background.paper,
                              cursor: "pointer",
                              "&:hover": {
                                borderColor: (theme) =>
                                  theme.palette.primary.main,
                                backgroundColor: (theme) =>
                                  isSelected
                                    ? theme.palette.mode === "dark"
                                      ? theme.palette.primary.dark + "30"
                                      : theme.palette.primary.light + "30"
                                    : theme.palette.mode === "dark"
                                    ? theme.palette.background.default
                                    : theme.palette.grey[50],
                              },
                            }}
                            onClick={(e) => {
                              // Ngăn event propagation khi click vào checkbox
                              if (e.target.type === "checkbox") return;
                              handleCompartmentTogglePhieuXuatKho(
                                compartment,
                                !isSelected,
                                formDialogPhieuXuatKho?.export
                              );
                            }}
                          >
                            <CardContent sx={{ p: 2 }}>
                              <FormControlLabel
                                control={
                                  <Checkbox
                                    checked={isSelected}
                                    onChange={(e) => {
                                      e.stopPropagation();
                                      handleCompartmentTogglePhieuXuatKho(
                                        compartment,
                                        e.target.checked,
                                        formDialogPhieuXuatKho?.export
                                      );
                                    }}
                                    disabled={formLoading}
                                    color="primary"
                                  />
                                }
                                label={
                                  <Box>
                                    <Typography
                                      variant="subtitle1"
                                      fontWeight="bold"
                                      color="primary"
                                    >
                                      Ngăn{" "}
                                      {
                                        formDialogPhieuXuatKho?.export?.vehicle?.vehicle_compartments?.find(
                                          (c) =>
                                            c.id === compartment.compartment_id
                                        )?.slot_number
                                      }
                                    </Typography>
                                    {/* <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Dung tích: {compartment.capacity}L
                                  </Typography> */}
                                  </Box>
                                }
                                onClick={(e) => e.stopPropagation()}
                                sx={{
                                  width: "100%",
                                  m: 0,
                                  "& .MuiFormControlLabel-label": {
                                    width: "100%",
                                  },
                                }}
                              />
                            </CardContent>
                          </Card>
                        </Grid>
                      );
                    }
                  )}
                </Grid>
              ) : (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontStyle: "italic" }}
                >
                  Vui lòng chọn phương tiện để hiển thị các ngăn xe
                </Typography>
              )}
            </Box>
            {/* tạo một ô combobox để chọn khách hàng */}
            <Box sx={{ mb: 3 }}>
              <Typography
                variant="h6"
                sx={{ mb: 2, color: "primary.main", fontWeight: 600 }}
              >
                Chọn khách hàng
              </Typography>
              <FormControl fullWidth>
                <InputLabel id="customer-label">Khách hàng</InputLabel>
                <Select
                  labelId="customer-label"
                  id="customer-select"
                  value={
                    form.customer_id !== undefined && form.customer_id !== null
                      ? form.customer_id
                      : ""
                  }
                  label="Khách hàng"
                  onChange={(e) =>
                    setForm({ ...form, customer_id: e.target.value })
                  }
                >
                  {customers.map((customer) => (
                    <MenuItem key={customer.id} value={customer.id}>
                      {customer.customer_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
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
              onClick={() => handleFormPhieuXuatKhoClose()}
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
              disabled={formLoading || form.customer_id === ""}
              sx={{
                borderRadius: 2,
                px: 3,
                py: 1,
                boxShadow: "0 2px 8px rgba(25, 118, 210, 0.3)",
              }}
            >
              {formLoading ? <CircularProgress size={20} /> : "In phiếu"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
