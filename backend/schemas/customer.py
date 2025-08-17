from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class CustomerCreate(BaseModel):
    customer_code: str
    customer_name: str
    address: Optional[str] = None
    taxcode: Optional[str] = None

class CustomerUpdate(BaseModel):
    customer_code: Optional[str] = None
    customer_name: Optional[str] = None
    address: Optional[str] = None
    taxcode: Optional[str] = None

class CustomerResponse(BaseModel):
    id: int
    customer_code: str
    customer_name: str
    address: Optional[str]
    taxcode: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class PaginatedCustomerResponse(BaseModel):
    data: List[CustomerResponse]
    total: int
    page: int
    page_size: int
