from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class SupplierCreate(BaseModel):
    supplier_code: str
    supplier_name: str
    tax_code: Optional[str] = None
    address: Optional[str] = None


class SupplierUpdate(BaseModel):
    supplier_code: Optional[str] = None
    supplier_name: Optional[str] = None
    tax_code: Optional[str] = None
    address: Optional[str] = None


class SupplierResponse(BaseModel):
    id: int
    supplier_code: str
    supplier_name: str
    tax_code: Optional[str] = None
    address: Optional[str] = None
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedSupplierResponse(BaseModel):
    data: list[SupplierResponse]
    total: int
    page: int
    page_size: int
