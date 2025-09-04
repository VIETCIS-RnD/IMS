"use client";
import { BarChart } from "@mui/x-charts/BarChart";
import { Grid, Typography } from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

const props = {
  height: 500,
  xAxis: [{ scaleType: "band", data: ["A", "B", "C", "D", "E", "F", "G"] }],
  yAxis: [{ width: 50 }],
};

export default function ProductChart({
  title
}) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Grid container display={"flex"} spacing={2} sx={{ mb: 2 }}>
        <Grid>
          <Typography variant="h4" sx={{ mb: 2 }}>
            {title}
          </Typography>
        </Grid>
      </Grid>
      <BarChart
        {...props}
        series={[
          { data: [2400, 1398, 9800, 3908, 4800, 3800, 4300], label: "simple label" },
          { data: [500, 2398, 4300, 3908, 4800, 3800, 4300], label: (location) => `${location} label` },
        ]}
      />
    </LocalizationProvider>
  );
}
