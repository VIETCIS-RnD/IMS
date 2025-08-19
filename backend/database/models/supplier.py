from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String
from typing import List, Optional, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_import import InventoryImport


class Supplier(BaseModel):
    """Model cho bảng Supplier - Lưu trữ thông tin về nhà cung cấp"""

    __tablename__ = "suppliers"

    supplier_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    supplier_name: Mapped[str] = mapped_column(String(300))
    tax_code: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)

    # Relationships
    inventory_imports: Mapped[List["InventoryImport"]] = relationship(
        "InventoryImport", back_populates="supplier"
    )
