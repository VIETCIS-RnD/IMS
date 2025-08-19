from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String
from typing import List, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_import import InventoryImport
    from .inventory_export import InventoryExport


class Branch(BaseModel):
    """Model cho bảng Branch - Lưu trữ thông tin về các chi nhánh"""

    __tablename__ = "branches"

    branch_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    branch_name: Mapped[str] = mapped_column(String(300))

    # Relationships
    inventory_imports: Mapped[List["InventoryImport"]] = relationship(
        "InventoryImport", back_populates="branch"
    )
    inventory_exports: Mapped[List["InventoryExport"]] = relationship(
        "InventoryExport", back_populates="branch"
    )
