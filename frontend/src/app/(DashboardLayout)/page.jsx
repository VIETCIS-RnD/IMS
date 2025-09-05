"use client";
import Box from "@mui/material/Box";
import { Grid } from "@mui/material";
import PageContainer from "@/app/components/container/PageContainer";
import TopCards from "@/app/components/dashboards/modern/TopCards";
import ProductChart from "@/app/components/dashboards/modern/ProductChart";

export default function Dashboard() {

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
              type="import"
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
              type="export"
            />
          </Grid>
        </Grid>
      </Box>
    </PageContainer>
  );
}
