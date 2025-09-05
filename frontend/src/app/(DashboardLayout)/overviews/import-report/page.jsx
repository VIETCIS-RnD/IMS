"use client";
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  TextField,
  Button,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Snackbar,
  Alert,
  Autocomplete,
} from "@mui/material";
import ExcelJS from "exceljs";
import saveAs from "file-saver";
import { useState, useEffect } from "react";
import { getFetcher } from "@/app/api/globalFetcher";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";

const fetchDataReport = async (
  startDate = null,
  endDate = null,
  productId = null,
  branchId = null
) => {
  let url = `/api/reports/import`;
  const params = new URLSearchParams();

  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  if (productId && productId !== "") params.append("product_id", productId);
  if (branchId && branchId !== "") params.append("branch_id", branchId);

  if (params.toString()) {
    url += `?${params.toString()}`;
  }

  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách báo cáo nhập kho");
  return data;
};

const fetchDataBranch = async () => {
  const url = `/api/branches/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách chi nhánh");
  return data;
};

const fetchDataProduct = async () => {
  const url = `/api/products/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách mặt hàng");
  return data;
};

const ImportReport = () => {
  const [dataReport, setDataReport] = useState([]);
  const [dataBranch, setDataBranch] = useState([]);
  const [dataProduct, setDataProduct] = useState([]);
  const [branchId, setBranchId] = useState("");
  const [productId, setProductId] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info",
  });
  const [loading, setLoading] = useState(false);
  const [loadingExport, setLoadingExport] = useState(false);

  const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const [startDate, setStartDate] = useState(getTodayString());
  const [endDate, setEndDate] = useState(getTodayString());

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const showSnackbar = (message, severity = "info") => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  const exportReport = async () => {
    try {
      setLoadingExport(true);
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Báo cáo nhập kho");
      worksheet.columns = [
        { header: "STT", key: "stt", width: 10 },
        { header: "Mặt hàng", key: "product_name", width: 30 },
        { header: "Chi nhánh", key: "branch_name", width: 20 },
        { header: "Ngày nhập", key: "import_date", width: 20 },
        { header: "Mã chứng từ", key: "import_code", width: 20 },
        { header: "Nhà cung cấp", key: "supplier_name", width: 25 },
        { header: "Biển số xe", key: "vehicle_plate", width: 15 },
        { header: "Số lượng (LTT)", key: "import_quantity", width: 15 },
      ];

      dataReport?.items?.forEach((item, index) => {
        worksheet.addRow({
          stt: index + 1,
          product_name: item.product_name,
          branch_name: item.branch_name,
          import_date: item.import_date
            ? new Date(item.import_date).toLocaleDateString("vi-VN")
            : "",
          import_code: item.import_code,
          supplier_name: item.supplier_name,
          vehicle_plate: item.vehicle_plate,
          import_quantity: item.import_quantity,
        });
      });

      // Thêm dòng tổng cộng
      worksheet.addRow({
        stt: "Tổng cộng:",
        product_name: "",
        branch_name: "",
        import_date: "",
        import_code: "",
        supplier_name: "",
        vehicle_plate: "",
        import_quantity: dataReport.total_import,
      });

      worksheet.getRow(1).eachCell((cell) => {
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
        cell.font = { bold: true };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFD3D3D3" },
        };
      });

      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
          cell.alignment = { vertical: "middle", horizontal: "center" };
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      saveAs(blob, "BaoCaoNhapKho.xlsx");
    } catch (error) {
      showSnackbar("Lỗi khi xuất báo cáo", "error");
    } finally {
      setLoadingExport(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dataBranch, dataProduct] = await Promise.all([
          fetchDataBranch(),
          fetchDataProduct(),
        ]);
        setDataBranch(dataBranch);
        setDataProduct(dataProduct);

        // Mặc định chọn mặt hàng đầu tiên
        if (dataProduct && dataProduct.length > 0 && !productId) {
          setProductId(dataProduct[0].id);
        }
        
        // Mặc định chọn chi nhánh đầu tiên
        if (dataBranch && dataBranch.length > 0 && !branchId) {
          setBranchId(dataBranch[0].id);
        }
      } catch (error) {
        showSnackbar("Lỗi khi tải dữ liệu chi nhánh hoặc mặt hàng", "error");
      }
    };

    fetchData();
  }, []);

  const showReport = async () => {
    try {
      setLoading(true);
      const dataReport = await fetchDataReport(
        startDate,
        endDate,
        productId,
        branchId
      );
      setDataReport(dataReport);
      showSnackbar("Tải dữ liệu báo cáo thành công", "success");
    } catch (error) {
      showSnackbar("Lỗi khi tải dữ liệu báo cáo", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Card variant="outlined">
        <CardHeader
          title="Báo cáo nhập kho"
          subheader="Xem báo cáo nhập kho theo mặt hàng và chi nhánh"
        />
        <CardContent>
          <Grid container spacing={3}>
            <Grid item size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel>Chi nhánh *</InputLabel>
                <Select
                  value={branchId || ""}
                  onChange={(e) => setBranchId(e.target.value)}
                  label="Chi nhánh *"
                  required
                >
                  {dataBranch.map((branch) => (
                    <MenuItem key={branch.id} value={branch.id}>
                      {branch.branch_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel>Mặt hàng *</InputLabel>
                <Select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  label="Mặt hàng *"
                >
                  {dataProduct.map((product) => (
                    <MenuItem key={product.id} value={product.id}>
                      {product.product_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <DatePicker
                      label="Từ ngày"
                      format="DD/MM/YYYY"
                      value={startDate ? dayjs(startDate) : null}
                      onChange={(date) => {
                        setStartDate(date ? dayjs(date).format("YYYY-MM-DD") : "");
                      }}
                      slotProps={{
                        textField: {
                          fullWidth: true,
                          required: true,
                          disabled: false,
                          variant: "outlined",
                          sx: {
                            "& .MuiOutlinedInput-root": { borderRadius: 1 },
                            minWidth: "200px",
                          },
                        },
                      }}
                    />
                  </LocalizationProvider>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <DatePicker
                      label="Đến ngày"
                      format="DD/MM/YYYY"
                      value={endDate ? dayjs(endDate) : null}
                      onChange={(date) => {
                        setEndDate(date ? dayjs(date).format("YYYY-MM-DD") : "");
                      }}
                      slotProps={{
                        textField: {
                          fullWidth: true,
                          required: true,
                          disabled: false,
                          variant: "outlined",
                          sx: {
                            "& .MuiOutlinedInput-root": { borderRadius: 1 },
                            minWidth: "200px",
                          },
                        },
                      }}
                    />
                  </LocalizationProvider>
            </Grid>
            <Grid item size={{ xs: 12 }}>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button
                  variant="contained"
                  onClick={showReport}
                  disabled={loading || !productId}
                >
                  {loading ? "Đang tải..." : "Xem báo cáo"}
                </Button>
                {dataReport?.items && dataReport.items.length > 0 && (
                  <Button
                    variant="outlined"
                    onClick={exportReport}
                    disabled={loadingExport}
                    sx={{ ml: 2 }}
                  >
                    {loadingExport ? "Đang xuất..." : "Xuất Excel"}
                  </Button>
                )}
              </div>
            </Grid>
          </Grid>

          {dataReport?.items && dataReport.items.length > 0 && (
            <div style={{ marginTop: "20px" }}>
              <TableContainer>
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
                      <TableCell>STT</TableCell>
                      <TableCell>Chi nhánh</TableCell>
                      <TableCell>Ngày nhập</TableCell>
                      <TableCell>Mã chứng từ</TableCell>
                      <TableCell>Nhà cung cấp</TableCell>
                      <TableCell>Biển số xe</TableCell>
                      <TableCell align="right">Số lượng (LTT)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dataReport.items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>{item.branch_name}</TableCell>
                        <TableCell>
                          {item.import_date
                            ? new Date(item.import_date).toLocaleDateString(
                                "vi-VN"
                              )
                            : ""}
                        </TableCell>
                        <TableCell>{item.import_code}</TableCell>
                        <TableCell>{item.supplier_name}</TableCell>
                        <TableCell>{item.vehicle_plate}</TableCell>
                        <TableCell align="right">
                          {new Intl.NumberFormat("vi-VN").format(
                            item.import_quantity
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell colSpan={6} align="left">
                        <strong>Tổng cộng:</strong>
                      </TableCell>
                      <TableCell align="right">
                        <strong>
                          {new Intl.NumberFormat("vi-VN").format(
                            dataReport.total_import
                          )}
                        </strong>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default ImportReport;
