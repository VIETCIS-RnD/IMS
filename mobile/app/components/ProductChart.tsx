import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, Text, StyleSheet, Dimensions, ScrollView } from "react-native";
import { Picker } from '@react-native-picker/picker';
import { BarChart } from "react-native-gifted-charts";
import { getFetcher } from "../api/globalFetcher";
import { navigate } from "../navigation/navigationRef";

interface StatsItem {
    date: string;
    import_quantity?: number;
    export_quantity?: number;
    product_id: number;
    product_name: string;
    product_color: string;
}

interface ProductData {
    [productId: number]: {
        name: string;
        color: string;
        data: {
            [date: string]: number;
        };
    };
}

const { width } = Dimensions.get("window");

export default function ProductChart({ title, type }: { title: string; type: "import" | "export" }) {
    const [data, setData] = useState<StatsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState("1_week");
    const [error, setError] = useState<string | null>(null);

    const timeRanges = [
        { value: "1_week", label: "1 tuần" },
        { value: "1_month", label: "1 tháng" },
        { value: "3_months", label: "3 tháng" },
        { value: "6_months", label: "6 tháng" },
        { value: "1_year", label: "1 năm" },
    ];

    // Format label theo timeRange
    const formatPeriodLabel = (dateStr: string) => {
        // Nếu là format YYYY-MM-DD (ngày)
        if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
            const date = new Date(dateStr);
            return date.toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit"
            });
        }
        // Nếu là format YYYY-Www (tuần)
        if (dateStr.match(/^\d{4}-W\d{2}$/)) {
            return dateStr.replace(/^\d{4}-W/, 'T');
        }
        // Nếu là format YYYY-MM (tháng)
        if (dateStr.match(/^\d{4}-\d{2}$/)) {
            const [year, month] = dateStr.split('-');
            return `${month}/${year.slice(2)}`;
        }
        // Nếu là format YYYY-Qq (quý)
        if (dateStr.match(/^\d{4}-Q\d$/)) {
            return dateStr.replace(/^\d{4}-/, '');
        }
        return dateStr;
    };

    const fetchStats = async (range = timeRange) => {
        try {
            setLoading(true);
            setError(null);

            const res = await getFetcher(`/api/reports/stats?time_range=${range}`);
            if (res?.data) setData(res.data);
        } catch (e: any) {
            console.error('Error fetching stats:', e);
            if (e.message === 'Authentication required') {
                navigate('Login');
                return;
            }
            setError('Có lỗi khi tải dữ liệu. Vui lòng thử lại sau');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, [timeRange]);

    if (error) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.error}>{error}</Text>
            </View>
        );
    }

    if (loading) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>{title}</Text>
                <ActivityIndicator size="large" color="#2196f3" />
            </View>
        );
    }

    // Chuẩn bị dữ liệu
    const periods: string[] = [];
    const productDataMap: ProductData = {};

    // Tạo danh sách periods và map dữ liệu sản phẩm
    data.forEach(item => {
        // API đã trả về date theo format phù hợp (ngày/tuần/tháng/quý)
        // Chỉ cần dùng trực tiếp item.date làm period
        const periodStr = item.date;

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

        const qty = type === "import" ?
            Number(item.import_quantity || 0) :
            Number(item.export_quantity || 0);

        productDataMap[item.product_id].data[periodStr] = qty;
    });

    // Sắp xếp periods - API đã trả về theo thứ tự đúng
    // Chỉ cần giữ nguyên thứ tự hoặc sort theo string
    periods.sort();

    // API đã trả về dữ liệu đúng format theo timeRange rồi (ngày/tuần/tháng/quý)
    // Chỉ cần hiển thị tất cả periods
    const displayPeriods = periods;
    const products = Object.values(productDataMap);

    // Tạo dữ liệu cho BarChart - QUAN TRỌNG: phải tạo theo đúng format
    const barData = displayPeriods.flatMap((period, periodIndex) => {
        return products.map((product, productIndex) => {
            const value = product.data[period] || 0;
            const isLastInGroup = productIndex === products.length - 1;

            return {
                value: value,
                label: isLastInGroup ? formatPeriodLabel(period) : '', // Format label cho đẹp
                frontColor: product.color || (type === "import" ? "#1976d2" : "#dc3545"),
                spacing: isLastInGroup ? 20 : 2, // Khoảng cách lớn giữa các nhóm ngày
                labelTextStyle: { color: 'gray', fontSize: 9 },
            };
        });
    });

    // Tính max value để scale trục Y
    const maxValue = Math.max(...barData.map(d => d.value), 1);
    const yAxisMax = Math.ceil(maxValue / 10000) * 10000;

    const barWidth = 14;
    const spaceBetweenBars = 4;

    // Mỗi group có n products → group rộng:
    const groupWidth = (barWidth * products.length)
        + (spaceBetweenBars * (products.length - 1))
        + 20; // spacing giữa các group

    const chartWidth = displayPeriods.length * groupWidth;
    const finalChartWidth = Math.max(chartWidth, width - 32); // chừa padding

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{title}</Text>

            <Picker
                selectedValue={timeRange}
                onValueChange={(v) => setTimeRange(v)}
                style={styles.picker}
            >
                {timeRanges.map((range) => (
                    <Picker.Item key={range.value} label={range.label} value={range.value} />
                ))}
            </Picker>

            <View style={styles.chartContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <BarChart
                        data={barData}
                        width={finalChartWidth}
                        height={280}
                        barWidth={10}
                        spacing={2}
                        roundedTop
                        roundedBottom
                        hideRules
                        xAxisThickness={1}
                        yAxisThickness={1}
                        yAxisTextStyle={{ color: 'gray', fontSize: 12 }}
                        xAxisLabelTextStyle={{ color: 'gray', fontSize: 9 }}
                        noOfSections={5}
                        maxValue={yAxisMax}
                        yAxisLabelTexts={
                            yAxisMax > 0
                                ? ['0', `${(yAxisMax * 0.2 / 1000).toFixed(0)}k`, `${(yAxisMax * 0.4 / 1000).toFixed(0)}k`,
                                    `${(yAxisMax * 0.6 / 1000).toFixed(0)}k`, `${(yAxisMax * 0.8 / 1000).toFixed(0)}k`,
                                    `${(yAxisMax / 1000).toFixed(0)}k`]
                                : ['0', '20k', '40k', '60k', '80k', '100k']
                        }
                        renderTooltip={(item: any) => {
                            if (!item.value) return null;
                            return (
                                <View style={styles.tooltip}>
                                    <Text style={styles.tooltipValue}>
                                        {(item.value / 1000).toFixed(1)}k Lít
                                    </Text>
                                </View>
                            );
                        }}
                    />
                </ScrollView>

                <View style={styles.legend}>
                    {products.map(product => (
                        <View key={product.name} style={styles.legendItem}>
                            <View
                                style={[
                                    styles.legendColor,
                                    { backgroundColor: product.color || (type === "import" ? "#1976d2" : "#dc3545") }
                                ]}
                            />
                            <Text style={styles.legendText}>{product.name}</Text>
                        </View>
                    ))}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        backgroundColor: "#fff",
        borderRadius: 12,
        marginTop: 8,
        marginBottom: 16,
        elevation: 2,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.22,
        shadowRadius: 2.22,
    },
    chartContainer: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 8
    },
    title: {
        fontSize: 20,
        fontWeight: "600",
        marginBottom: 16,
        color: "#1a1a1a"
    },
    picker: {
        height: 44,
        marginBottom: 16,
        backgroundColor: "#f5f5f5",
        borderRadius: 8,
    },
    error: {
        color: "#d32f2f",
        textAlign: "center",
        marginVertical: 8,
        fontSize: 14
    },
    tooltip: {
        backgroundColor: 'white',
        top: 40,
        padding: 8,
        borderRadius: 8,
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    tooltipValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1a1a1a'
    },
    legend: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        marginTop: 16,
        gap: 16
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 16
    },
    legendColor: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 8
    },
    legendText: {
        fontSize: 12,
        color: 'gray'
    }
});