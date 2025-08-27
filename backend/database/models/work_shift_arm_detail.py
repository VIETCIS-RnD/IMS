from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, BigInteger, ForeignKey
from typing import Optional, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .work_shift import WorkShift
    from .arm import Arm


class WorkShiftArmDetail(BaseModel):
    """Model cho bảng WorkShiftArmDetail - Chi tiết thông tin arm trong ca làm việc"""

    __tablename__ = "work_shift_arm_details"

    work_shift_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("work_shifts.id"), index=True
    )
    arm_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("arms.id"), index=True)

    # Chỉ số đầu, cuối và xuất thử
    initial_reading: Mapped[float] = mapped_column(Numeric(23, 2), default=0)
    final_reading: Mapped[float] = mapped_column(Numeric(23, 2), default=0)
    trial_export: Mapped[float] = mapped_column(Numeric(23, 2), default=0)

    # Lượng xuất (tính toán từ final - initial - trial)
    export_quantity: Mapped[float] = mapped_column(Numeric(23, 2), default=0)

    # Cached fields từ arm relationship
    arm_code: Mapped[Optional[str]] = mapped_column(nullable=True)
    arm_name: Mapped[Optional[str]] = mapped_column(nullable=True)

    # Relationships
    work_shift: Mapped["WorkShift"] = relationship(
        "WorkShift", back_populates="arm_details"
    )
    arm: Mapped["Arm"] = relationship("Arm")

    class Config:
        from_attributes = True
