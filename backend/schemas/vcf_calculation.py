from pydantic import BaseModel, Field
from decimal import Decimal
from typing import Optional


class VCFCalculationRequest(BaseModel):
    actual_quantity: Decimal = Field(..., description="Số lit thực tế")
    temp: Decimal = Field(..., description="Nhiệt độ")
    density: Decimal = Field(..., description="Tỷ trọng")
    density_type: str = Field(default="D15", description="Loại tỷ trọng (D15 hoặc DTT)")


class VCFCalculationResponse(BaseModel):
    temp_out: Decimal = Field(..., description="Nhiệt độ được sử dụng")
    density: Decimal = Field(..., description="Tỷ trọng")
    d_value: Decimal = Field(..., description="Giá trị D")
    vcf: Decimal = Field(..., description="Hệ số VCF")
    kg: Decimal = Field(..., description="Khối lượng (kg)")
    lit15: Decimal = Field(..., description="Thể tích ở 15°C")


class VCFTestResult(BaseModel):
    test_case: int = Field(..., description="Số thứ tự test case")
    input: VCFCalculationRequest = Field(..., description="Dữ liệu đầu vào")
    output: VCFCalculationResponse = Field(..., description="Kết quả tính toán")


class VCFTestResponse(BaseModel):
    results: list[VCFTestResult] = Field(..., description="Danh sách kết quả test")
