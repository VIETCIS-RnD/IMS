"use client";
import Box from "@mui/material/Box";
import { Grid } from "@mui/material";
import { useEffect, useState } from "react";
import PageContainer from "@/app/components/container/PageContainer";
import TopCards from "@/app/components/dashboards/modern/TopCards";
import ProductChart from "@/app/components/dashboards/modern/ProductChart";
import dayjs from "dayjs";

export default function Dashboard() {
  const today = dayjs(); 
  const sevenDaysAgo = today.subtract(7, "day");

  const [startDateImport, setStartDateImport] = useState(sevenDaysAgo);
  const [endDateImport, setEndDateImport] = useState(today);
  const [startDateExport, setStartDateExport] = useState(sevenDaysAgo);
  const [endDateExport, setEndDateExport] = useState(today);

  return (
    <PageContainer title="Dashboard" description="this is Dashboard">
      <Box
        sx={{
          mt: 3,
        }}
      >
        <Grid container spacing={3}>
          {/* column */}
          <Grid
            size={{
              xs: 12,
              lg: 12,
            }}
          >
            <TopCards />
          </Grid>

          {/* Charts section */}
          <Grid
            size={{
              xs: 12,
              lg: 6,
            }}
          >
            <ProductChart
              title="Thống kê nhập kho"
              startDate={startDateImport}
              endDate={endDateImport}
              setStartDate={setStartDateImport}
              setEndDate={setEndDateImport}
            />
          </Grid>
          <Grid
            size={{
              xs: 12,
              lg: 6,
            }}
          >
            <ProductChart
              title="Thống kê xuất kho"
              startDate={startDateExport}
              endDate={endDateExport}
              setStartDate={setStartDateExport}
              setEndDate={setEndDateExport}
            />
          </Grid>
        </Grid>
      </Box>
    </PageContainer>
  );
}
