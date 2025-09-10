from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date as Date


class InventoryReportItem(BaseModel):
    """Schema cho một dòng dữ liệu trong báo cáo xuất nhập tồn"""
    
    product_name: str = Field(..., description="Tên mặt hàng")
    date: datetime = Field(..., description="Ngày")
    opening_balance: float = Field(..., description="Tồn đầu ngày (quantity_actual)")
    import_quantity: float = Field(..., description="Số lượng nhập (quantity_actual)")
    export_quantity: float = Field(..., description="Số lượng xuất (quantity_actual)")
    ending_balance: float = Field(..., description="Tồn cuối ngày (quantity_actual)")
    branch_name: str = Field(..., description="Tên chi nhánh")


class InventoryReportRequest(BaseModel):
    """Schema cho request báo cáo xuất nhập tồn"""
    
    product_id: int = Field(..., description="ID mặt hàng (bắt buộc)")
    branch_id: Optional[int] = Field(None, description="ID chi nhánh (nếu không có thì lấy tất cả)")
    start_date: datetime = Field(..., description="Ngày bắt đầu")
    end_date: datetime = Field(..., description="Ngày kết thúc")


class InventoryReportResponse(BaseModel):
    """Schema cho response báo cáo xuất nhập tồn"""
    
    data: List[InventoryReportItem] = Field(..., description="Danh sách dữ liệu báo cáo")
    total_records: int = Field(..., description="Tổng số bản ghi")
    start_date: datetime = Field(..., description="Ngày bắt đầu")
    end_date: datetime = Field(..., description="Ngày kết thúc")
    product_filter: Optional[str] = Field(None, description="Tên mặt hàng được lọc (nếu có)")
    branch_filter: Optional[str] = Field(None, description="Tên chi nhánh được lọc (nếu có)")


class ImportReportRequest(BaseModel):
    start_date: Date
    end_date: Date
    product_id: int
    branch_id: Optional[int] = None

class ImportReportItem(BaseModel):
    product_name: str
    date: datetime
    import_quantity: float
    supplier_name: str
    vehicle_plate: str
    import_code: str
    import_date: datetime
    branch_name: str

class ImportReportResponse(BaseModel):
    items: List[ImportReportItem]
    product_filter: str
    branch_filter: Optional[str] = None
    total_import: float

class ExportReportRequest(BaseModel):
    start_date: Date
    end_date: Date
    product_id: int
    branch_id: Optional[int] = None

class ExportReportItem(BaseModel):
    product_name: str
    date: datetime
    export_quantity: float
    vehicle_plate: str
    export_code: str
    export_date: datetime
    branch_name: str

class ExportReportResponse(BaseModel):
    items: List[ExportReportItem]
    product_filter: str
    branch_filter: Optional[str] = None
    total_export: float

class ProductDailyStatsItem(BaseModel):
    """Schema cho thống kê theo sản phẩm và ngày trong 7 ngày"""
    product_id: int = Field(..., description="ID sản phẩm")
    product_name: str = Field(..., description="Tên sản phẩm")
    product_color: str = Field(..., description="Mã màu sản phẩm")
    date: Date = Field(..., description="Ngày")
    import_quantity: float = Field(..., description="Số lượng nhập ngày (lít)")
    export_quantity: float = Field(..., description="Số lượng xuất ngày (lít)")

class WeeklyStatsResponse(BaseModel):
    """Schema cho thống kê 7 ngày gần nhất theo sản phẩm"""
    data: List[ProductDailyStatsItem] = Field(..., description="Dữ liệu thống kê theo sản phẩm và ngày")

class OverviewReportResponse(BaseModel):
    total_product: int
    total_tank: int
    total_customer: int
    total_supplier: int
    total_vehicle: int
    total_magnetic_card: int
    total_import_orders: int
    total_export_orders: int
    total_import_quantity: float
    total_export_quantity: float
    total_inventory: float