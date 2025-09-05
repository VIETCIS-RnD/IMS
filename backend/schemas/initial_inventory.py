from pydantic import BaseModel, Field
from datetime import date
from typing import Optional, List


class InitialInventoryBase(BaseModel):
    product_id: int = Field(..., description="ID mặt hàng")
    branch_id: int = Field(..., description="ID chi nhánh")
    effective_date: date = Field(..., description="Ngày hiệu lực tồn ban đầu")
    initial_quantity: float = Field(..., description="Số lượng tồn ban đầu")
    note: Optional[str] = Field(None, description="Ghi chú")


class InitialInventoryCreate(InitialInventoryBase):
    pass


class InitialInventoryUpdate(BaseModel):
    initial_quantity: float = Field(..., description="Số lượng tồn ban đầu")
    note: Optional[str] = Field(None, description="Ghi chú")


class InitialInventoryResponse(BaseModel):
    id: int
    product_id: int
    branch_id: int
    effective_date: date
    initial_quantity: float
    note: Optional[str]

    class Config:
        from_attributes = True


class InitialInventoryListResponse(BaseModel):
    items: List[InitialInventoryResponse]
    total: int

