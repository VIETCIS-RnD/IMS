from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, BigInteger, ForeignKey
from typing import TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_import import InventoryImport


class File(BaseModel):
    """Model cho bảng File - Quản lý các file đính kèm của inventory import"""

    __tablename__ = "files"

    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    inventory_import_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("inventory_imports.id"), index=True
    )

    # Relationships
    inventory_import: Mapped["InventoryImport"] = relationship(
        "InventoryImport", back_populates="files"
    )

    def __repr__(self):
        return f"<File(id={self.id}, file_name='{self.file_name}', inventory_import_id={self.inventory_import_id})>"
