"use client";
import ReactECharts from 'echarts-for-react';
import { Grid, Typography, FormControl, InputLabel, Select, MenuItem, Box } from "@mui/material";
import { useState, useEffect } from "react";
import { getFetcher } from "@/app/api/globalFetcher";

export default function ProductChart({
  title,
  type // "import" hoặc "export"
}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("1_week");

  // Định nghĩa các khoảng thời gian
  const timeRanges = [
    { value: "1_week", label: "1 tuần" },
    { value: "1_month", label: "1 tháng" },
    { value: "3_months", label: "3 tháng" },
    { value: "6_months", label: "6 tháng" },
    { value: "1_year", label: "1 năm" },
    { value: "3_years", label: "3 năm" }
  ];

  const fetchStats = async (range = timeRange) => {
    try {
      setLoading(true);
      const response = await getFetcher(`/api/reports/stats?time_range=${range}`);
      if (response && response.data) {
        setData(response.data);
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [timeRange]);

  const handleTimeRangeChange = (event) => {
    setTimeRange(event.target.value);
  };

  // Chuẩn bị dữ liệu cho ECharts - theo cách của code mẫu
  const periods = [];
  const productDataMap = {};
  
  // Tạo danh sách periods và map dữ liệu sản phẩm
  data.forEach(item => {
    const date = new Date(item.date);
    let periodStr;
    
    // Format period dựa trên timeRange
    if (timeRange === "3_months") {
      // Format theo tuần: "01-07/01" hoặc "25/12-01/01"
      const startOfWeek = new Date(date);
      startOfWeek.setDate(date.getDate() - date.getDay() + 1); // Thứ 2
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      
      if (startOfWeek.getMonth() === endOfWeek.getMonth()) {
        periodStr = `${startOfWeek.getDate().toString().padStart(2, '0')}-${endOfWeek.getDate().toString().padStart(2, '0')}/${(startOfWeek.getMonth() + 1).toString().padStart(2, '0')}`;
      } else {
        periodStr = `${startOfWeek.getDate().toString().padStart(2, '0')}/${(startOfWeek.getMonth() + 1).toString().padStart(2, '0')}-${endOfWeek.getDate().toString().padStart(2, '0')}/${(endOfWeek.getMonth() + 1).toString().padStart(2, '0')}`;
      }
    } else if (["6_months", "1_year", "3_years"].includes(timeRange)) {
      // Format theo tháng: "Tháng 1/2024"
      periodStr = `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`;
    } else {
      // Format theo ngày: "01/01"
      periodStr = date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
    }
    
    if (!periods.includes(periodStr)) {
      periods.push(periodStr);
    }
    
    if (!productDataMap[item.product_id]) {
      productDataMap[item.product_id] = {
        name: item.product_name,
        color: item.product_color,
        data: {}
      };
    }
    
    // Lưu dữ liệu cho period này
    const currentValue = productDataMap[item.product_id].data[periodStr] || 0;
    const newValue = type === "import" ? item.import_quantity : item.export_quantity;
    productDataMap[item.product_id].data[periodStr] = currentValue + newValue;
  });
  
  // Sắp xếp periods theo thứ tự thời gian
  periods.sort((a, b) => {
    if (timeRange === "3_months") {
      // Sắp xếp theo tuần - tìm ngày đầu tuần
      const aWeekStart = a.split('-')[0];
      const bWeekStart = b.split('-')[0];
      const aDate = new Date(aWeekStart.split('/').reverse().join('-'));
      const bDate = new Date(bWeekStart.split('/').reverse().join('-'));
      return aDate - bDate;
    } else if (["6_months", "1_year", "3_years"].includes(timeRange)) {
      // Sắp xếp theo tháng
      const aMonth = a.match(/Tháng (\d+)\/(\d+)/);
      const bMonth = b.match(/Tháng (\d+)\/(\d+)/);
      if (aMonth && bMonth) {
        const aDate = new Date(parseInt(aMonth[2]), parseInt(aMonth[1]) - 1);
        const bDate = new Date(parseInt(bMonth[2]), parseInt(bMonth[1]) - 1);
        return aDate - bDate;
      }
    } else {
      // Sắp xếp theo ngày
      const aDate = new Date(a.split('/').reverse().join('-'));
      const bDate = new Date(b.split('/').reverse().join('-'));
      return aDate - bDate;
    }
    return 0;
  });

  // Tạo series cho ECharts
  const series = Object.values(productDataMap).map(product => {
    const productData = periods.map(period => product.data[period] || 0);
    return {
      name: product.name,
      type: 'bar',
      data: productData,
      itemStyle: {
        color: product.color
      },
      emphasis: {
        focus: 'series'
      }
    };
  });

  // Cấu hình ECharts
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: function (params) {
        let result = params[0].axisValue + '<br/>';
        params.forEach(param => {
          result += param.marker + param.seriesName + ': ' + param.value.toLocaleString('vi-VN') + ' lít<br/>';
        });
        return result;
      }
    },
    legend: {
      data: Object.values(productDataMap).map(p => p.name),
      bottom: 0,
      type: 'scroll'
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '5%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: periods,
      axisLabel: {
        rotate: 45
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: function (value) {
          return value.toLocaleString('vi-VN');
        }
      }
    },
    series: series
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
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography variant="h3">
            {title}
          </Typography>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Khoảng thời gian</InputLabel>
            <Select
              value={timeRange}
              label="Khoảng thời gian"
              onChange={handleTimeRangeChange}
            >
              {timeRanges.map((range) => (
                <MenuItem key={range.value} value={range.value}>
                  {range.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        <ReactECharts 
          option={option} 
          style={{ height: '500px', width: '100%' }}
          opts={{ renderer: 'canvas' }}
        />
      </Grid>
    </Grid>
  );
}
