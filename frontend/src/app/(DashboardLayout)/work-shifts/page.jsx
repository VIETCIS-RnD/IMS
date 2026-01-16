"use client";
import React, { useState, useEffect } from "react";
import mqtt from "mqtt";
import {
  Box,
  Typography,
  Button,
  Stack,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Card,
  CardContent,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from "@mui/material";
import { IconTrash, IconRefresh } from "@tabler/icons-react";
import AddIcon from "@mui/icons-material/Add";
import {
  getFetcher,
  postFetcher,
  putFetcher,
  deleteFetcher,
} from "@/app/api/globalFetcher";
import { useHasPermission } from "@/app/utils/auth/useHasPermission";

// API functions
const fetchWorkShifts = async (page, pageSize, searchDate) => {
  const url = `/api/work-shifts?page=${page + 1}&page_size=${pageSize}${
    searchDate ? `&search_date=${searchDate}` : ""
  }`;
  const data = await getFetcher(url);
  if (!data)
    throw new Error("Lỗi khi tải danh sách ca làm việc hoặc chưa đăng nhập");
  return data;
};

const fetchWorkShiftById = async (id) => {
  const url = `/api/work-shifts/${id}`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải chi tiết ca làm việc");
  return data;
};

const createWorkShift = async () => {
  const data = await postFetcher("/api/work-shifts", {});
  if (!data) throw new Error("Lỗi khi tạo ca làm việc");
  return data;
};

const updateWorkShift = async (id, workShiftData) => {
  const data = await putFetcher(`/api/work-shifts/${id}`, workShiftData);
  if (!data) throw new Error("Lỗi khi cập nhật ca làm việc");
  return data;
};

const updateArmDetail = async (workShiftId, armId, armData) => {
  const data = await putFetcher(
    `/api/work-shifts/${workShiftId}/arms/${armId}`,
    armData
  );
  if (!data) throw new Error("Lỗi khi cập nhật chi tiết arm");
  return data;
};

const updateTankDetail = async (workShiftId, tankId, tankData) => {
  const data = await putFetcher(
    `/api/work-shifts/${workShiftId}/tanks/${tankId}`,
    tankData
  );
  if (!data) throw new Error("Lỗi khi cập nhật chi tiết tank");
  return data;
};

const deleteWorkShift = async (id) => {
  await deleteFetcher(`/api/work-shifts/${id}`);
  return true;
};

export default function WorkShiftManagementPage() {
  const mqttClientRef = React.useRef(null);
  const mqttMatchedCodesRef = React.useRef(new Set());
  const mqttAutoFillActiveRef = React.useRef(false);
  const selectedWorkShiftRef = React.useRef(null);
  const [mqttConnecting, setMqttConnecting] = useState(false);
  const [mqttAutoFillActive, setMqttAutoFillActive] = useState(false);
  const [workShifts, setWorkShifts] = useState([]);
  const [selectedWorkShift, setSelectedWorkShift] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [rowCount, setRowCount] = useState(0);
  const [searchDate, setSearchDate] = useState("");
  const [debouncedSearchDate, setDebouncedSearchDate] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [createConfirmOpen, setCreateConfirmOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [activeTab, setActiveTab] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState({});

  // Quyền
  const canCreate = useHasPermission("work_shift", "create");
  const canUpdate = useHasPermission("work_shift", "update");
  const canDelete = useHasPermission("work_shift", "delete");

  const handleAddClick = () => {
    setCreateConfirmOpen(true);
  };

  const handleAdd = async () => {
    try {
      // After saving, stop MQTT so values won't keep updating
      disconnectMqtt();

      setLoading(true);
      await createWorkShift();
      setSnackbar({
        open: true,
        message: "Tạo ca làm việc thành công",
        severity: "success",
      });
      await loadData(true); // loadData với selectLatest = true để chọn ca mới nhất
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    } finally {
      setLoading(false);
      setCreateConfirmOpen(false);
    }
  };

  const handleDeleteClick = (workShift) => {
    setDeleteId(workShift.id);
    setConfirmOpen(true);
  };

  const handleDelete = async () => {
    try {
      await deleteWorkShift(deleteId);
      setSnackbar({
        open: true,
        message: "Xoá ca làm việc thành công",
        severity: "success",
      });
      loadData();
      if (selectedWorkShift?.id === deleteId) {
        setSelectedWorkShift(null);
      }
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    }
    setConfirmOpen(false);
    setDeleteId(null);
  };

  const loadData = async (selectLatest = false) => {
    setLoading(true);
    try {
      const data = await fetchWorkShifts(page, pageSize, searchDate);
      const workShiftsData = data.data || [];
      setWorkShifts(workShiftsData);
      setRowCount(data.total || 0);

      // Tự động chọn ca mới nhất nếu chưa có ca nào được chọn hoặc khi selectLatest = true
      if (workShiftsData.length > 0 && (!selectedWorkShift || selectLatest)) {
        const latestWorkShift = workShiftsData[0]; // Ca đầu tiên là ca mới nhất (đã sort theo date desc, shift_number desc)
        setSelectedWorkShift(latestWorkShift);
        await loadWorkShiftDetail(latestWorkShift.id);
      }
    } catch (e) {
      setWorkShifts([]);
      setRowCount(0);
      setSnackbar({ open: true, message: e.message, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  const loadWorkShiftDetail = async (workShiftId) => {
    try {
      const data = await fetchWorkShiftById(workShiftId);
      setSelectedWorkShift(data);
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchDate(searchDate);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchDate]);

  useEffect(() => {
    loadData();
  }, [page, pageSize, debouncedSearchDate]);

  // Refresh data khi component mount hoặc selectedWorkShift.id thay đổi
  useEffect(() => {
    if (selectedWorkShift?.id) {
      loadWorkShiftDetail(selectedWorkShift.id);
    }
  }, [selectedWorkShift?.id]);

  // Keep refs in sync so MQTT callbacks always see latest state
  useEffect(() => {
    mqttAutoFillActiveRef.current = mqttAutoFillActive;
  }, [mqttAutoFillActive]);

  useEffect(() => {
    selectedWorkShiftRef.current = selectedWorkShift;
  }, [selectedWorkShift]);

  // Disconnect MQTT when leaving screen
  useEffect(() => {
    return () => {
      disconnectMqtt();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle arm detail updates
  const handleArmDetailUpdate = (armId, field, value) => {
    if (!isEditing) return;

    const numValue = parseFloat(value) || 0;

    setEditedData((prev) => ({
      ...prev,
      arms: {
        ...prev.arms,
        [armId]: {
          ...prev.arms?.[armId],
          [field]: numValue,
        },
      },
    }));

    // Update selectedWorkShift để UI hiển thị ngay lập tức
    setSelectedWorkShift((prev) => ({
      ...prev,
      arm_details: prev.arm_details.map((pd) =>
        pd.arm_id === armId ? { ...pd, [field]: numValue } : pd
      ),
    }));
  };

  const calculateAndFillVcfForTank = async (tankId) => {
    try {
      const ws = selectedWorkShiftRef.current;
      if (!ws?.tank_details) return;

      const td = ws.tank_details.find((t) => t.tank_id === tankId);
      if (!td) return;

      // Only calculate if user has entered density
      const density = td.specific_gravity;
      if (density == null || density === "" || Number.isNaN(Number(density)))
        return;

      // Require temperature + actual quantity (use volume_overall as actual_quantity)
      const temp = td.temperature;
      const actualQty = td.volume_overall;
      if (temp == null || temp === "" || actualQty == null || actualQty === "")
        return;

      const payload = {
        actual_quantity: Number(actualQty),
        temp: Number(temp),
        density: Number(density),
        density_type: "D15",
      };

      // Backend expects auth; use postFetcher
      const result = await postFetcher("/api/vcf/calculate", payload);
      if (!result) return;

      // Fill VCF + L15
      if (result.vcf != null) {
        handleTankDetailUpdate(tankId, "vcf", result.vcf);
      }
      if (result.lit15 != null) {
        handleTankDetailUpdate(tankId, "conversion_l15", result.lit15);
      }
    } catch (e) {
      // If API fails, do nothing (per requirement)
    }
  };

  // Handle tank detail update
  const vcfDebounceTimersRef = React.useRef({});

  const handleTankDetailUpdate = (tankId, field, value) => {
    if (!isEditing) return;

    const numValue = parseFloat(value) || 0;

    setEditedData((prev) => ({
      ...prev,
      tanks: {
        ...prev.tanks,
        [tankId]: {
          ...prev.tanks?.[tankId],
          [field]: numValue,
        },
      },
    }));

    // Update selectedWorkShift để UI hiển thị ngay lập tức
    setSelectedWorkShift((prev) => ({
      ...prev,
      tank_details: prev.tank_details.map((td) =>
        td.tank_id === tankId ? { ...td, [field]: numValue } : td
      ),
    }));

    // If user changes density, calculate VCF + L15 (debounced)
    if (field === "specific_gravity") {
      const timers = vcfDebounceTimersRef.current;
      if (timers[tankId]) clearTimeout(timers[tankId]);
      timers[tankId] = setTimeout(() => {
        calculateAndFillVcfForTank(tankId);
      }, 600);
    }
  };

  // Handle work shift info update
  const handleEditToggle = () => {
    if (isEditing) {
      // Đang edit -> Lưu
      handleSave();
    } else {
      // Không edit -> Bắt đầu edit
      setIsEditing(true);
      setEditedData({
        workShift: {
          sealing_staff: selectedWorkShift?.sealing_staff || "",
          ticket_writer: selectedWorkShift?.ticket_writer || "",
          warehouse_manager: selectedWorkShift?.warehouse_manager || "",
        },
      });
    }
  };

  const handleSave = async () => {
    if (!selectedWorkShift) return;

    try {
      // Stop MQTT auto-fill when saving
      disconnectMqtt();

      setLoading(true);

      // Lưu work shift info
      if (editedData.workShift) {
        await updateWorkShift(selectedWorkShift.id, editedData.workShift);
      }

      // Lưu arm details
      if (editedData.arms) {
        for (const [armId, armData] of Object.entries(editedData.arms)) {
          await updateArmDetail(selectedWorkShift.id, parseInt(armId), armData);
        }
      }

      // Lưu tank details
      if (editedData.tanks) {
        for (const [tankId, tankData] of Object.entries(editedData.tanks)) {
          await updateTankDetail(
            selectedWorkShift.id,
            parseInt(tankId),
            tankData
          );
        }
      }

      // Reload data
      await loadWorkShiftDetail(selectedWorkShift.id);

      // Reset edit mode
      setIsEditing(false);
      setEditedData({});

      setSnackbar({
        open: true,
        message: "Lưu thành công",
        severity: "success",
      });
    } catch (e) {
      setSnackbar({ open: true, message: e.message, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleWorkShiftUpdate = (field, value) => {
    if (!isEditing) return;

    setEditedData((prev) => ({
      ...prev,
      workShift: {
        ...prev.workShift,
        [field]: value,
      },
    }));

    // Update selectedWorkShift để UI hiển thị ngay lập tức
    setSelectedWorkShift((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const formatDateTime = (dateTimeStr) => {
    if (!dateTimeStr) return "";
    const date = new Date(dateTimeStr);
    return date.toLocaleString("vi-VN");
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("vi-VN");
  };

  const disconnectMqtt = () => {
    setMqttAutoFillActive(false);
    mqttMatchedCodesRef.current = new Set();
    try {
      const client = mqttClientRef.current;
      if (client) {
        try {
          client.unsubscribe("VTMS/PTMPHUOCKHANH/Tank/#");
        } catch (e) {
          // ignore
        }
        client.end(true);
      }
    } catch (e) {
      // ignore
    } finally {
      mqttClientRef.current = null;
      setMqttConnecting(false);
    }
  };

  const startMqttAutoFill = async () => {
    // Start new auto-fill session
    mqttMatchedCodesRef.current = new Set();
    setMqttAutoFillActive(true);

    // If already connected, just resume listening in this session
    if (mqttClientRef.current?.connected) {
      return mqttClientRef.current;
    }

    if (mqttConnecting) return mqttClientRef.current;

    setMqttConnecting(true);

    try {
      const client = mqtt.connect("wss://mqtt.vpts.vn:8084/mqtt", {
        protocol: "wss",
        reconnectPeriod: 2000,
        connectTimeout: 10_000,
        clean: true,
      });

      mqttClientRef.current = client;

      client.on("connect", () => {
        setMqttConnecting(false);
        try {
          client.subscribe("VTMS/PTMPHUOCKHANH/Tank/#", { qos: 0 });
        } catch (e) {
          // ignore
        }
      });

      client.on("reconnect", () => {
        setMqttConnecting(true);
      });

      client.on("close", () => {
        setMqttConnecting(false);
      });

      client.on("error", () => {
        setMqttConnecting(false);
      });

      client.on("message", (_topic, payload) => {
        // Only apply data during an active auto-fill session
        if (!mqttAutoFillActiveRef.current) return;

        try {
          const text = payload?.toString?.() ?? "";
          const data = JSON.parse(text);

          // tankid from MQTT == tank_code in system
          const mqttTankCode =
            data?.tankid != null ? String(data.tankid) : null;
          if (!mqttTankCode) return;

          // Already matched in this session -> ignore further updates
          if (mqttMatchedCodesRef.current.has(mqttTankCode)) return;

          const ws = selectedWorkShiftRef.current;
          if (!ws?.tank_details?.length) return;

          // Find the matching tank in the current work shift's details
          const matchingTankDetail = ws.tank_details.find(
            (td) =>
              (td?.tank_code != null ? String(td.tank_code) : null) ===
              mqttTankCode
          );

          if (matchingTankDetail) {
            // Update the fields for the matched tank
            if (data.product_level != null) {
              handleTankDetailUpdate(
                matchingTankDetail.tank_id,
                "height_overall",
                data.product_level
              );
            }
            if (data.water_level != null) {
              handleTankDetailUpdate(
                matchingTankDetail.tank_id,
                "height_water",
                data.water_level
              );
            }
            if (data.average_temp != null) {
              handleTankDetailUpdate(
                matchingTankDetail.tank_id,
                "temperature",
                data.average_temp
              );
            }
            if (data.product_volume != null) {
              handleTankDetailUpdate(
                matchingTankDetail.tank_id,
                "volume_overall",
                data.product_volume
              );
            }
            if (data.water_volume != null) {
              handleTankDetailUpdate(
                matchingTankDetail.tank_id,
                "volume_water",
                data.water_volume
              );
            }

            // Track the matched tank code for this session
            mqttMatchedCodesRef.current.add(mqttTankCode);

            // Check if all tanks for the current shift have been matched
            const totalTanks = ws.tank_details.length;
            const matchedCount = mqttMatchedCodesRef.current.size;

            if (matchedCount >= totalTanks) {
              setMqttAutoFillActive(false); // Stop the auto-fill session
            }
          }
        } catch (e) {
          // ignore malformed json
        }
      });

      return client;
    } catch (e) {
      setMqttConnecting(false);
      setMqttAutoFillActive(false);
      throw e;
    }
  };

  // NOTE: connectMqtt() is replaced by startMqttAutoFill()

  return (
    <Box sx={{ p: { xs: 1, sm: 3 } }}>
      {/* <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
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
            Ca làm việc
          </Typography>
        </Stack>
      </Card> */}

      {/* Header with shift selection and actions */}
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
        <CardContent>
          <Stack
            direction="row"
            // spacing={2}
            alignItems="center"
            justifyContent="space-between"
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Typography variant="h6">Ca:</Typography>
              <FormControl sx={{ minWidth: 200 }} size="small">
                <InputLabel>Chọn ca làm việc</InputLabel>
                <Select
                  value={selectedWorkShift?.id || ""}
                  onChange={(e) => {
                    const workShift = workShifts.find(
                      (ws) => ws.id === e.target.value
                    );
                    setSelectedWorkShift(workShift);
                    if (workShift) {
                      loadWorkShiftDetail(workShift.id);
                    }
                  }}
                  label="Chọn ca làm việc"
                >
                  {workShifts.map((workShift) => (
                    <MenuItem key={workShift.id} value={workShift.id}>
                      Ca {workShift.shift_number},{" "}
                      {formatDate(workShift.shift_start_time)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {selectedWorkShift && (
                <>
                  <IconButton
                    color="primary"
                    onClick={() => loadWorkShiftDetail(selectedWorkShift.id)}
                    size="small"
                    title="Làm mới dữ liệu"
                  >
                    <IconRefresh size={20} />
                  </IconButton>
                  {canDelete && (
                    <IconButton
                      color="error"
                      onClick={() => handleDeleteClick(selectedWorkShift)}
                      size="small"
                    >
                      <IconTrash size={20} />
                    </IconButton>
                  )}
                </>
              )}
            </Stack>
            {canCreate && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddClick}
                disabled={loading}
              >
                Mở ca
              </Button>
            )}
          </Stack>
        </CardContent>
      </Box>

      {/* Main content with tabs */}
      {selectedWorkShift && (
        <Box
          sx={{
            borderRadius: 2,
            border: (theme) =>
              `1px solid ${
                theme.palette.mode === "dark"
                  ? theme.palette.divider
                  : "#e0e0e0"
              }`,
            mt: 2,
            bgcolor: "background.paper",
          }}
        >
          <CardContent>
            <Tabs
              value={activeTab}
              onChange={(e, newValue) => setActiveTab(newValue)}
              sx={{ mb: 3 }}
            >
              <Tab label="SỐ ĐO CẦN XUẤT" />
              <Tab label="SỐ ĐO BỂ" />
            </Tabs>

            {/* Arm Details Tab */}
            {activeTab === 0 && (
              <TableContainer component={Paper}>
                <Table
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
                      <TableCell>Cần xuất</TableCell>
                      <TableCell>Số đầu</TableCell>
                      <TableCell>Số cuối</TableCell>
                      <TableCell>Xuất thử</TableCell>
                      <TableCell>Lượng xuất</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {selectedWorkShift.arm_details?.map((armDetail) => (
                      <TableRow key={armDetail.id}>
                        <TableCell>
                          {armDetail.arm_code || `P${armDetail.arm_id}`}
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={armDetail.initial_reading || 0}
                            onChange={(e) =>
                              handleArmDetailUpdate(
                                armDetail.arm_id,
                                "initial_reading",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  L
                                </InputAdornment>
                              ),
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={armDetail.final_reading || 0}
                            onChange={(e) =>
                              handleArmDetailUpdate(
                                armDetail.arm_id,
                                "final_reading",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  L
                                </InputAdornment>
                              ),
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={armDetail.trial_export || 0}
                            onChange={(e) =>
                              handleArmDetailUpdate(
                                armDetail.arm_id,
                                "trial_export",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  L
                                </InputAdornment>
                              ),
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={armDetail.export_quantity || 0}
                            disabled
                            size="small"
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  L
                                </InputAdornment>
                              ),
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* Tank Details Tab */}
            {activeTab === 1 && (
              <TableContainer component={Paper}>
                <Table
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
                      <TableCell>Bể chứa</TableCell>
                      <TableCell colSpan={2}>Chiều cao (mm)</TableCell>
                      <TableCell>Nhiệt độ</TableCell>
                      <TableCell>Tỷ trọng</TableCell>
                      <TableCell>VCF</TableCell>
                      <TableCell colSpan={2}>Thể tích (Lít)</TableCell>
                      <TableCell>Quy đổi</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell></TableCell>
                      <TableCell>Sản phẩm</TableCell>
                      <TableCell>Nước</TableCell>
                      <TableCell></TableCell>
                      <TableCell></TableCell>
                      <TableCell></TableCell>
                      <TableCell>Sản phẩm</TableCell>
                      <TableCell>Nước</TableCell>
                      <TableCell>L15</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {selectedWorkShift.tank_details?.map((tankDetail) => (
                      <TableRow key={tankDetail.id}>
                        <TableCell>
                          {tankDetail.tank_code || `T${tankDetail.tank_id}`}
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.height_overall || 0}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "height_overall",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.height_water ?? ""}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "height_water",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                            placeholder=""
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.temperature || 0}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "temperature",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.specific_gravity || 0}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "specific_gravity",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.vcf || 0}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "vcf",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.volume_overall || 0}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "volume_overall",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.volume_water ?? ""}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "volume_water",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                            placeholder=""
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={tankDetail.conversion_l15 || 0}
                            onChange={(e) =>
                              handleTankDetailUpdate(
                                tankDetail.tank_id,
                                "conversion_l15",
                                e.target.value
                              )
                            }
                            size="small"
                            disabled={!isEditing}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* Personnel Information */}
            <Card sx={{ mt: 3 }} variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Thông tin nhân viên
                </Typography>
                <Stack direction="row" spacing={2}>
                  <TextField
                    label="Nhân viên niêm"
                    value={selectedWorkShift.sealing_staff || ""}
                    onChange={(e) =>
                      handleWorkShiftUpdate("sealing_staff", e.target.value)
                    }
                    size="small"
                    fullWidth
                    disabled={!isEditing}
                  />
                  <TextField
                    label="Người viết phiếu"
                    value={selectedWorkShift.ticket_writer || ""}
                    onChange={(e) =>
                      handleWorkShiftUpdate("ticket_writer", e.target.value)
                    }
                    size="small"
                    fullWidth
                    disabled={!isEditing}
                  />
                  <TextField
                    label="Phụ trách kho"
                    value={selectedWorkShift.warehouse_manager || ""}
                    onChange={(e) =>
                      handleWorkShiftUpdate("warehouse_manager", e.target.value)
                    }
                    size="small"
                    fullWidth
                    disabled={!isEditing}
                  />
                </Stack>
                {canUpdate && (
                  <Box sx={{ mt: 2, textAlign: "right" }}>
                    {activeTab === 1 && (
                      <Button
                        variant="outlined"
                        onClick={async () => {
                          try {
                            await startMqttAutoFill();
                            setSnackbar({
                              open: true,
                              message: "Bắt đầu nhận dữ liệu bể tự động...",
                              severity: "info",
                            });
                          } catch (e) {
                            setSnackbar({
                              open: true,
                              message: "Kết nối MQTT thất bại",
                              severity: "error",
                            });
                          }
                        }}
                        disabled={
                          !isEditing ||
                          loading ||
                          mqttConnecting ||
                          mqttAutoFillActive
                        }
                        sx={{ mr: 1 }}
                      >
                        {mqttAutoFillActive ? "Đang nhận..." : "Lấy tự động"}
                      </Button>
                    )}
                    <Button
                      variant="contained"
                      onClick={handleEditToggle}
                      disabled={loading}
                    >
                      {isEditing ? "Lưu" : "Sửa"}
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </CardContent>
        </Box>
      )}

      {/* Loading */}
      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", p: 3 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa ca làm việc này không?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Hủy</Button>
          <Button onClick={handleDelete} variant="contained">
            Xóa
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Confirmation Dialog */}
      <Dialog
        open={createConfirmOpen}
        onClose={() => setCreateConfirmOpen(false)}
      >
        <DialogTitle>Xác nhận mở ca mới</DialogTitle>
        <DialogContent>
          <Typography>Bạn có muốn chốt ca cũ và mở ca mới không?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateConfirmOpen(false)}>Hủy</Button>
          <Button onClick={handleAdd} variant="contained">
            Mở ca mới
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
