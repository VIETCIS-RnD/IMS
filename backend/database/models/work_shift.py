from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, DateTime, Integer
from typing import List, Optional, TYPE_CHECKING
from datetime import datetime
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_import import InventoryImport
    from .inventory_export import InventoryExport


class WorkShift(BaseModel):
    """Model cho bảng WorkShift - Lưu trữ thông tin về các ca làm việc"""
    __tablename__ = "work_shifts"
    
    shift_number: Mapped[int] = mapped_column(Integer)
    start_time: Mapped[datetime] = mapped_column(DateTime)
    end_time: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    staff: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    voucher_writer: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    manage_store: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    
    # Relationships
    inventory_imports: Mapped[List["InventoryImport"]] = relationship("InventoryImport", back_populates="work_shift")
    inventory_exports: Mapped[List["InventoryExport"]] = relationship("InventoryExport", back_populates="work_shift")
