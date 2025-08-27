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
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Demo Sheet");

    // Thêm header
    worksheet.columns = [
      { header: "STT", key: "stt", width: 10 },
      { header: "Nhà cung cấp", key: "supplier_name", width: 30 },
      { header: "Ngày", key: "date", width: 10 },
      { header: "Nhập", key: "import_quantity", width: 10 },
      { header: "Xuất", key: "export_quantity", width: 10 },
      { header: "Tồn cuối ngày", key: "ending_balance", width: 10 },
    ];

    // Thêm dữ liệu
    worksheet.addRow({ stt: 1, supplier_name: "Nguyễn Văn A", date: "2021-01-01", import_quantity: 100, export_quantity: 50, ending_balance: 50 });
    worksheet.addRow({ stt: 2, supplier_name: "Trần Thị B", date: "2021-01-02", import_quantity: 100, export_quantity: 50, ending_balance: 50 });
    worksheet.addRow({ stt: 3, supplier_name: "Lê Văn C", date: "2021-01-03", import_quantity: 100, export_quantity: 50, ending_balance: 50 });

    // Xuất ra Blob
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

    // Download
    saveAs(blob, "demo.xlsx");
  };

  // Load dữ liệu ban đầu khi component mount
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const dataReport = await fetchDataReport(
          startDate,
          endDate,
          productId,
          branchId
        );
        setDataReport(dataReport);
      } catch (error) {
        console.error(error);
        showSnackbar("Lỗi khi tải dữ liệu báo cáo ban đầu", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, []);
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dataBranch, dataProduct] = await Promise.all([
          fetchDataBranch(),
          fetchDataProduct()
        ]);
        setDataBranch(dataBranch);
        setDataProduct(dataProduct);
        
        // Mặc định chọn mặt hàng đầu tiên
        if (dataProduct && dataProduct.length > 0 && !productId) {
          setProductId(dataProduct[0].id);
        }
      } catch (error) {
        showSnackbar("Lỗi khi tải dữ liệu chi nhánh hoặc mặt hàng", "error");
      }
    };

    fetchData();
  }, []);

  // Tự động load báo cáo khi productId thay đổi và có dữ liệu
  useEffect(() => {
    if (productId && dataProduct && dataProduct.length > 0 && startDate && endDate) {
      showReport();
    }
  }, [productId, startDate, endDate]);
  const showReport = async () => {
    try {
      setLoading(true);
      const dataReport = await fetchDataReport(startDate, endDate, productId, branchId);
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
          title={
            <Typography variant="h6" component="div">
              Báo cáo xuất nhập tồn
            </Typography>
          }
        />
        <CardContent>
          <Grid container spacing={2}>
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
              <Autocomplete
                fullWidth
                options={[
                  { id: "", branch_name: "Tổng hợp" },
                  ...(dataBranch || []),
                ]}
                getOptionLabel={(option) => option?.branch_name || ""}
                value={
                  branchId === "" || !branchId
                    ? { id: "", branch_name: "Tổng hợp" }
                    : dataBranch?.find((item) => item?.id === branchId) ||
                      null
                }
                onChange={(event, newValue) => {
                  setBranchId(newValue ? newValue.id : "");
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Chi nhánh"
                    variant="outlined"
                  />
                )}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                clearOnEscape
                noOptionsText="Không có chi nhánh"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                fullWidth
                label="Từ ngày"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                InputLabelProps={{
                  shrink: true,
                }}
                inputProps={{
                  style: { height: 20 },
                }}
                sx={{ height: 56 }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                fullWidth
                label="Đến ngày"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                InputLabelProps={{
                  shrink: true,
                }}
                inputProps={{
                  style: { height: 20 },
                }}
                sx={{ height: 56 }}
              />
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
            <Button
              variant="contained"
              color="primary"
              style={{ marginRight: 16 }}
              onClick={exportReport}
            >
              Xuất file
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={showReport}
              disabled={loading || !productId}
            >
              Xem báo cáo
            </Button>
          </div>
          <TableContainer sx={{ overflowX: "auto", marginTop: 2 }}>
            <Table
              size="small"
              sx={{
                mb: 2,
                minWidth: 650,
                border: "1px solid #e0e0e0",
                "& .MuiTableCell-root": {
                  border: "1px solid #e0e0e0",
                  p: "6px 16px 6px 8px",
                  backgroundColor: "background.paper",
                  whiteSpace: "nowrap",
                },
                "& .MuiTableHead-root .MuiTableCell-root": {
                  fontWeight: 600,
                  backgroundColor: "#f5f5f5",
                },
              }}
            >
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>
                    STT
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
                    <TableCell colSpan={7} sx={{ textAlign: "center" }}>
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
                      {dataReport?.product_filter || ""}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.date
                        ? new Date(item.date).toLocaleDateString("vi-VN")
                        : ""}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.opening_balance}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.import_quantity}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.export_quantity}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      {item.ending_balance}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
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
