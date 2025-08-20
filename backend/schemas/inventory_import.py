from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from .vehicle import VehicleResponse, VehicleCompartmentResponse
from .supplier import SupplierResponse
from .work_shift import WorkShiftSimpleResponse
from .branch import BranchResponse
from .product import ProductResponse
from .file import FileResponse


class ImportDetailBase(BaseModel):
    """Base schema cho ImportDetail"""

    product_id: int = Field(..., description="ID của sản phẩm")
    temperature: Optional[float] = Field(None, description="Nhiệt độ")
    density: Optional[float] = Field(None, description="Tỷ trọng")
    vcf: Optional[float] = Field(None, description="Hệ số hiệu chỉnh thể tích")
    wcf: Optional[float] = Field(None, description="Hệ số hiệu chỉnh trọng lượng")
    quantity: Optional[float] = Field(None, description="Số lượng")
    ltt: Optional[float] = Field(None, description="LTT")
    l15: Optional[float] = Field(None, description="L15")
    kilogram: Optional[float] = Field(None, description="Kilogram")
    appraisal_date: Optional[datetime] = Field(None, description="Ngày thẩm định")
    ltt_appraisal: Optional[float] = Field(None, description="LTT thẩm định")
    l15_appraisal: Optional[float] = Field(None, description="L15 thẩm định")
    kilogram_appraisal: Optional[float] = Field(None, description="Kilogram thẩm định")


class ImportDetailCreate(ImportDetailBase):
    """Schema để tạo ImportDetail mới"""

    pass


class ImportDetailUpdate(ImportDetailBase):
    """Schema để cập nhật ImportDetail"""

    product_id: Optional[int] = Field(None, description="ID của sản phẩm")
    temperature: Optional[float] = Field(None, description="Nhiệt độ")
    density: Optional[float] = Field(None, description="Tỷ trọng")
    vcf: Optional[float] = Field(None, description="Hệ số hiệu chỉnh thể tích")
    wcf: Optional[float] = Field(None, description="Hệ số hiệu chỉnh trọng lượng")
    quantity: Optional[float] = Field(None, description="Số lượng")
    ltt: Optional[float] = Field(None, description="LTT")
    l15: Optional[float] = Field(None, description="L15")
    kilogram: Optional[float] = Field(None, description="Kilogram")
    appraisal_date: Optional[datetime] = Field(None, description="Ngày thẩm định")
    ltt_appraisal: Optional[float] = Field(None, description="LTT thẩm định")
    l15_appraisal: Optional[float] = Field(None, description="L15 thẩm định")
    kilogram_appraisal: Optional[float] = Field(None, description="Kilogram thẩm định")


class ImportDetailResponse(ImportDetailBase):
    """Schema response cho ImportDetail"""

    id: int
    product: Optional["ProductResponse"] = None

    class Config:
        from_attributes = True


class ImportDetailCompartmentBase(BaseModel):
    """Base schema cho ImportDetailCompartment"""

    compartment_id: int = Field(..., description="ID của khoang xe")
    vehicle_id: int = Field(..., description="ID của xe")
    quantity: float = Field(..., description="Số lượng")


class ImportDetailCompartmentCreate(ImportDetailCompartmentBase):
    """Schema để tạo ImportDetailCompartment mới"""

    pass


class ImportDetailCompartmentUpdate(ImportDetailCompartmentBase):
    """Schema để cập nhật ImportDetailCompartment"""

    compartment_id: Optional[int] = Field(None, description="ID của khoang xe")
    vehicle_id: Optional[int] = Field(None, description="ID của xe")
    quantity: Optional[float] = Field(None, description="Số lượng")


class ImportDetailCompartmentResponse(ImportDetailCompartmentBase):
    """Schema response cho ImportDetailCompartment"""

    id: int
    compartment: Optional[VehicleCompartmentResponse] = None

    class Config:
        from_attributes = True


class InventoryImportBase(BaseModel):
    """Base schema cho InventoryImport"""

    voucher_date: datetime = Field(..., description="Ngày chứng từ")
    trans_type: int = Field(..., description="Loại giao dịch")
    work_shift_id: int = Field(..., description="ID của ca làm việc")
    supplier_id: int = Field(..., description="ID của nhà cung cấp")
    branch_id: int = Field(..., description="ID của chi nhánh")
    vehicle_id: int = Field(..., description="ID của xe")
    note: Optional[str] = Field(None, max_length=300, description="Ghi chú")
    import_no: Optional[int] = Field(None, description="Số nhập kho")
    import_code: Optional[str] = Field(None, description="Mã nhập kho")
    import_date: datetime = Field(..., description="Ngày nhập kho")
    source_product: int = Field(..., description="Nguồn sản phẩm")


class InventoryImportCreate(InventoryImportBase):
    """Schema để tạo InventoryImport mới"""

    import_details: List[ImportDetailCreate] = []
    import_detail_compartments: List[ImportDetailCompartmentCreate] = []
    # files_list không cần nữa vì sẽ upload file riêng


class InventoryImportUpdate(BaseModel):
    """Schema để cập nhật InventoryImport"""

    voucher_date: Optional[datetime] = Field(None, description="Ngày chứng từ")
    trans_type: Optional[int] = Field(None, description="Loại giao dịch")
    work_shift_id: Optional[int] = Field(None, description="ID của ca làm việc")
    supplier_id: Optional[int] = Field(None, description="ID của nhà cung cấp")
    branch_id: Optional[int] = Field(None, description="ID của chi nhánh")
    vehicle_id: Optional[int] = Field(None, description="ID của xe")
    note: Optional[str] = Field(None, max_length=300, description="Ghi chú")
    import_no: Optional[int] = Field(None, description="Số nhập kho")
    import_code: Optional[str] = Field(None, description="Mã nhập kho")
    import_date: Optional[datetime] = Field(None, description="Ngày nhập kho")
    source_product: Optional[int] = Field(None, description="Nguồn sản phẩm")
    import_details: Optional[List[ImportDetailCreate]] = None
    import_detail_compartments: Optional[List[ImportDetailCompartmentCreate]] = None
    files_list: Optional[List[str]] = None  # List of file names for files table


class InventoryImportResponse(InventoryImportBase):
    """Schema response cho InventoryImport"""

    id: int
    import_details: List[ImportDetailResponse] = []
    import_detail_compartments: List[ImportDetailCompartmentResponse] = []
    files: List[FileResponse] = []
    vehicle: Optional[VehicleResponse] = None
    supplier: Optional[SupplierResponse] = None
    work_shift: Optional[WorkShiftSimpleResponse] = None
    branch: Optional[BranchResponse] = None

    class Config:
        from_attributes = True


class InventoryImportUpdateResponse(InventoryImportBase):
    """Schema response cho InventoryImport khi update"""

    id: int
    import_details: List[ImportDetailResponse] = []
    import_detail_compartments: List[ImportDetailCompartmentResponse] = []
    files: List[FileResponse] = []
    vehicle: Optional[VehicleResponse] = None
    supplier: Optional[SupplierResponse] = None
    work_shift: Optional[WorkShiftSimpleResponse] = None

    class Config:
        from_attributes = True


class PaginatedInventoryImportResponse(BaseModel):
    """Schema response cho danh sách InventoryImport có phân trang"""

    data: List[InventoryImportResponse]
    total: int
    page: int
    page_size: int
