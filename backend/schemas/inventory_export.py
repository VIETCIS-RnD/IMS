from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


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
    start_time: Optional[datetime] = Field(None, description="Thời gian bắt đầu")
    finish_time: Optional[datetime] = Field(None, description="Thời gian kết thúc")
    order_no: int = Field(..., description="Số thứ tự")
    status: int = Field(..., description="Trạng thái")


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
    start_time: Optional[datetime] = Field(None, description="Thời gian bắt đầu")
    finish_time: Optional[datetime] = Field(None, description="Thời gian kết thúc")
    order_no: Optional[int] = Field(None, description="Số thứ tự")
    status: Optional[int] = Field(None, description="Trạng thái")
    seal: Optional[str] = Field(None, max_length=30, description="Niêm phong")
    seal_sample: Optional[str] = Field(None, max_length=30, description="Niêm mẫu")


class ExportDetailResponse(ExportDetailBase):
    """Schema response cho ExportDetail"""
    id: int
    inventory_export_id: int
    created_at: datetime
    updated_at: Optional[datetime]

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
    export_details: Optional[List[ExportDetailCreate]] = Field(None, description="Danh sách chi tiết xuất kho")


class InventoryExportUpdate(BaseModel):
    """Schema để cập nhật InventoryExport"""
    work_shift_id: Optional[int] = Field(None, description="ID của ca làm việc")
    branch_id: Optional[int] = Field(None, description="ID của chi nhánh")
    vehicle_id: Optional[int] = Field(None, description="ID của xe")
    magnetic_card_id: Optional[int] = Field(None, description="ID của thẻ từ")
    export_date: Optional[datetime] = Field(None, description="Ngày xuất kho")
    export_code: Optional[str] = Field(None, max_length=30, description="Mã xuất kho")
    trans_type: Optional[int] = Field(None, description="Loại giao dịch")


class VehicleInfo(BaseModel):
    """Thông tin xe"""
    id: int
    driver_name: Optional[str]
    license_plate: str
    vehicle_type: int
    barem_deadline: Optional[datetime]


class VehicleCompartmentInfo(BaseModel):
    """Thông tin ngăn xe"""
    id: int
    slot_number: int
    capacity: float


class InventoryExportResponse(InventoryExportBase):
    """Schema response cho InventoryExport"""
    id: int
    created_at: datetime
    updated_at: Optional[datetime]
    vehicle: Optional[VehicleInfo] = None
    export_details: Optional[List[ExportDetailResponse]] = None

    class Config:
        from_attributes = True


class PaginatedInventoryExportResponse(BaseModel):
    """Schema response phân trang cho InventoryExport"""
    data: List[InventoryExportResponse]
    total: int
    page: int
    page_size: int



