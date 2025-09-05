from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, Date, ForeignKey, String, UniqueConstraint
from datetime import date
from typing import Optional, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .product import Product
    from .branch import Branch


class InitialInventory(BaseModel):
    """Model lưu tồn kho ban đầu theo chi nhánh và mặt hàng"""

    __tablename__ = "initial_inventories"

    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), nullable=False, index=True)
    branch_id: Mapped[int] = mapped_column(ForeignKey("branches.id"), nullable=False, index=True)
    effective_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    initial_quantity: Mapped[float] = mapped_column(Numeric(23, 2), nullable=False)
    note: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)

    # Relationships
    product: Mapped["Product"] = relationship("Product")
    branch: Mapped["Branch"] = relationship("Branch")

    __table_args__ = (
        UniqueConstraint(
            "product_id",
            "branch_id",
            "effective_date",
            name="uq_initial_inventory_product_branch_date",
        ),
    )

    def __repr__(self):
        return (
            f"<InitialInventory(product_id={self.product_id}, branch_id={self.branch_id}, "
            f"effective_date={self.effective_date}, initial_quantity={self.initial_quantity})>"
        )


