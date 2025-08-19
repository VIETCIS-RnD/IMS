from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, Integer
from typing import List, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_export import InventoryExport


class MagneticCard(BaseModel):
    """Model cho bảng MagneticCard - Lưu trữ thông tin về các thẻ từ"""

    __tablename__ = "magnetic_cards"

    card_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    status: Mapped[int] = mapped_column(Integer)

    # Relationships
    inventory_exports: Mapped[List["InventoryExport"]] = relationship(
        "InventoryExport", back_populates="magnetic_card"
    )
