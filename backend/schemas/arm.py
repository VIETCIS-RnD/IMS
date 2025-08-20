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


class ArmCreate(BaseModel):
    arm_code: str
    arm_name: str
    tank_id: int


class ArmUpdate(BaseModel):
    arm_code: Optional[str] = None
    arm_name: Optional[str] = None
    tank_id: Optional[int] = None


class ArmResponse(BaseModel):
    id: int
    arm_code: str
    arm_name: str
    tank_id: int
    tank: Optional[TankSimpleResponse] = None
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ArmUpdateResponse(BaseModel):
    id: int
    arm_code: str
    arm_name: str
    tank_id: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedArmResponse(BaseModel):
    data: list[ArmResponse]
    total: int
    page: int
    page_size: int
