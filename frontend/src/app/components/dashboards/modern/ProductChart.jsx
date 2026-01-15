"use client";
import ReactECharts from 'echarts-for-react';
import { Grid, Typography, FormControl, InputLabel, Select, MenuItem, Box, useTheme } from "@mui/material";
import { useState, useEffect } from "react";
import { getFetcher } from "@/app/api/globalFetcher";
import { m } from 'framer-motion';

export default function ProductChart({
  title,
  type // "import" hoặc "export"
}) {
  const theme = useTheme();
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
    } else if (["6_months", "1_year"].includes(timeRange)) {
      // Format theo tháng: "Tháng 1/2024"
      periodStr = `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`;
    } else if (timeRange === "3_years") {
      // Format theo quý: "Q1/2024"
      const quarter = Math.floor(date.getMonth() / 3) + 1;
      periodStr = `Q${quarter}/${date.getFullYear()}`;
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
    } else if (["6_months", "1_year"].includes(timeRange)) {
      // Sắp xếp theo tháng
      const aMonth = a.match(/Tháng (\d+)\/(\d+)/);
      const bMonth = b.match(/Tháng (\d+)\/(\d+)/);
      if (aMonth && bMonth) {
        const aDate = new Date(parseInt(aMonth[2]), parseInt(aMonth[1]) - 1);
        const bDate = new Date(parseInt(bMonth[2]), parseInt(bMonth[1]) - 1);
        return aDate - bDate;
      }
    } else if (timeRange === "3_years") {
      // Sắp xếp theo quý
      const aQuarter = a.match(/Q(\d+)\/(\d+)/);
      const bQuarter = b.match(/Q(\d+)\/(\d+)/);
      if (aQuarter && bQuarter) {
        const aDate = new Date(parseInt(aQuarter[2]), (parseInt(aQuarter[1]) - 1) * 3);
        const bDate = new Date(parseInt(bQuarter[2]), (parseInt(bQuarter[1]) - 1) * 3);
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

  // Cấu hình ECharts responsive với theme
  const isDark = theme.palette.mode === 'dark';
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
        shadowStyle: {
          color: isDark ? 'rgba(0, 0, 0, 0.1)' : 'rgba(0, 0, 0, 0.05)'
        }
      },
      backgroundColor: isDark ? 'rgba(50, 50, 50, 0.95)' : 'rgba(255, 255, 255, 0.95)',
      borderColor: isDark ? '#666' : '#ddd',
      borderWidth: 1,
      textStyle: {
        color: isDark ? '#fff' : '#333',
        fontSize: 14
      },
      formatter: function (params) {
        const titleColor = isDark ? '#fff' : '#333';
        const labelColor = isDark ? '#fff' : '#666';
        const valueColor = isDark ? '#4fc3f7' : '#1976d2';
        
        let result = `<div style="color: ${titleColor}; font-weight: bold;">${params[0].axisValue}</div>`;
        params.forEach(param => {
          result += `<div style="margin: 4px 0;">${param.marker}<span style="color: ${labelColor};">${param.seriesName}: </span><span style="color: ${valueColor}; font-weight: bold;">${param.value.toLocaleString('vi-VN')} lít</span></div>`;
        });
        return result;
      }
    },
    legend: {
      data: Object.values(productDataMap).map(p => p.name),
      top: 10,
      type: 'scroll',
      textStyle: {
        color: isDark ? '#e0e0e0' : '#666',
        fontSize: 12
      },
      itemGap: 20
    },
    grid: {
      left: '5%',
      right: '5%',
      bottom: '5%',
      top: '10%',
      containLabel: true,
      backgroundColor: 'transparent',
      borderColor: isDark ? '#444' : '#e0e0e0'
    },
    xAxis: {
      type: 'category',
      data: periods,
      axisLabel: {
        rotate: 45,
        color: isDark ? '#e0e0e0' : '#666',
        fontSize: 11,
        margin: 8
      },
      axisLine: {
        lineStyle: {
          color: isDark ? '#666' : '#ccc'
        }
      },
      axisTick: {
        lineStyle: {
          color: isDark ? '#666' : '#ccc'
        }
      }
    },
    yAxis: {
      type: 'value',
      name: 'Số lượng (lít)',
      nameTextStyle: {
        color: isDark ? '#e0e0e0' : '#666',
        fontSize: 12,
        fontWeight: 'bold',
      },
      axisLabel: {
        color: isDark ? '#e0e0e0' : '#666',
        fontSize: 11,
        formatter: function (value) {
          return value.toLocaleString('vi-VN');
        }
      },
      axisLine: {
        lineStyle: {
          color: isDark ? '#666' : '#ccc'
        }
      },
      axisTick: {
        lineStyle: {
          color: isDark ? '#666' : '#ccc'
        }
      },
      splitLine: {
        lineStyle: {
          color: isDark ? '#444' : '#f0f0f0',
          type: 'dashed'
        }
      }
    },
    series: series.map((s, index) => ({
      ...s,
      itemStyle: {
        ...s.itemStyle,
        borderRadius: [4, 4, 0, 0],
        shadowBlur: 4,
        shadowColor: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
      },
      emphasis: {
        focus: 'series',
        itemStyle: {
          shadowBlur: 8,
          shadowColor: s.itemStyle.color
        }
      }
    }))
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
