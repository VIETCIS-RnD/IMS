"use client";
import { LineChart } from "@mui/x-charts/LineChart";
import { Box, Grid, Typography } from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

const uData = [4000, 3000, 2000, 2780, 1890, 2390, 3490];
const pData = [2400, 1398, 9800, 3908, 4800, 3800, 4300];
const xLabels = [
  "Page A",
  "Page B",
  "Page C",
  "Page D",
  "Page E",
  "Page F",
  "Page G",
];

export default function ProductChart({
  title,
  startDate,
  endDate,
  setStartDate,
  setEndDate,
}) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Grid container display={"flex"} spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 4, md: 4 }}>
          <Typography variant="h4" sx={{ mb: 2 }}>{title}</Typography>
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 4 }}>
          <DatePicker
            label="Từ ngày"
            format="DD/MM/YYYY"
            slotProps={{
              textField: {
                fullWidth: true,
                required: true,
                variant: "outlined",
                sx: {
                  "& .MuiOutlinedInput-root": { borderRadius: 2 },
                  minWidth: "200px",
                },
              },
            }}
            value={startDate}
            onChange={(date) => setStartDate(date)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 4 }}>
          <DatePicker
            label="Đến ngày"
            format="DD/MM/YYYY"
            slotProps={{
              textField: {
                fullWidth: true,
                required: true,
                variant: "outlined",
                sx: {
                  "& .MuiOutlinedInput-root": { borderRadius: 2 },
                  minWidth: "200px",
                },
              },
            }}
            value={endDate}
            onChange={(date) => setEndDate(date)}
          />
        </Grid>
      </Grid>
      <LineChart
        height={500}
        series={[
          { data: pData, label: "pv" },
          { data: uData, label: "uv" },
        ]}
        xAxis={[{ scaleType: "point", data: xLabels }]}
        yAxis={[{ width: 50 }]}
      />
    </LocalizationProvider>
  );
}
