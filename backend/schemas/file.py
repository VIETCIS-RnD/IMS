from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class FileBase(BaseModel):
    """Base schema cho File"""

    file_name: str = Field(..., max_length=255, description="Tên file")
    file_path: str = Field(..., max_length=500, description="Đường dẫn file")
    inventory_import_id: int = Field(..., description="ID của inventory import")


class FileCreate(FileBase):
    """Schema để tạo File mới"""

    pass


class FileUpdate(BaseModel):
    """Schema để cập nhật File"""

    file_name: Optional[str] = Field(None, max_length=255, description="Tên file")
    file_path: Optional[str] = Field(None, max_length=500, description="Đường dẫn file")
    inventory_import_id: Optional[int] = Field(
        None, description="ID của inventory import"
    )


class FileResponse(FileBase):
    """Schema response cho File"""

    id: int = Field(..., description="ID của file")
    tenant_id: Optional[int] = Field(None, description="ID của tenant")
    created_at: datetime = Field(..., description="Thời gian tạo")
    updated_at: Optional[datetime] = Field(None, description="Thời gian cập nhật")

    class Config:
        from_attributes = True
