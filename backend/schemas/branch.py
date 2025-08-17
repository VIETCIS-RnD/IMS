from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class BranchCreate(BaseModel):
    branch_code: str
    branch_name: str

class BranchUpdate(BaseModel):
    branch_code: Optional[str] = None
    branch_name: Optional[str] = None

class BranchResponse(BaseModel):
    id: int
    branch_code: str
    branch_name: str
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class PaginatedBranchResponse(BaseModel):
    data: List[BranchResponse]
    total: int
    page: int
    page_size: int
