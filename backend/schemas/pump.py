from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class TankSimpleResponse(BaseModel):
    id: int
    tank_code: str
    tank_name: str
    tank_type: int
    capacity: float
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PumpCreate(BaseModel):
    pump_code: str
    pump_name: str
    tank_id: int


class PumpUpdate(BaseModel):
    pump_code: Optional[str] = None
    pump_name: Optional[str] = None
    tank_id: Optional[int] = None


class PumpResponse(BaseModel):
    id: int
    pump_code: str
    pump_name: str
    tank_id: int
    tank: Optional[TankSimpleResponse] = None
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PumpUpdateResponse(BaseModel):
    id: int
    pump_code: str
    pump_name: str
    tank_id: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedPumpResponse(BaseModel):
    data: list[PumpResponse]
    total: int
    page: int
    page_size: int
