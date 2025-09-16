from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, DateTime, Integer, BigInteger, ForeignKey
from typing import List, Optional, TYPE_CHECKING
from datetime import datetime
from .base import BaseModel

if TYPE_CHECKING:
    from .work_shift import WorkShift
    from .branch import Branch
    from .vehicle import Vehicle
    from .magnetic_card import MagneticCard
    from .export_detail import ExportDetail


class InventoryExport(BaseModel):
    """Model cho bảng InventoryExport - Thông tin tổng quan về một lần xuất kho"""

    __tablename__ = "inventory_exports"

    work_shift_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("work_shifts.id"), index=True
    )
    branch_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("branches.id"), index=True
    )
    vehicle_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("vehicles.id"), index=True
    )
    magnetic_card_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("magnetic_cards.id"), index=True
    )
    export_date: Mapped[datetime] = mapped_column(DateTime, index=True)
    export_code: Mapped[str] = mapped_column(String(30), index=True)
    trans_type: Mapped[int] = mapped_column(Integer)
    order_no: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True, index=True)
    seal_from: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    seal_to: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    seal_sample_from: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    seal_sample_to: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)

    # Relationships
    work_shift: Mapped["WorkShift"] = relationship(
        "WorkShift", back_populates="inventory_exports"
    )
    branch: Mapped["Branch"] = relationship(
        "Branch", back_populates="inventory_exports"
    )
    vehicle: Mapped["Vehicle"] = relationship(
        "Vehicle", back_populates="inventory_exports"
    )
    magnetic_card: Mapped["MagneticCard"] = relationship(
        "MagneticCard", back_populates="inventory_exports"
    )
    export_details: Mapped[List["ExportDetail"]] = relationship(
        "ExportDetail", back_populates="inventory_export"
    )
