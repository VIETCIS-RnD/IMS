from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, Numeric, Integer, BigInteger, ForeignKey
from typing import List, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .product import Product
    from .pump import Pump


class Tank(BaseModel):
    """Model cho bảng Tank - Lưu trữ thông tin về các bồn chứa"""

    __tablename__ = "tanks"

    tank_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    tank_name: Mapped[str] = mapped_column(String(300))
    capacity: Mapped[float] = mapped_column(Numeric(10, 2))
    tank_type: Mapped[int] = mapped_column(Integer)
    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("products.id"), index=True
    )

    # Relationships
    product: Mapped["Product"] = relationship("Product", back_populates="tanks")
    pumps: Mapped[List["Pump"]] = relationship("Pump", back_populates="tank")
