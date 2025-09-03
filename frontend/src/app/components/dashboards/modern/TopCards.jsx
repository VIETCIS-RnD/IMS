"use client";
import Image from "next/image";
import { Box, CardContent, Grid, Typography } from "@mui/material";
import { useState, useEffect } from "react";
import { getFetcher } from "@/app/api/globalFetcher";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PropaneTankOutlinedIcon from "@mui/icons-material/PropaneTankOutlined";
import HailOutlinedIcon from "@mui/icons-material/HailOutlined";
import EmojiPeopleOutlinedIcon from "@mui/icons-material/EmojiPeopleOutlined";
import DirectionsBoatOutlinedIcon from "@mui/icons-material/DirectionsBoatOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";

const TopCards = () => {
  const [overviewReport, setOverviewReport] = useState({
    total_product: 0,
    total_tank: 0,
    total_customer: 0,
    total_supplier: 0,
    total_vehicle: 0,
    total_magnetic_card: 0,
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
          sm: 4,
          lg: 2,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <Inventory2OutlinedIcon fontSize="large" color="primary" />
            <Typography
              color={"primary"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Sản phẩm
            </Typography>
            <Typography color={"primary"} variant="h4" fontWeight={600}>
              {overviewReport.total_product}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 4,
          lg: 2,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <HailOutlinedIcon fontSize="large" color="secondary" />
            <Typography
              color={"secondary"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Khách hàng
            </Typography>
            <Typography color={"secondary"} variant="h4" fontWeight={600}>
              {overviewReport.total_customer}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 4,
          lg: 2,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <EmojiPeopleOutlinedIcon fontSize="large" color="info" />
            <Typography
              color={"info"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Nhà cung cấp
            </Typography>
            <Typography color={"info"} variant="h4" fontWeight={600}>
              {overviewReport.total_supplier}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 4,
          lg: 2,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <PropaneTankOutlinedIcon fontSize="large" color="warning" />
            <Typography
              color={"warning"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Bồn chứa
            </Typography>
            <Typography color={"warning"} variant="h4" fontWeight={600}>
              {overviewReport.total_tank}
            </Typography>
          </CardContent>
        </Box>
      </Grid>

      <Grid
        size={{
          xs: 12,
          sm: 4,
          lg: 2,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <DirectionsBoatOutlinedIcon fontSize="large" color="success" />
            <Typography
              color={"success"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Phương tiện
            </Typography>
            <Typography color={"success"} variant="h4" fontWeight={600}>
              {overviewReport.total_vehicle}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 4,
          lg: 2,
        }}
      >
        <Box bgcolor={"primary.light"} textAlign="center">
          <CardContent>
            <CreditCardOutlinedIcon fontSize="large" color="error" />
            <Typography
              color={"error"}
              mt={1}
              variant="subtitle1"
              fontWeight={600}
            >
              Thẻ magnetic
            </Typography>
            <Typography color={"error"} variant="h4" fontWeight={600}>
              {overviewReport.total_magnetic_card}
            </Typography>
          </CardContent>
        </Box>
      </Grid>
    </Grid>
  );
};

export default TopCards;
