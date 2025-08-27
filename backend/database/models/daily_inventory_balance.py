from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import Numeric, Date, UniqueConstraint
from datetime import date
from .base import BaseModel


class DailyInventoryBalance(BaseModel):
    """Model cho bảng DailyInventoryBalance - Tổng hợp tồn kho theo ngày"""

    __tablename__ = "daily_inventory_balance"

    balance_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    opening_balance: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)
    total_import: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)
    total_export: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)
    closing_balance: Mapped[float] = mapped_column(Numeric(23, 2), default=0.0)

    # Unique constraint để đảm bảo không có duplicate record cho cùng ngày
    __table_args__ = (
        UniqueConstraint('balance_date', name='uq_daily_balance_date'),
    )

    def __repr__(self):
        return f"<DailyInventoryBalance(date={self.balance_date}, closing_balance={self.closing_balance})>"
