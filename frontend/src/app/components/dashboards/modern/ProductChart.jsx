"use client";
import { BarChart } from "@mui/x-charts/BarChart";
import { Grid, Typography } from "@mui/material";
import { useState, useEffect } from "react";
import { getFetcher } from "@/app/api/globalFetcher";

export default function ProductChart({
  title,
  type // "import" hoặc "export"
}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchWeeklyStats = async () => {
    try {
      setLoading(true);
      const response = await getFetcher("/api/reports/weekly-stats");
      if (response && response.data) {
        setData(response.data);
      }
    } catch (error) {
      console.error("Error fetching weekly stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeeklyStats();
  }, []);

  // Chuẩn bị dữ liệu cho chart theo sản phẩm
  const dateList = [];
  const productMap = {};
  
  // Tạo danh sách ngày và map sản phẩm
  data.forEach(item => {
    const date = new Date(item.date);
    const dateStr = date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
    
    if (!dateList.includes(dateStr)) {
      dateList.push(dateStr);
    }
    
    if (!productMap[item.product_id]) {
      productMap[item.product_id] = {
        name: item.product_name,
        color: item.product_color,
        data: {}
      };
    }
    
    productMap[item.product_id].data[dateStr] = type === "import" ? item.import_quantity : item.export_quantity;
  });

  // Tạo series cho từng sản phẩm
  const series = Object.values(productMap).map(product => {
    const productData = dateList.map(date => product.data[date] || 0);
    return {
      data: productData,
      label: product.name,
      color: product.color,
      valueFormatter: (value) => value ? value.toLocaleString("vi-VN") : "0",
    };
  });

  const props = {
    height: 500,
    margin: {
      left: 96,
      bottom: 96,
    },
    xAxis: [{ scaleType: "band", data: dateList }],
    yAxis: [{ width: 50 }],
    slotProps: {
      legend: {
        direction: "row",
        position: { vertical: "bottom", horizontal: "middle" },
      },
    },
    // barLabel: (item) => item.value.toLocaleString("vi-VN"),
  };

  if (loading) {
    return (
      <Grid container display={"flex"} spacing={2} sx={{ mb: 2 }}>
        <Grid>
          <Typography variant="h4" sx={{ mb: 2 }}>
            {title}
          </Typography>
        </Grid>
        <Grid>
          <Typography>Đang tải dữ liệu...</Typography>
        </Grid>
      </Grid>
    );
  }

  return (
    <Grid container display={"flex"} spacing={2} sx={{ mb: 2 }}>
      <Grid width={"100%"} border={"1px solid #ddd"} borderRadius={2} padding={2}>
        <Typography variant="h3" sx={{ mb: 2 }}>
          {title}
        </Typography>
        <BarChart {...props} series={series} />
      </Grid>
    </Grid>
  );
}
