from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, BigInteger, ForeignKey
from typing import Optional, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .work_shift import WorkShift
    from .tank import Tank


class WorkShiftTankDetail(BaseModel):
    """Model cho bảng WorkShiftTankDetail - Chi tiết thông tin đo lường tank trong ca làm việc"""

    __tablename__ = "work_shift_tank_details"

    work_shift_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("work_shifts.id"), index=True
    )
    tank_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("tanks.id"), index=True)

    # Chiều cao (mm)
    height_overall: Mapped[float] = mapped_column(
        Numeric(10, 2), default=0
    )  # Chiều cao chung
    height_water: Mapped[Optional[float]] = mapped_column(
        Numeric(10, 2), nullable=True
    )  # Chiều cao nước

    # Nhiệt độ
    temperature: Mapped[float] = mapped_column(Numeric(10, 2), default=0)

    # Tỷ trọng
    specific_gravity: Mapped[float] = mapped_column(Numeric(10, 2), default=0)

    # VCF (Volume Correction Factor)
    vcf: Mapped[float] = mapped_column(Numeric(10, 2), default=0)

    # Thể tích (Lít)
    volume_overall: Mapped[float] = mapped_column(
        Numeric(10, 2), default=0
    )  # Thể tích chung
    volume_water: Mapped[Optional[float]] = mapped_column(
        Numeric(10, 2), nullable=True
    )  # Thể tích nước
    volume_pipeline: Mapped[Optional[float]] = mapped_column(
        Numeric(10, 2), nullable=True
    )  # Thể tích đường ống

    # Quy đổi
    conversion_ltt: Mapped[float] = mapped_column(Numeric(10, 2), default=0)  # LTT
    conversion_l15: Mapped[float] = mapped_column(Numeric(10, 2), default=0)  # L15

    # Cached fields từ tank relationship
    tank_code: Mapped[Optional[str]] = mapped_column(nullable=True)
    tank_name: Mapped[Optional[str]] = mapped_column(nullable=True)

    # Relationships
    work_shift: Mapped["WorkShift"] = relationship(
        "WorkShift", back_populates="tank_details"
    )
    tank: Mapped["Tank"] = relationship("Tank")

    class Config:
        from_attributes = True
