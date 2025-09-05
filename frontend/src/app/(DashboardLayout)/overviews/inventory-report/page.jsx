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
  let url = `/api/reports/inventory`;
  const params = new URLSearchParams();

  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  if (productId && productId !== "") params.append("product_id", productId);
  if (branchId && branchId !== "") params.append("branch_id", branchId);

  if (params.toString()) {
    url += `?${params.toString()}`;
  }

  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách báo cáo");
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
const InventoryReport = () => {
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
      const worksheet = workbook.addWorksheet("Báo cáo xuất nhập tồn");
      worksheet.columns = [
        { header: "STT", key: "stt", width: 10 },
        { header: "Mặt hàng", key: "product_name", width: 30 },
        { header: "Chi nhánh", key: "branch_name", width: 20 },
        { header: "Ngày", key: "date", width: 15 },
        { header: "Tồn đầu ngày", key: "opening_balance", width: 15 },
        { header: "Nhập", key: "import_quantity", width: 10 },
        { header: "Xuất", key: "export_quantity", width: 10 },
        { header: "Tồn cuối ngày", key: "ending_balance", width: 15 },
      ];

      dataReport?.data?.forEach((item, index) => {
        worksheet.addRow({
          stt: index + 1,
          product_name: item.product_name,
          branch_name: item.branch_name,
          date: item.date ? new Date(item.date).toLocaleDateString("vi-VN") : "",
          opening_balance: item.opening_balance,
          import_quantity: item.import_quantity,
          export_quantity: item.export_quantity,
          ending_balance: item.ending_balance,
        });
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

      // Download
      saveAs(blob, "BaoCaoXuatNhapTon.xlsx");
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
        if (dataProduct && dataProduct.length > 0 && !productId) {
          setProductId(dataProduct[0].id);
        }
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
          title="Báo cáo xuất nhập tồn"
          subheader="Xem báo cáo xuất nhập tồn theo mặt hàng và chi nhánh"
        />
        <CardContent>
          
          <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel>Chi nhánh *</InputLabel>
                <Select
                  value={branchId || ""}
                  onChange={(e) => setBranchId(e.target.value)}
                  label="Chi nhánh *"
                  required
                >
                  {dataBranch?.map((branch) => (
                    <MenuItem key={branch.id} value={branch.id}>
                      {branch.branch_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel>Mặt hàng *</InputLabel>
                <Select
                  value={productId || ""}
                  onChange={(e) => setProductId(e.target.value)}
                  label="Mặt hàng *"
                  required
                >
                  {dataProduct?.map((product) => (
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
          </Grid>
          <div
            className="button-container"
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 16,
            }}
          >
              {dataReport?.data && dataReport.data.length > 0 && (
                <Button
                  variant="outlined"
                  onClick={exportReport}
                  disabled={loadingExport}
                  sx={{ mr: 1 }}
                >
                  {loadingExport ? "Đang xuất..." : "Xuất Excel"}
                </Button>
              )}
            <Button
              variant="contained"
              color="primary"
              onClick={showReport}
              disabled={loading || !productId}
            >
              Xem báo cáo
            </Button>
          </div>
          {dataReport?.data && dataReport.data.length > 0 && (
          <TableContainer sx={{ overflowX: "auto", marginTop: 2 }}>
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
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    STT
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    Chi nhánh
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    Mặt hàng
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    Ngày
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    Tồn đầu ngày
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    Nhập
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    Xuất
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    Tồn cuối ngày
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dataReport?.data?.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} sx={{ textAlign: "center" }}>
                      Không có dữ liệu
                    </TableCell>
                  </TableRow>
                )}
                {dataReport?.data?.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell sx={{ textAlign: "center" }}>
                      {index + 1}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.branch_name}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.product_name}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.date
                        ? new Date(item.date).toLocaleDateString("vi-VN")
                        : ""}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.opening_balance ? Number(item.opening_balance).toLocaleString("vi-VN") : "0"}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.import_quantity ? Number(item.import_quantity).toLocaleString("vi-VN") : "0"}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.export_quantity ? Number(item.export_quantity).toLocaleString("vi-VN") : "0"}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.ending_balance ? Number(item.ending_balance).toLocaleString("vi-VN") : "0"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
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

export default InventoryReport;
