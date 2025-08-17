from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, Integer, BigInteger, ForeignKey
from typing import Optional, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .work_shift import WorkShift
    from .pump import Pump


class WorkShiftPumpDetail(BaseModel):
    """Model cho bảng WorkShiftPumpDetail - Chi tiết thông tin pump trong ca làm việc"""
    __tablename__ = "work_shift_pump_details"
    
    work_shift_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("work_shifts.id"), index=True)
    pump_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("pumps.id"), index=True)
    
    # Chỉ số đầu, cuối và xuất thử
    initial_reading: Mapped[float] = mapped_column(Numeric(10, 2), default=0)
    final_reading: Mapped[float] = mapped_column(Numeric(10, 2), default=0)
    trial_export: Mapped[float] = mapped_column(Numeric(10, 2), default=0)
    
    # Lượng xuất (tính toán từ final - initial - trial)
    export_quantity: Mapped[float] = mapped_column(Numeric(10, 2), default=0)
    
    # Cached fields từ pump relationship
    pump_code: Mapped[Optional[str]] = mapped_column(nullable=True)
    pump_name: Mapped[Optional[str]] = mapped_column(nullable=True)
    
    # Relationships
    work_shift: Mapped["WorkShift"] = relationship("WorkShift", back_populates="pump_details")
    pump: Mapped["Pump"] = relationship("Pump")
    
    class Config:
        from_attributes = True
