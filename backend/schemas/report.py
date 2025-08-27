from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class InventoryReportItem(BaseModel):
    """Schema cho một dòng dữ liệu trong báo cáo xuất nhập tồn"""
    
    supplier_name: str = Field(..., description="Tên nhà cung cấp")
    date: datetime = Field(..., description="Ngày")
    opening_balance: float = Field(..., description="Tồn đầu ngày (quantity_actual)")
    import_quantity: float = Field(..., description="Số lượng nhập (quantity_actual)")
    export_quantity: float = Field(..., description="Số lượng xuất (quantity_actual)")
    ending_balance: float = Field(..., description="Tồn cuối ngày (quantity_actual)")


class InventoryReportRequest(BaseModel):
    """Schema cho request báo cáo xuất nhập tồn"""
    
    supplier_id: Optional[int] = Field(None, description="ID nhà cung cấp (nếu không có thì lấy tất cả)")
    start_date: datetime = Field(..., description="Ngày bắt đầu")
    end_date: datetime = Field(..., description="Ngày kết thúc")


class InventoryReportResponse(BaseModel):
    """Schema cho response báo cáo xuất nhập tồn"""
    
    data: List[InventoryReportItem] = Field(..., description="Danh sách dữ liệu báo cáo")
    total_records: int = Field(..., description="Tổng số bản ghi")
    start_date: datetime = Field(..., description="Ngày bắt đầu")
    end_date: datetime = Field(..., description="Ngày kết thúc")
    supplier_filter: Optional[str] = Field(None, description="Tên nhà cung cấp được lọc (nếu có)")
