from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import DateTime, Numeric, BigInteger, ForeignKey, Index
from typing import Optional, TYPE_CHECKING
from datetime import datetime
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_import import InventoryImport
    from .product import Product


class ImportDetail(BaseModel):
    """Model cho bảng ImportDetail - Chi tiết của một lần nhập kho"""

    __tablename__ = "import_details"

    inventory_import_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("inventory_imports.id"), index=True
    )
    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("products.id"), index=True
    )
    temperature: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    density: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    vcf: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    wcf: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    quantity: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    ltt: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    l15: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    kilogram: Mapped[Optional[float]] = mapped_column(Numeric(23, 2), nullable=True)
    appraisal_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    ltt_appraisal: Mapped[Optional[float]] = mapped_column(
        Numeric(23, 2), nullable=True
    )
    l15_appraisal: Mapped[Optional[float]] = mapped_column(
        Numeric(23, 2), nullable=True
    )
    kilogram_appraisal: Mapped[Optional[float]] = mapped_column(
        Numeric(23, 2), nullable=True
    )

    # Relationships
    inventory_import: Mapped["InventoryImport"] = relationship(
        "InventoryImport", back_populates="import_details"
    )
    product: Mapped["Product"] = relationship(
        "Product", back_populates="import_details"
    )

    # Composite index for performance
    __table_args__ = (
        Index('idx_import_detail_product_import', 'product_id', 'inventory_import_id'),
    )
