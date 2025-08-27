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
import { useState, useEffect } from "react";
import { getFetcher } from "@/app/api/globalFetcher";
const fetchDataReport = async (
  startDate = null,
  endDate = null,
  supplierId = null
) => {
  let url = `/api/reports/inventory`;
  const params = new URLSearchParams();

  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  if (supplierId && supplierId !== "") params.append("supplier_id", supplierId);

  if (params.toString()) {
    url += `?${params.toString()}`;
  }

  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách báo cáo");
  return data;
};
const fetchDataSupplier = async () => {
  const url = `/api/suppliers/list`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách nhà cung cấp");
  return data;
};
const InventoryReport = () => {
  const [dataReport, setDataReport] = useState([]);
  const [dataSupplier, setDataSupplier] = useState([]);
  const [supplierId, setSupplierId] = useState("");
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

  // Load dữ liệu ban đầu khi component mount
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const dataReport = await fetchDataReport(
          startDate,
          endDate,
          supplierId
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
        const dataSupplier = await fetchDataSupplier();
        setDataSupplier(dataSupplier);
      } catch (error) {
        showSnackbar("Lỗi khi tải dữ liệu nhà cung cấp", "error");
      }
    };

    fetchData();
  }, []);
  const showReport = async () => {
    try {
      setLoading(true);
      const dataReport = await fetchDataReport(startDate, endDate, supplierId);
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
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Autocomplete
                fullWidth
                options={[
                  { id: "", supplier_name: "Tổng hợp" },
                  ...(dataSupplier || []),
                ]}
                getOptionLabel={(option) => option?.supplier_name || ""}
                value={
                  supplierId === "" || !supplierId
                    ? { id: "", supplier_name: "Tổng hợp" }
                    : dataSupplier?.find((item) => item?.id === supplierId) ||
                      null
                }
                onChange={(event, newValue) => {
                  setSupplierId(newValue ? newValue.id : "");
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Nhà cung cấp"
                    variant="outlined"
                  />
                )}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                clearOnEscape
                noOptionsText="Không có nhà cung cấp"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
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
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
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
              onClick={showReport}
              disabled={loading}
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
                    Nhà cung cấp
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
                      {item.supplier_name}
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
