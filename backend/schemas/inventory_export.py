from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from .vehicle import VehicleResponse
from .magnetic_card import MagneticCardResponse
from .work_shift import WorkShiftSimpleResponse


class ExportDetailBase(BaseModel):
    """Base schema cho ExportDetail"""

    product_id: int = Field(..., description="ID của sản phẩm")
    customer_id: Optional[int] = Field(None, description="ID của khách hàng")
    pump_id: Optional[int] = Field(None, description="ID của pump")
    compartment_id: int = Field(..., description="ID của ngăn xe")
    quantity: float = Field(..., description="Số lượng dự kiến")
    seal: Optional[str] = Field(None, max_length=30, description="Niêm phong")
    seal_sample: Optional[str] = Field(None, max_length=30, description="Niêm mẫu")
    quantity_actual: Optional[float] = Field(None, description="Số lượng thực tế")
    temperature: Optional[float] = Field(None, description="Nhiệt độ")
    acc_before: Optional[float] = Field(None, description="Số đếm trước")
    acc_after: Optional[float] = Field(None, description="Số đếm sau")
    status: int = Field(
        ..., description="Trạng thái: 1-mới tạo, 2-đang tiến hành, 3-đã hoàn thành"
    )


class ExportDetailCreate(ExportDetailBase):
    """Schema để tạo ExportDetail mới"""

    pass


class ExportDetailUpdate(BaseModel):
    """Schema để cập nhật ExportDetail"""

    product_id: Optional[int] = Field(None, description="ID của sản phẩm")
    customer_id: Optional[int] = Field(None, description="ID của khách hàng")
    pump_id: Optional[int] = Field(None, description="ID của pump")
    compartment_id: Optional[int] = Field(None, description="ID của ngăn xe")
    quantity: Optional[float] = Field(None, description="Số lượng dự kiến")
    quantity_actual: Optional[float] = Field(None, description="Số lượng thực tế")
    temperature: Optional[float] = Field(None, description="Nhiệt độ")
    acc_before: Optional[float] = Field(None, description="Số đếm trước")
    acc_after: Optional[float] = Field(None, description="Số đếm sau")
    seal: Optional[str] = Field(None, max_length=30, description="Niêm phong")
    seal_sample: Optional[str] = Field(None, max_length=30, description="Niêm mẫu")
    status: Optional[int] = Field(
        None, description="Trạng thái: 1-mới tạo, 2-đang tiến hành, 3-đã hoàn thành"
    )


class ExportDetailResponse(ExportDetailBase):
    """Schema response cho ExportDetail"""

    id: int
    inventory_export_id: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class InventoryExportBase(BaseModel):
    """Base schema cho InventoryExport"""

    work_shift_id: int = Field(..., description="ID của ca làm việc")
    branch_id: int = Field(..., description="ID của chi nhánh")
    vehicle_id: int = Field(..., description="ID của xe")
    magnetic_card_id: int = Field(..., description="ID của thẻ từ")
    export_date: datetime = Field(..., description="Ngày xuất kho")
    export_code: str = Field(..., max_length=30, description="Mã xuất kho")
    trans_type: int = Field(..., description="Loại giao dịch")


class InventoryExportCreate(InventoryExportBase):
    """Schema để tạo InventoryExport mới"""

    export_details: List[ExportDetailCreate] = []


class InventoryExportUpdate(BaseModel):
    """Schema để cập nhật InventoryExport"""

    work_shift_id: Optional[int] = Field(None, description="ID của ca làm việc")
    branch_id: Optional[int] = Field(None, description="ID của chi nhánh")
    vehicle_id: Optional[int] = Field(None, description="ID của xe")
    magnetic_card_id: Optional[int] = Field(None, description="ID của thẻ từ")
    export_date: Optional[datetime] = Field(None, description="Ngày xuất kho")
    export_code: Optional[str] = Field(None, max_length=30, description="Mã xuất kho")
    trans_type: Optional[int] = Field(None, description="Loại giao dịch")
    export_details: Optional[List[ExportDetailCreate]] = None


class InventoryExportResponse(InventoryExportBase):
    """Schema response cho InventoryExport"""

    id: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    vehicle: Optional[VehicleResponse] = None
    work_shift: Optional[WorkShiftSimpleResponse] = None
    magnetic_card: Optional[MagneticCardResponse] = None
    export_details: List[ExportDetailResponse] = []

    class Config:
        from_attributes = True


class InventoryExportUpdateResponse(BaseModel):
    """Schema response cho InventoryExport khi update"""

    id: int
    work_shift_id: int
    branch_id: int
    vehicle_id: int
    magnetic_card_id: int
    export_date: datetime
    export_code: str
    trans_type: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedInventoryExportResponse(BaseModel):
    """Schema response phân trang cho InventoryExport"""

    data: List[InventoryExportResponse]
    total: int
    page: int
    page_size: int
