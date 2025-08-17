from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class MagneticCardCreate(BaseModel):
    card_code: str
    status: int


class MagneticCardUpdate(BaseModel):
    card_code: Optional[str] = None
    status: Optional[int] = None


class MagneticCardResponse(BaseModel):
    id: int
    card_code: str
    status: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedMagneticCardResponse(BaseModel):
    data: list[MagneticCardResponse]
    total: int
    page: int
    page_size: int
