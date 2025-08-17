from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class ProductCreate(BaseModel):
    product_code: str
    product_name: str
    description: Optional[str] = None
    color: str


class ProductUpdate(BaseModel):
    product_code: Optional[str] = None
    product_name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None


class ProductResponse(BaseModel):
    id: int
    product_code: str
    product_name: str
    description: Optional[str] = None
    color: str
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedProductResponse(BaseModel):
    data: list[ProductResponse]
    total: int
    page: int
    page_size: int
