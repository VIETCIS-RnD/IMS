"use client";
import { Box, CardContent, Grid, Typography } from "@mui/material";
import { useState, useEffect } from "react";
import { getFetcher } from "@/app/api/globalFetcher";
import AssignmentIcon from "@mui/icons-material/Assignment";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import InventoryIcon from "@mui/icons-material/Inventory";

const TopCards = () => {
  const [overviewReport, setOverviewReport] = useState({
    total_import_orders: 0,
    total_export_orders: 0,
    total_import_quantity: 0,
    total_export_quantity: 0,
    total_inventory: 0,
  });

  const fetchOverviewReport = async () => {
    const data = await getFetcher("/api/reports/overview");
    if (data) {
      setOverviewReport(data);
    }
  };

  useEffect(() => {
    fetchOverviewReport();
  }, []);

  return (
    <Grid container spacing={3}>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          lg: 2.4,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <AssignmentIcon fontSize="large" color="primary" />
            <Typography
              color={"primary"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Tổng phiếu nhập trong tháng
            </Typography>
            <Typography color={"primary"} variant="h4" fontWeight={600}>
              {overviewReport.total_import_orders}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          lg: 2.4,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <AssignmentOutlinedIcon fontSize="large" color="secondary" />
            <Typography
              color={"secondary"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Tổng phiếu xuất trong tháng
            </Typography>
            <Typography color={"secondary"} variant="h4" fontWeight={600}>
              {overviewReport.total_export_orders}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          lg: 2.4,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <TrendingUpIcon fontSize="large" color="success" />
            <Typography
              color={"success"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Tổng nhập trong tháng (lít)
            </Typography>
            <Typography color={"success"} variant="h4" fontWeight={600}>
              {overviewReport.total_import_quantity.toLocaleString("vi-VN")}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          lg: 2.4,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <TrendingDownIcon fontSize="large" color="warning" />
            <Typography
              color={"warning"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Tổng xuất trong tháng (lít)
            </Typography>
            <Typography color={"warning"} variant="h4" fontWeight={600}>
              {overviewReport.total_export_quantity.toLocaleString("vi-VN")}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          lg: 2.4,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <InventoryIcon fontSize="large" color="info" />
            <Typography
              color={"info"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Tồn kho (lít)
            </Typography>
            <Typography color={"info"} variant="h4" fontWeight={600}>
              {overviewReport.total_inventory.toLocaleString("vi-VN")}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
    </Grid>
  );
};

export default TopCards;
