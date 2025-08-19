from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import DateTime, BigInteger, Date, String, Boolean
from typing import List, Optional, TYPE_CHECKING
from datetime import datetime, date
from .base import BaseModel

if TYPE_CHECKING:
    from .work_shift_pump_detail import WorkShiftPumpDetail
    from .work_shift_tank_detail import WorkShiftTankDetail
    from .inventory_import import InventoryImport
    from .inventory_export import InventoryExport


class WorkShift(BaseModel):
    """Model cho bảng WorkShift - Lưu trữ thông tin về các ca làm việc"""

    __tablename__ = "work_shifts"

    shift_date: Mapped[date] = mapped_column(Date, index=True)
    shift_number: Mapped[int] = mapped_column(BigInteger, index=True)
    shift_start_time: Mapped[datetime] = mapped_column(DateTime)
    shift_end_time: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Thông tin nhân viên
    sealing_staff: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    ticket_writer: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    warehouse_manager: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)

    # Trạng thái ca
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_closed: Mapped[bool] = mapped_column(Boolean, default=False)

    # Relationships
    pump_details: Mapped[List["WorkShiftPumpDetail"]] = relationship(
        "WorkShiftPumpDetail", back_populates="work_shift"
    )
    tank_details: Mapped[List["WorkShiftTankDetail"]] = relationship(
        "WorkShiftTankDetail", back_populates="work_shift"
    )
    inventory_imports: Mapped[List["InventoryImport"]] = relationship(
        "InventoryImport", back_populates="work_shift"
    )
    inventory_exports: Mapped[List["InventoryExport"]] = relationship(
        "InventoryExport", back_populates="work_shift"
    )

    class Config:
        from_attributes = True
