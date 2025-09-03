from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, Date, UniqueConstraint, ForeignKey
from datetime import date
from .base import BaseModel
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .product import Product
    from .branch import Branch


class DailyInventoryBalance(BaseModel):
    """Model cho bảng DailyInventoryBalance - Tổng hợp tồn kho theo ngày"""

    __tablename__ = "daily_inventory_balance"

    balance_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), nullable=False, index=True)
    branch_id: Mapped[int] = mapped_column(ForeignKey("branches.id"), nullable=False, index=True)
    opening_balance: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)
    total_import: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)
    total_export: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)
    closing_balance: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)

    # Relationship với Product và Branch
    product: Mapped["Product"] = relationship("Product", back_populates="daily_balances")
    branch: Mapped["Branch"] = relationship("Branch")

    # Unique constraint để đảm bảo không có duplicate record cho cùng ngày, product và branch
    __table_args__ = (
        UniqueConstraint('balance_date', 'product_id', 'branch_id', name='uq_daily_balance_date_product_branch'),
    )

    def __repr__(self):
        return f"<DailyInventoryBalance(date={self.balance_date}, product_id={self.product_id}, branch_id={self.branch_id}, closing_balance={self.closing_balance})>"
