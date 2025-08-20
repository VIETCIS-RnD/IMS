from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, BigInteger, ForeignKey
from typing import List, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .tank import Tank
    from .export_detail import ExportDetail


class Arm(BaseModel):
    """Model cho bảng Arm - Lưu trữ thông tin về các cần xuất"""

    __tablename__ = "arms"

    tank_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("tanks.id"), index=True)
    arm_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    arm_name: Mapped[str] = mapped_column(String(300))

    # Relationships
    tank: Mapped["Tank"] = relationship("Tank", back_populates="arms")
    export_details: Mapped[List["ExportDetail"]] = relationship(
        "ExportDetail", back_populates="arm"
    )
