from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from .product import ProductResponse


class TankCreate(BaseModel):
    tank_code: str
    tank_name: str
    capacity: float
    tank_type: int
    product_id: int


class TankUpdate(BaseModel):
    tank_code: Optional[str] = None
    tank_name: Optional[str] = None
    capacity: Optional[float] = None
    tank_type: Optional[int] = None
    product_id: Optional[int] = None


class TankResponse(BaseModel):
    id: int
    tank_code: str
    tank_name: str
    capacity: float
    tank_type: int
    product_id: int
    product: Optional[ProductResponse] = None
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TankUpdateResponse(BaseModel):
    id: int
    tank_code: str
    tank_name: str
    capacity: float
    tank_type: int
    product_id: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedTankResponse(BaseModel):
    data: list[TankResponse]
    total: int
    page: int
    page_size: int
