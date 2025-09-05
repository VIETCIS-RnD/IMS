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
  Tabs,
  Tab,
} from "@mui/material";
import {
  IconEdit,
  IconTrash,
  IconPlus,
  IconMinus,
  IconEye,
} from "@tabler/icons-react";
import AddIcon from "@mui/icons-material/Add";
import ReactDOM from "react-dom";
import {
  getFetcher,
  postFetcher,
  putFetcher,
  deleteFetcher,
} from "@/app/api/globalFetcher";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";
import { useAuth } from "@/app/context/AuthContext";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import {
  IconFileZip,
  IconFile,
  IconFileUpload,
  IconFileX,
  IconFileCheck,
  IconFilePlus,
  IconFileMinus,
} from "@tabler/icons-react";
// API functions
const fetchInventoryImports = async (page, pageSize, search) => {
  const url = `/api/inventory-imports?page=${
    page + 1
  }&page_size=${pageSize}&search=${search || ""}`;
  const data = await getFetcher(url);
  if (!data)
    throw new Error("Lỗi khi tải danh sách nhập kho hoặc chưa đăng nhập");
  return data;
};

const fetchInventoryImportById = async (id) => {
  const url = `/api/inventory-imports/${id}`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải chi tiết nhập kho");
  return data;
};
const jpgLogo = "/images/file-logos/jpg-logo.png";
const pdfLogo = "/images/file-logos/pdf-logo.png";
const docLogo = "/images/file-logos/docx-logo.png";
const xlsLogo = "/images/file-logos/excel-logo.png";
const zipLogo = "/images/file-logos/zip-logo.png";
const txtLogo = "/images/file-logos/notepad-logo.png";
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

const fetchSuppliers = async () => {
  const url = `/api/suppliers/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách nhà cung cấp");
  return { data };
};

const createInventoryImport = async (importData) => {
  const data = await postFetcher("/api/inventory-imports", importData);
  if (!data) throw new Error("Lỗi khi tạo nhập kho");
  return data;
};

const updateInventoryImport = async (id, importData) => {
  const data = await putFetcher(`/api/inventory-imports/${id}`, importData);
  if (!data) throw new Error("Lỗi khi cập nhật nhập kho");
  return data;
};

const deleteInventoryImport = async (id) => {
  await deleteFetcher(`/api/inventory-imports/${id}`);
  return true;
};

const getNextImportNumber = async (importDate) => {
  const url = `/api/inventory-imports/next-import/${importDate}`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi lấy số nhập kho tiếp theo");
  return data.next_import;
};

// File API functions
const getFilesByInventoryImport = async (inventoryImportId) => {
  const url = `/api/file-upload/inventory-import/${inventoryImportId}`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách file");
  return data;
};

const deleteFile = async (fileId) => {
  await deleteFetcher(`/api/file-upload/${fileId}`);
  return true;
};

const downloadFile = async (fileId, token) => {
  try {
    // Sử dụng fetch với Authorization header
    const response = await fetch(`/api/file-upload/download/${fileId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Lấy blob từ response
    const blob = await response.blob();

    // Tạo URL cho blob
    const url = window.URL.createObjectURL(blob);

    // Lấy tên file từ response header hoặc tạo tên mặc định
    const contentDisposition = response.headers.get("content-disposition");
    let filename = "download";

    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="(.+)"/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }

    // Tạo link để download
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();

    // Cleanup
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error("Error downloading file:", error);
    alert("Lỗi khi tải xuống file: " + error.message);
  }
};

export default function InventoryImportManagementPage() {
  const { getAccessToken } = useAuth();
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
  const [formDialog, setFormDialog] = useState({ open: false, import: null });
  const [detailDialog, setDetailDialog] = useState({
    open: false,
    import: null,
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Helper function để hiển thị snackbar
  const showSnackbar = (message, severity = "success") => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  // Helper function để đóng snackbar
  const closeSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // Master data
  const [vehicles, setVehicles] = useState([]);
  const [workShifts, setWorkShifts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Form state
  const [form, setForm] = useState({
    work_shift_id: "",
    branch_id: "",
    vehicle_id: "",
    supplier_id: "",
    voucher_date: new Date().toISOString().slice(0, 16),
    import_date: new Date().toISOString().slice(0, 16),
    import_no: "",
    import_code: "",
    trans_type: 1,
    source_product: 1,
    note: "",
    import_details: [],
    import_detail_compartments: [],
    files_list: [], // List of file names
  });

  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  // File state
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  // Quyền
  const canCreate = useHasPermission("inventory_import", "create");
  const canUpdate = useHasPermission("inventory_import", "update");
  const canDelete = useHasPermission("inventory_import", "delete");

  const openMenu = Boolean(anchorEl);
  const isEditMode = Boolean(formDialog.import);

  const handleMenuClick = (event, row) => {
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuRow(null);
  };

  const handleAdd = async () => {
    try {
      // Tìm ca làm việc mới nhất (có ID lớn nhất)
      const sortedWorkShifts = [...workShifts].sort((a, b) => b.id - a.id);
      const latestWorkShift =
        sortedWorkShifts.length > 0 ? sortedWorkShifts[0] : null;

      // Tìm chi nhánh đầu tiên
      const firstBranch = branches.length > 0 ? branches[0] : null;

      // Tìm nhà cung cấp đầu tiên
      const firstSupplier = suppliers.length > 0 ? suppliers[0] : null;

      // Lấy số nhập kho tiếp theo cho ngày hiện tại
      const nextImportNumber = await getNextImportNumber(
        new Date().toISOString().slice(0, 10)
      );

      setForm({
        work_shift_id: latestWorkShift ? latestWorkShift.id : "",
        branch_id: firstBranch ? firstBranch.id : "",
        vehicle_id: "",
        supplier_id: firstSupplier ? firstSupplier.id : "",
        voucher_date: new Date().toISOString().slice(0, 16),
        import_date: new Date().toISOString().slice(0, 16),
        import_no: nextImportNumber,
        import_code: "",
        trans_type: 1,
        source_product: 1,
        note: "",
        files: "",
        import_details: [],
        import_detail_compartments: [],
      });
      setSelectedVehicle(null);
      setActiveTab(0);
      setFormDialog({ open: true, import: null });
    } catch (error) {
      showSnackbar(error.message, "error");
    }
  };

  const handleEdit = async (importItem) => {
    try {
      const detail = await fetchInventoryImportById(importItem.id);
      setForm({
        work_shift_id: detail.work_shift_id,
        branch_id: detail.branch_id,
        vehicle_id: detail.vehicle_id,
        supplier_id: detail.supplier_id,
        voucher_date: detail.voucher_date.slice(0, 16),
        import_date: detail.import_date.slice(0, 16),
        import_no: detail.import_no || "",
        import_code: detail.import_code,
        trans_type: detail.trans_type,
        source_product: detail.source_product,
        note: detail.note || "",
        files: detail.files || "",
        import_details: detail.import_details || [],
        import_detail_compartments: detail.import_detail_compartments || [],
      });
      setSelectedVehicle(detail.vehicle);
      setActiveTab(0);
      setFormDialog({ open: true, import: detail });
    } catch (error) {
      showSnackbar(error.message, "error");
    }
  };

  const handleViewDetail = async (importItem) => {
    try {
      const detail = await fetchInventoryImportById(importItem.id);
      setDetailDialog({ open: true, import: detail });
    } catch (error) {
      showSnackbar(error.message, "error");
    }
  };

  const handleFormClose = (success, msg, severity = "success") => {
    setFormDialog({ open: false, import: null });
    if (msg) showSnackbar(msg, severity);
    if (success) {
      loadData();
      // Reload master data để cập nhật trạng thái vehicle
      loadMasterData();
    }
    // Reset file states
    setUploadedFiles([]);
    setSelectedFiles([]);
    setActiveTab(0);
    setForm((prev) => ({
      ...prev,
      files_list: [],
    }));
  };

  const handleDeleteClick = (importItem) => {
    setDeleteId(importItem.id);
    setConfirmOpen(true);
    handleMenuClose();
  };

  const handleDelete = async () => {
    try {
      await deleteInventoryImport(deleteId);
      showSnackbar("Xoá nhập kho thành công", "success");
      loadData();
      // Reload master data để cập nhật trạng thái vehicle
      loadMasterData();
    } catch (e) {
      showSnackbar(e.message, "error");
    }
    setConfirmOpen(false);
    setDeleteId(null);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchInventoryImports(page, pageSize, search);
      setRows(data.data || []);
      setRowCount(data.total || 0);
    } catch (e) {
      setRows([]);
      setRowCount(0);
      showSnackbar(e.message, "error");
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
        suppliersData,
      ] = await Promise.all([
        fetchVehicles(),
        fetchWorkShifts(),
        fetchBranches(),
        fetchProducts(),
        fetchSuppliers(),
      ]);

      setVehicles(vehiclesData.data || []);
      setWorkShifts(workShiftsData.data || []);
      setBranches(branchesData.data || []);
      setProducts(productsData.data || []);
      setSuppliers(suppliersData.data || []);
    } catch (error) {
      showSnackbar(error.message, "error");
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    // Khi chọn xe, load thông tin xe và reset import details
    if (name == "vehicle_id" && value) {
      // Tìm vehicle trong danh sách đầy đủ (không filter)
      const vehicle = vehicles.find((v) => v.id == parseInt(value));
      if (vehicle) {
        setSelectedVehicle(vehicle);
        // Reset import details khi chọn xe mới
        setForm((prev) => ({
          ...prev,
          import_details: [],
          import_detail_compartments: [],
        }));
      }
    }
  };

  // File upload handlers
  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files);
    setSelectedFiles(files);

    // Add file names to form state
    const fileNames = files.map((file) => file.name);
    setForm((prev) => ({
      ...prev,
      files_list: [...(prev.files_list || []), ...fileNames],
    }));
  };

  const handleFileRemove = (index) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
    setForm((prev) => ({
      ...prev,
      files_list: (prev.files_list || []).filter((_, i) => i !== index),
    }));
  };

  const handleFileDelete = async (fileId) => {
    try {
      await deleteFile(fileId);
      showSnackbar("Xóa file thành công", "success");
      await loadFiles();
    } catch (error) {
      showSnackbar(error.message, "error");
    }
  };

  const loadFiles = async () => {
    if (!formDialog.import?.id) return;

    try {
      const result = await getFilesByInventoryImport(formDialog.import.id);
      setUploadedFiles(result.files || []);
    } catch (error) {
      console.error("Error loading files:", error);
      setUploadedFiles([]);
    }
  };

  const handleDetailChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      import_details: prev.import_details.map((detail, i) =>
        i == index ? { ...detail, [field]: value } : detail
      ),
    }));
  };

  const addDetail = () => {
    setForm((prev) => ({
      ...prev,
      import_details: [
        ...prev.import_details,
        {
          product_id: "",
          temperature: 0,
          density: 0,
          vcf: 0,
          wcf: 0,
          quantity: 0,
          ltt: 0,
          l15: 0,
          kilogram: 0,
          appraisal_date: null,
          ltt_appraisal: 0,
          l15_appraisal: 0,
          kilogram_appraisal: 0,
        },
      ],
    }));
  };

  const handleCompartmentToggle = (compartment, checked) => {
    if (checked) {
      // Thêm ngăn xe vào import detail compartments
      setForm((prev) => {
        const newImportDetailCompartments = [
          ...prev.import_detail_compartments,
          {
            compartment_id: compartment.id,
            vehicle_id: parseInt(form.vehicle_id),
            quantity: 0,
          },
        ];
        return {
          ...prev,
          import_detail_compartments: newImportDetailCompartments,
        };
      });
    } else {
      // Xóa ngăn xe khỏi import detail compartments
      setForm((prev) => {
        const newImportDetailCompartments =
          prev.import_detail_compartments.filter(
            (detail) => detail.compartment_id !== compartment.id
          );
        return {
          ...prev,
          import_detail_compartments: newImportDetailCompartments,
        };
      });
    }
  };

  const removeDetail = (index) => {
    setForm((prev) => ({
      ...prev,
      import_details: prev.import_details.filter((_, i) => i !== index),
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      if (isEditMode) {
        // Khi edit, gửi data thông thường
        const submitData = {
          ...form,
          work_shift_id: parseInt(form.work_shift_id),
          branch_id: parseInt(form.branch_id),
          vehicle_id: parseInt(form.vehicle_id),
          supplier_id: parseInt(form.supplier_id),
          trans_type: parseInt(form.trans_type),
          source_product: parseInt(form.source_product),
          import_details: form.import_details.map((detail) => ({
            ...detail,
            product_id: parseInt(detail.product_id),
            temperature: parseFloat(detail.temperature) || null,
            density: parseFloat(detail.density) || null,
            vcf: parseFloat(detail.vcf) || null,
            wcf: parseFloat(detail.wcf) || null,
            quantity: parseFloat(detail.quantity) || null,
            ltt: parseFloat(detail.ltt) || null,
            l15: parseFloat(detail.l15) || null,
            kilogram: parseFloat(detail.kilogram) || null,
            appraisal_date: detail.appraisal_date || null,
            ltt_appraisal: parseFloat(detail.ltt_appraisal) || null,
            l15_appraisal: parseFloat(detail.l15_appraisal) || null,
            kilogram_appraisal: parseFloat(detail.kilogram_appraisal) || null,
          })),
          import_detail_compartments: form.import_detail_compartments.map(
            (compartment) => ({
              ...compartment,
              compartment_id: parseInt(compartment.compartment_id),
              vehicle_id: parseInt(compartment.vehicle_id),
              quantity: parseFloat(compartment.quantity) || 0,
            })
          ),
        };

        await updateInventoryImport(formDialog.import.id, submitData);
        handleFormClose(true, "Cập nhật nhập kho thành công");
      } else {
        // Khi tạo mới, gửi FormData với file
        if (
          form.import_details.length == 0 ||
          form.import_detail_compartments.length == 0
        ) {
          showSnackbar("Vui lòng thêm mẫu nhập kho", "error");
          return;
        }
        const formData = new FormData();

        // Thêm các field cơ bản
        formData.append("work_shift_id", parseInt(form.work_shift_id));
        formData.append("branch_id", parseInt(form.branch_id));
        formData.append("vehicle_id", parseInt(form.vehicle_id));
        formData.append("supplier_id", parseInt(form.supplier_id));
        formData.append("trans_type", parseInt(form.trans_type));
        formData.append("source_product", parseInt(form.source_product));
        formData.append("voucher_date", form.voucher_date);
        formData.append("import_date", form.import_date);
        formData.append("import_code", form.import_code);
        formData.append("note", form.note || "");

        // Thêm import details
        formData.append(
          "import_details",
          JSON.stringify(
            form.import_details.map((detail) => ({
              ...detail,
              product_id: parseInt(detail.product_id),
              temperature: parseFloat(detail.temperature) || null,
              density: parseFloat(detail.density) || null,
              vcf: parseFloat(detail.vcf) || null,
              wcf: parseFloat(detail.wcf) || null,
              quantity: parseFloat(detail.quantity) || null,
              ltt: parseFloat(detail.ltt) || null,
              l15: parseFloat(detail.l15) || null,
              kilogram: parseFloat(detail.kilogram) || null,
              appraisal_date: detail.appraisal_date || null,
              ltt_appraisal: parseFloat(detail.ltt_appraisal) || null,
              l15_appraisal: parseFloat(detail.l15_appraisal) || null,
              kilogram_appraisal: parseFloat(detail.kilogram_appraisal) || null,
            }))
          )
        );

        // Thêm import detail compartments
        formData.append(
          "import_detail_compartments",
          JSON.stringify(
            form.import_detail_compartments.map((compartment) => ({
              ...compartment,
              compartment_id: parseInt(compartment.compartment_id),
              vehicle_id: parseInt(compartment.vehicle_id),
              quantity: parseFloat(compartment.quantity) || 0,
            }))
          )
        );

        // Thêm files
        selectedFiles.forEach((file) => {
          formData.append("files", file);
        });

        // Gọi API tạo inventory import với file
        const token = getAccessToken();
        const response = await fetch("/api/inventory-imports/with-files", {
          method: "POST",
          headers: {
            // Không set Content-Type để browser tự set cho FormData
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || "Lỗi khi tạo nhập kho");
        }

        handleFormClose(true, "Tạo nhập kho thành công");
      }
    } catch (error) {
      showSnackbar(error.message, "error");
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

  // Load files when editing
  useEffect(() => {
    if (formDialog.import?.id) {
      loadFiles();
    }
  }, [formDialog.import?.id]);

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
              Quản lý nhập kho
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              disabled={!canCreate}
              sx={{ display: "flex", alignItems: "center", height: "100%" }}
            >
              Thêm nhập kho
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
            Danh sách nhập kho
          </Typography>
          <Box width={400}>
            <TextField
              fullWidth
              placeholder="Tìm kiếm theo mã nhập kho..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Box>
        </Stack>

        {/* Table */}
        <TableContainer>
          <Table size="medium"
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
        }}>
            <TableHead>
              <TableRow>
                <TableCell>Mã nhập kho</TableCell>
                <TableCell>Ngày nhập</TableCell>
                <TableCell>Xe</TableCell>
                <TableCell>Ca làm việc</TableCell>
                <TableCell>Chi nhánh</TableCell>
                <TableCell>Nhà cung cấp</TableCell>
                <TableCell>Loại giao dịch</TableCell>
                <TableCell>Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.import_code}</TableCell>
                  <TableCell>{formatDateOnly(row.import_date)}</TableCell>
                  <TableCell>{row.vehicle?.license_plate || "N/A"}</TableCell>
                  <TableCell>
                    {row.work_shift
                      ? `Ca ${row.work_shift.shift_number} - ${new Date(
                          row.work_shift.shift_date
                        ).toLocaleDateString("vi-VN")}`
                      : `Ca ${row.work_shift_id}`}
                  </TableCell>
                  <TableCell>
                    {row.branch?.branch_name || `Chi nhánh ${row.branch_id}`}
                  </TableCell>
                  <TableCell>{row.supplier?.supplier_name || "N/A"}</TableCell>
                  <TableCell>
                    {row.trans_type == 1 ? "Nhập bộ" : "Nhập thủy"}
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
      </Box>

      {/* Menu */}
      <Menu
        anchorEl={anchorEl}
        open={openMenu}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <MenuItem onClick={() => handleViewDetail(menuRow)}>
          <IconEye size={16} style={{ marginRight: 8 }} />
          Xem chi tiết
        </MenuItem>
        {canUpdate && (
          <MenuItem onClick={() => handleEdit(menuRow)}>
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

      {/* Confirm Delete Dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa nhập kho này không? Hành động này không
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

      {/* Form Dialog */}
      <Dialog
        open={formDialog.open}
        onClose={() => handleFormClose()}
        maxWidth="100%"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            maxHeight: "90vh",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <form
          onSubmit={handleFormSubmit}
          style={{ height: "100%", overflowY: "hidden" }}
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
            {isEditMode ? "Cập nhật nhập kho" : "Tạo nhập kho mới"}
          </DialogTitle>
          <DialogContent
            sx={{
              pt: 3,
              pb: 2,
              flex: 1,
              overflowY: "auto",
              maxHeight: "calc(90vh - 120px)",
            }}
          >
            <Box>
              <Box sx={{ mb: 3, mt: 2 }}>
                <Typography
                  variant="h6"
                  sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                >
                  Thông tin chung
                </Typography>
                <Grid container spacing={3}>
                  <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                    <FormControl fullWidth required>
                      <InputLabel>Loại giao dịch</InputLabel>
                      <Select
                        name="trans_type"
                        value={form.trans_type}
                        onChange={handleFormChange}
                        label="Loại giao dịch"
                        disabled={formLoading}
                      >
                        <MenuItem value={1}>Nhập bộ</MenuItem>
                        <MenuItem value={2}>Nhập thủy</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                    <FormControl fullWidth required>
                      <InputLabel>Ca làm việc</InputLabel>
                      <Select
                        name="work_shift_id"
                        value={form.work_shift_id}
                        onChange={handleFormChange}
                        label="Ca làm việc"
                        disabled={formLoading}
                      >
                        {workShifts.map((shift) => (
                          <MenuItem key={shift.id} value={shift.id}>
                            Ca {shift.shift_number} -{" "}
                            {new Date(shift.shift_date).toLocaleDateString(
                              "vi-VN"
                            )}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                    <FormControl fullWidth required>
                      <InputLabel>Chi nhánh</InputLabel>
                      <Select
                        name="branch_id"
                        value={form.branch_id}
                        onChange={handleFormChange}
                        label="Chi nhánh"
                        disabled={formLoading}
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
                    <FormControl fullWidth required>
                      <InputLabel>Nhà cung cấp</InputLabel>
                      <Select
                        name="supplier_id"
                        value={form.supplier_id}
                        onChange={handleFormChange}
                        label="Nhà cung cấp"
                        disabled={formLoading}
                      >
                        {suppliers.map((supplier) => (
                          <MenuItem key={supplier.id} value={supplier.id}>
                            {supplier.supplier_name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <DatePicker
                        label="Ngày chứng từ"
                        value={form.voucher_date ? dayjs(form.voucher_date) : null}
                        onChange={(newValue) => {
                          setForm((prev) => ({
                            ...prev,
                            voucher_date: newValue
                              ? newValue.format("YYYY-MM-DDTHH:mm")
                              : "",
                          }));
                        }}
                        format="DD/MM/YYYY"
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            required: true,
                            disabled: formLoading,
                          },
                        }}
                      />
                    </LocalizationProvider>
                  </Grid>
                  <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <DatePicker
                        label="Ngày nhập kho"
                        value={form.import_date ? dayjs(form.import_date) : null}
                        onChange={(newValue) => {
                          setForm((prev) => ({
                            ...prev,
                            import_date: newValue
                              ? newValue.format("YYYY-MM-DDTHH:mm")
                              : "",
                          }));
                        }}
                        format="DD/MM/YYYY"
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            required: true,
                            disabled: formLoading,
                          },
                        }}
                      />
                    </LocalizationProvider>
                  </Grid>
                  <Grid item size={{ xs: 12, sm: 6, md: 4 }}>
                    <TextField
                      name="import_no"
                      label="Số nhập kho"
                      value={form.import_no || ""}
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
                      name="import_code"
                      label="Mã nhập kho"
                      value={form.import_code || ""}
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
                    <FormControl fullWidth required>
                      <InputLabel>Nguồn hàng</InputLabel>
                      <Select
                        name="source_product"
                        value={form.source_product}
                        onChange={handleFormChange}
                        label="Nguồn hàng"
                        disabled={formLoading}
                      >
                        <MenuItem value={1}>Nhập khẩu</MenuItem>
                        <MenuItem value={2}>Trong nước</MenuItem>
                        <MenuItem value={3}>Khác</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item size={{ xs: 12 }}>
                    <TextField
                      name="note"
                      label="Ghi chú"
                      value={form.note}
                      onChange={handleFormChange}
                      disabled={formLoading}
                      fullWidth
                      multiline
                      rows={3}
                      variant="outlined"
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                          padding: 0,
                        },
                      }}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* Import Details with Tabs */}
              <Box sx={{ mb: 3 }}>
                <Tabs
                  value={activeTab}
                  onChange={(e, newValue) => setActiveTab(newValue)}
                  variant="scrollable"
                  scrollButtons="auto"
                  sx={{
                    borderBottom: 1,
                    borderColor: "divider",
                    mb: 2,
                  }}
                >
                  <Tab label="Sản phẩm" />
                  <Tab label="Kiểm định" />
                  <Tab label="Phương tiện" />
                  <Tab label="Tệp đính kèm" />
                </Tabs>

                {/* Tab 1: Chi tiết sản phẩm */}
                {activeTab === 0 && (
                  <Box>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={2}
                    >
                      <Typography
                        variant="h6"
                        sx={{ color: "#1976d2", fontWeight: 600 }}
                      >
                        Sản phẩm
                      </Typography>
                      <Button
                        startIcon={<IconPlus size={16} />}
                        onClick={addDetail}
                        disabled={formLoading}
                        variant="outlined"
                        size="small"
                      >
                        Thêm sản phẩm
                      </Button>
                    </Stack>

                    {form.import_details.length > 0 && (
                      <TableContainer
                        component={Paper}
                        sx={{
                          maxHeight: 400,
                          overflow: "auto",
                          border: "1px solid #e0e0e0",
                          borderRadius: 2,
                        }}
                      >
                        <Table size="small" stickyHeader>
                          <TableHead>
                            <TableRow>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "60px" }}
                              >
                                STT
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "200px" }}
                              >
                                Sản phẩm
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                Nhiệt độ
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                Tỷ trọng
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                VCF
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                WCF
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                Số lượng
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                LTT
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                L15
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                Kilogram
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                Thao tác
                              </TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {form.import_details.map((detail, index) => (
                              <TableRow key={index}>
                                <TableCell>{index + 1}</TableCell>
                                <TableCell>
                                  <FormControl fullWidth size="small">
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
                                      required
                                    >
                                      <MenuItem value="">
                                        Chọn sản phẩm
                                      </MenuItem>
                                      {products.map((product) => (
                                        <MenuItem
                                          key={product.id}
                                          value={product.id}
                                        >
                                          {product.product_name}
                                        </MenuItem>
                                      ))}
                                    </Select>
                                  </FormControl>
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.temperature ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "temperature",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.density ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "density",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.vcf ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "vcf",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail.wcf ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "wcf",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.quantity ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "quantity",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.ltt ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "ltt",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.l15 ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "l15",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.kilogram ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "kilogram",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <IconButton
                                    size="small"
                                    onClick={() => removeDetail(index)}
                                    disabled={formLoading}
                                    color="error"
                                  >
                                    <IconTrash size={16} />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>
                )}

                {/* Tab 2: Kiểm định */}
                {activeTab === 1 && (
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                    >
                      Kiểm định
                    </Typography>

                    {form.import_details.length > 0 && (
                      <TableContainer
                        component={Paper}
                        sx={{
                          maxHeight: 400,
                          overflow: "auto",
                          border: "1px solid #e0e0e0",
                          borderRadius: 2,
                        }}
                      >
                        <Table size="small" stickyHeader>
                          <TableHead>
                            <TableRow>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "60px" }}
                              >
                                STT
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "200px" }}
                              >
                                Sản phẩm
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "120px" }}
                              >
                                Ngày kiểm định
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                LTT
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                L15
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: 600, minWidth: "100px" }}
                              >
                                Kilogram
                              </TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {form.import_details.map((detail, index) => (
                              <TableRow key={index}>
                                <TableCell>{index + 1}</TableCell>
                                <TableCell>
                                  <Typography variant="body2">
                                    {products.find(
                                      (p) => p.id === detail.product_id
                                    )?.product_name || "Chưa chọn sản phẩm"}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <LocalizationProvider
                                    dateAdapter={AdapterDayjs}
                                  >
                                    <DatePicker
                                      value={
                                        detail.appraisal_date
                                          ? dayjs(detail.appraisal_date)
                                          : null
                                      }
                                      onChange={(newValue) => {
                                        handleDetailChange(
                                          index,
                                          "appraisal_date",
                                          newValue
                                            ? newValue
                                                .format("YYYY-MM-DDTHH:mm")
                                                .slice(0, 16)
                                            : null
                                        );
                                      }}
                                      format="DD/MM/YYYY"
                                      slotProps={{
                                        textField: {
                                          size: "small",
                                          fullWidth: true,
                                          disabled: formLoading,
                                        },
                                      }}
                                    />
                                  </LocalizationProvider>
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.ltt_appraisal ?? ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "ltt_appraisal",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.l15_appraisal || ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "l15_appraisal",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={detail?.kilogram_appraisal || ""}
                                    onChange={(e) =>
                                      handleDetailChange(
                                        index,
                                        "kilogram_appraisal",
                                        e.target.value
                                      )
                                    }
                                    disabled={formLoading}
                                    inputProps={{ step: 0.01 }}
                                  />
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>
                )}

                {/* Tab 3: Chi tiết ngăn xe */}
                {activeTab === 2 && (
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                    >
                      Phương tiện
                    </Typography>

                    {/* Select xe cho tab ngăn xe */}
                    <Box sx={{ mb: 3 }}>
                      <Autocomplete
                        options={vehicles.filter((vehicle) => {
                          // Khi edit, hiển thị xe rảnh + xe đang được sử dụng bởi record này
                          // Khi tạo mới, chỉ hiển thị xe rảnh
                          if (isEditMode) {
                            return (
                              vehicle.status == 1 ||
                              vehicle.id == formDialog.import?.vehicle_id
                            );
                          } else {
                            return vehicle.status == 1; // Chỉ hiển thị xe rảnh
                          }
                        })}
                        getOptionLabel={(option) =>
                          `${option.license_plate} - ${
                            option.driver_name || "N/A"
                          }`
                        }
                        value={
                          vehicles.find(
                            (vehicle) => vehicle.id == form.vehicle_id
                          ) || null
                        }
                        onChange={(event, newValue) => {
                          setForm((prev) => ({
                            ...prev,
                            vehicle_id: newValue ? newValue.id : "",
                          }));

                          // Khi chọn xe, load thông tin xe và reset import detail compartments
                          if (newValue) {
                            setSelectedVehicle(newValue);
                            setForm((prev) => ({
                              ...prev,
                              import_detail_compartments: [],
                            }));
                          } else {
                            setSelectedVehicle(null);
                          }
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Chọn xe"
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
                    </Box>

                    {selectedVehicle &&
                      selectedVehicle.vehicle_compartments && (
                        <Grid container spacing={2}>
                          {selectedVehicle.vehicle_compartments.map(
                            (compartment) => {
                              const compartmentDetail =
                                form.import_detail_compartments.find(
                                  (detail) =>
                                    detail.compartment_id == compartment.id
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
                                      border: compartmentDetail
                                        ? "2px solid #1976d2"
                                        : "1px solid #e3f2fd",
                                      backgroundColor: compartmentDetail
                                        ? "#e3f2fd"
                                        : "#fafbfc",
                                    }}
                                  >
                                    <CardContent sx={{ p: 2 }}>
                                      <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1}
                                      >
                                        <Checkbox
                                          checked={!!compartmentDetail}
                                          onChange={(e) =>
                                            handleCompartmentToggle(
                                              compartment,
                                              e.target.checked
                                            )
                                          }
                                          size="small"
                                        />
                                        <Box flex={1}>
                                          <Typography
                                            variant="subtitle2"
                                            fontWeight={600}
                                          >
                                            Ngăn {compartment.slot_number}
                                          </Typography>
                                          <Typography
                                            variant="body2"
                                            color="text.secondary"
                                          >
                                            Dung tích: {compartment.capacity} L
                                          </Typography>
                                          {compartmentDetail && (
                                            <TextField
                                              label="Số lượng"
                                              type="number"
                                              value={
                                                compartmentDetail.quantity || 0
                                              }
                                              onChange={(e) => {
                                                setForm((prev) => ({
                                                  ...prev,
                                                  import_detail_compartments:
                                                    prev.import_detail_compartments.map(
                                                      (detail) =>
                                                        detail.compartment_id ==
                                                        compartment.id
                                                          ? {
                                                              ...detail,
                                                              quantity:
                                                                e.target.value,
                                                            }
                                                          : detail
                                                    ),
                                                }));
                                              }}
                                              size="small"
                                              fullWidth
                                              sx={{
                                                mt: 2,
                                                backgroundColor: "#FFFFFF",
                                                borderRadius: 2,
                                              }}
                                              required
                                              inputProps={{
                                                step: 0.01,
                                                min: 0.01,
                                                max: compartment.capacity,
                                              }}
                                            />
                                          )}
                                        </Box>
                                      </Stack>
                                    </CardContent>
                                  </Card>
                                </Grid>
                              );
                            }
                          )}
                        </Grid>
                      )}

                    {(!selectedVehicle ||
                      !selectedVehicle.vehicle_compartments ||
                      selectedVehicle.vehicle_compartments.length == 0) && (
                      <Typography
                        color="text.secondary"
                        textAlign="center"
                        py={4}
                      >
                        {!selectedVehicle
                          ? "Vui lòng chọn xe để xem thông tin ngăn xe"
                          : "Xe này không có ngăn xe nào"}
                      </Typography>
                    )}
                  </Box>
                )}

                {/* Tab 4: Tệp đính kèm */}
                {activeTab === 3 && (
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                    >
                      Tệp đính kèm
                    </Typography>

                    {/* File selection section */}
                    <Box sx={{ mb: 3 }}>
                      <Stack
                        direction="row"
                        spacing={2}
                        alignItems="center"
                        mb={2}
                      >
                        <input
                          type="file"
                          multiple
                          onChange={handleFileSelect}
                          style={{ display: "none" }}
                          id="file-upload"
                          accept="*/*"
                        />
                        <label htmlFor="file-upload">
                          <Button
                            variant="outlined"
                            component="span"
                            startIcon={<IconPlus size={16} />}
                          >
                            Chọn file
                          </Button>
                        </label>
                      </Stack>

                      {selectedFiles.length > 0 && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="subtitle2" mb={1}>
                            Files đã chọn ({selectedFiles.length}):
                          </Typography>
                          <Grid container spacing={2}>
                            {selectedFiles.map((file, index) => (
                              <Grid
                                item
                                size={{ xs: 12, sm: 6, md: 4 }}
                                key={index}
                              >
                                <Card
                                  variant="outlined"
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    p: 1,
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    height: 100,
                                    boxSizing: "border-box",
                                    boxShadow: "none",
                                    borderRadius: 2,
                                    background: "#f5f5f5",
                                    position: "relative",
                                  }}
                                >
                                  <Box
                                    sx={{
                                      mr: 1,
                                      display: "flex",
                                      alignItems: "center",
                                    }}
                                  >
                                    {(() => {
                                      const ext = file.name
                                        .split(".")
                                        .pop()
                                        .toLowerCase();
                                      if (
                                        [
                                          "jpg",
                                          "jpeg",
                                          "png",
                                          "gif",
                                          "bmp",
                                          "webp",
                                        ].includes(ext)
                                      ) {
                                        return (
                                          <img
                                            src={jpgLogo}
                                            alt="jpg"
                                            style={{ width: 50, height: 50 }}
                                          />
                                        );
                                      }
                                      if (["pdf"].includes(ext)) {
                                        return (
                                          <img
                                            src={pdfLogo}
                                            alt="pdf"
                                            style={{ width: 50, height: 50 }}
                                          />
                                        );
                                      }
                                      if (["doc", "docx"].includes(ext)) {
                                        return (
                                          <img
                                            src={docLogo}
                                            alt="doc"
                                            style={{ width: 50, height: 50 }}
                                          />
                                        );
                                      }
                                      if (["xls", "xlsx"].includes(ext)) {
                                        return (
                                          <img
                                            src={xlsLogo}
                                            alt="xls"
                                            style={{ width: 50, height: 50 }}
                                          />
                                        );
                                      }
                                      if (["zip", "rar", "7z"].includes(ext)) {
                                        return (
                                          <img
                                            src={zipLogo}
                                            alt="zip"
                                            style={{ width: 50, height: 50 }}
                                          />
                                        );
                                      }
                                      if (["txt"].includes(ext)) {
                                        return (
                                          <img
                                            src={txtLogo}
                                            alt="zip"
                                            style={{ width: 50, height: 50 }}
                                          />
                                        );
                                      }
                                      return (
                                        <IconFile size={50} color="#757575" />
                                      );
                                    })()}
                                  </Box>
                                  <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography
                                      variant="body2"
                                      sx={{
                                        fontWeight: 500,
                                        maxWidth: "100%",
                                        wordBreak: "break-all",
                                        whiteSpace: "normal",
                                        overflowWrap: "break-word",
                                      }}
                                      title={file.name}
                                    >
                                      {file.name}
                                    </Typography>
                                  </Box>
                                  <IconButton
                                    size="small"
                                    sx={{
                                      position: "absolute",
                                      top: 2,
                                      right: 2,
                                      // color: "secondary.main",
                                    }}
                                    onClick={() => handleFileRemove(index)}
                                  >
                                    <IconFileX size={16} />
                                  </IconButton>
                                </Card>
                              </Grid>
                            ))}
                          </Grid>
                        </Box>
                      )}
                    </Box>

                    {/* Existing files list (for edit mode) */}
                    {isEditMode && (
                      <Box>
                        <Typography variant="subtitle2" mb={2}>
                          Files hiện tại:
                        </Typography>
                        {uploadedFiles.length > 0 ? (
                          <Table
                            size="small"
                            sx={{
                              mb: 2,
                              width: "100%",
                              tableLayout: "fixed",
                              border: "1px solid #e0e0e0",
                              "& .MuiTableCell-root": {
                                border: "1px solid #e0e0e0",
                                p: "6px 16px 6px 8px",
                                backgroundColor: "background.paper",
                              },
                              "& .MuiTableHead-root .MuiTableCell-root": {
                                fontWeight: 600,
                                backgroundColor: "#f5f5f5",
                              },
                            }}
                          >
                            <TableHead>
                              <TableRow>
                                <TableCell>Tên file</TableCell>
                                <TableCell>Ngày tạo</TableCell>
                                <TableCell align="right">Thao tác</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {uploadedFiles.map((file) => (
                                <TableRow key={file.id}>
                                  <TableCell>{file.file_name}</TableCell>
                                  <TableCell>
                                    {formatDateTime(file.created_at)}
                                  </TableCell>
                                  <TableCell align="right">
                                    <Stack
                                      direction="row"
                                      spacing={1}
                                      justifyContent="flex-end"
                                    >
                                      <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() =>
                                          downloadFile(
                                            file.id,
                                            getAccessToken()
                                          )
                                        }
                                        startIcon={<IconEye size={14} />}
                                      >
                                        Tải xuống
                                      </Button>
                                      <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        onClick={() =>
                                          handleFileDelete(file.id)
                                        }
                                        startIcon={<IconTrash size={14} />}
                                      >
                                        Xóa
                                      </Button>
                                    </Stack>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        ) : (
                          <Typography
                            color="text.secondary"
                            textAlign="center"
                            py={4}
                          >
                            Chưa có file nào được upload
                          </Typography>
                        )}
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            </Box>
          </DialogContent>
          <DialogActions
            sx={{
              borderTop: "1px solid",
              borderColor: "divider",
              p: 2,
              gap: 1,
            }}
          >
            <Button
              onClick={() => handleFormClose()}
              disabled={formLoading}
              variant="outlined"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={formLoading}
              variant="contained"
              startIcon={
                formLoading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : null
              }
            >
              {isEditMode ? "Cập nhật" : "Tạo"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog
        open={detailDialog.open}
        onClose={() => setDetailDialog({ open: false, import: null })}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            maxHeight: "90vh",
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
          Chi tiết nhập kho
        </DialogTitle>
        <DialogContent sx={{ pt: 3, pb: 2, mt: 2 }}>
          {detailDialog.import && (
            <Box>
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table
                  size="small"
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
                      whiteSpace: "nowrap",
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
                    },
                  }}
                >
                  <TableBody>
                    <TableRow>
                      <TableCell
                        variant="head"
                        sx={{
                          fontWeight: 600,
                          width: 180,
                          backgroundColor: (theme) =>
                            theme.palette.mode === "dark"
                              ? theme.palette.background.default
                              : "#f5f5f5",
                        }}
                      >
                        Mã nhập kho
                      </TableCell>
                      <TableCell>{detailDialog.import.import_code}</TableCell>
                      <TableCell
                        variant="head"
                        sx={{
                          fontWeight: 600,
                          width: 180,
                          backgroundColor: (theme) =>
                            theme.palette.mode === "dark"
                              ? theme.palette.background.default
                              : "#f5f5f5",
                        }}
                      >
                        Ngày nhập
                      </TableCell>
                      <TableCell>
                        {formatDateOnly(detailDialog.import.import_date)}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        variant="head"
                        sx={{
                          fontWeight: 600,
                          backgroundColor: (theme) =>
                            theme.palette.mode === "dark"
                              ? theme.palette.background.default
                              : "#f5f5f5",
                        }}
                      >
                        Xe
                      </TableCell>
                      <TableCell>
                        {detailDialog.import.vehicle?.license_plate || "N/A"}
                      </TableCell>
                      <TableCell
                        variant="head"
                        sx={{
                          fontWeight: 600,
                          backgroundColor: (theme) =>
                            theme.palette.mode === "dark"
                              ? theme.palette.background.default
                              : "#f5f5f5",
                        }}
                      >
                        Nhà cung cấp
                      </TableCell>
                      <TableCell>
                        {detailDialog.import.supplier?.supplier_name || "N/A"}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        variant="head"
                        sx={{
                          fontWeight: 600,
                          backgroundColor: (theme) =>
                            theme.palette.mode === "dark"
                              ? theme.palette.background.default
                              : "#f5f5f5",
                        }}
                      >
                        Ca làm việc
                      </TableCell>
                      <TableCell>
                        {detailDialog.import.work_shift
                          ? `Ca ${
                              detailDialog.import.work_shift.shift_number
                            } - ${new Date(
                              detailDialog.import.work_shift.shift_date
                            ).toLocaleDateString("vi-VN")}`
                          : `Ca ${detailDialog.import.work_shift_id}`}
                      </TableCell>
                      <TableCell
                        variant="head"
                        sx={{
                          fontWeight: 600,
                          backgroundColor: (theme) =>
                            theme.palette.mode === "dark"
                              ? theme.palette.background.default
                              : "#f5f5f5",
                        }}
                      >
                        Chi nhánh
                      </TableCell>
                      <TableCell>
                        {detailDialog.import.branch?.branch_name ||
                          `Chi nhánh ${detailDialog.import.branch_id}`}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>

              {detailDialog.import.import_details &&
                detailDialog.import.import_details.length > 0 && (
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                    >
                      Chi tiết sản phẩm
                    </Typography>
                    <TableContainer sx={{ overflowX: "auto" }}>
                      <Table
                        size="small"
                        sx={{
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
                            whiteSpace: "nowrap",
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
                          },
                        }}
                      >
                        <TableHead>
                          <TableRow>
                            <TableCell>Sản phẩm</TableCell>
                            <TableCell>Nhiệt độ</TableCell>
                            <TableCell>Tỷ trọng</TableCell>
                            <TableCell>VCF</TableCell>
                            <TableCell>WCF</TableCell>
                            <TableCell>Số lượng</TableCell>
                            <TableCell>LTT</TableCell>
                            <TableCell>L15</TableCell>
                            <TableCell>Kilogram</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {detailDialog.import.import_details.map(
                            (detail, index) => (
                              <TableRow key={index}>
                                <TableCell>
                                  {detail.product?.product_name || "N/A"}
                                </TableCell>
                                <TableCell>
                                  {detail.temperature || "N/A"}
                                </TableCell>
                                <TableCell>{detail.density || "N/A"}</TableCell>
                                <TableCell>{detail.vcf || "N/A"}</TableCell>
                                <TableCell>{detail.wcf || "N/A"}</TableCell>
                                <TableCell>
                                  {detail.quantity || "N/A"}
                                </TableCell>
                                <TableCell>{detail.ltt || "N/A"}</TableCell>
                                <TableCell>{detail.l15 || "N/A"}</TableCell>
                                <TableCell>
                                  {detail.kilogram || "N/A"}
                                </TableCell>
                              </TableRow>
                            )
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

              {detailDialog.import.import_details &&
                detailDialog.import.import_details.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                    >
                      Thông tin kiểm định
                    </Typography>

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
                          <TableCell>Sản phẩm</TableCell>
                          <TableCell>Ngày kiểm định</TableCell>
                          <TableCell>LTT</TableCell>
                          <TableCell>L15</TableCell>
                          <TableCell>Kilogram</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {detailDialog.import.import_details.map(
                          (detail, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                {detail.product?.product_name || "N/A"}
                              </TableCell>
                              <TableCell>
                                {detail.appraisal_date
                                  ? formatDateTime(detail.appraisal_date)
                                  : "N/A"}
                              </TableCell>
                              <TableCell>
                                {detail.ltt_appraisal || "N/A"}
                              </TableCell>
                              <TableCell>
                                {detail.l15_appraisal || "N/A"}
                              </TableCell>
                              <TableCell>
                                {detail.kilogram_appraisal || "N/A"}
                              </TableCell>
                            </TableRow>
                          )
                        )}
                      </TableBody>
                    </Table>
                  </Box>
                )}

              {detailDialog.import.import_detail_compartments &&
                detailDialog.import.import_detail_compartments.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                    >
                      Chi tiết ngăn xe
                    </Typography>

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
                          <TableCell>Ngăn xe</TableCell>
                          <TableCell>Dung tích (L)</TableCell>
                          <TableCell>Số lượng</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {detailDialog.import.import_detail_compartments.map(
                          (compartment, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                Ngăn{" "}
                                {compartment.compartment?.slot_number || "N/A"}
                              </TableCell>
                              <TableCell>
                                {compartment.compartment?.capacity || "N/A"}
                              </TableCell>
                              <TableCell>
                                {compartment.quantity || "N/A"}
                              </TableCell>
                            </TableRow>
                          )
                        )}
                      </TableBody>
                    </Table>
                  </Box>
                )}

              {detailDialog.import.files &&
                detailDialog.import.files.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography
                      variant="h6"
                      sx={{ mb: 2, color: "#1976d2", fontWeight: 600 }}
                    >
                      Tệp đính kèm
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
                            <TableCell>Tên file</TableCell>
                            <TableCell align="center">Ngày tạo</TableCell>
                            <TableCell align="right">Thao tác</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {detailDialog.import.files.map((file) => (
                            <TableRow key={file.id}>
                              <TableCell>{file.file_name}</TableCell>
                              <TableCell align="center">
                                {formatDateTime(file.created_at)}
                              </TableCell>
                              <TableCell align="right">
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() =>
                                    downloadFile(file.id, getAccessToken())
                                  }
                                  startIcon={<IconEye size={14} />}
                                >
                                  Tải xuống
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setDetailDialog({ open: false, import: null })}
            variant="outlined"
          >
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      {typeof window !== "undefined" &&
        ReactDOM.createPortal(
          <Snackbar
            open={snackbar.open}
            autoHideDuration={6000}
            onClose={closeSnackbar}
            anchorOrigin={{ vertical: "top", horizontal: "right" }}
            sx={{
              position: "fixed",
              zIndex: 2147483647,
              top: 24,
              right: 24,
              width: "auto",
              pointerEvents: "auto",
              "& .MuiSnackbar-root": {
                position: "fixed",
                zIndex: 2147483647,
                top: 24,
                right: 24,
              },
            }}
          >
            <Alert
              onClose={closeSnackbar}
              severity={snackbar.severity}
              sx={{
                width: "100%",
                minWidth: 300,
                "& .MuiAlert-message": {
                  fontSize: "0.875rem",
                  fontWeight: 500,
                },
              }}
              elevation={6}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>,
          document.body
        )}
    </Box>
  );
}
