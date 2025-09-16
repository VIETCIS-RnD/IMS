from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String
from typing import List, Optional, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .tank import Tank
    from .import_detail import ImportDetail
    from .export_detail import ExportDetail
    from .daily_inventory_balance import DailyInventoryBalance


class Product(BaseModel):
    """Model cho bảng Product - Lưu trữ thông tin về các sản phẩm"""

    __tablename__ = "products"

    product_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    product_name: Mapped[str] = mapped_column(String(300), index=True)
    description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    color: Mapped[str] = mapped_column(String(20))

    # Relationships
    tanks: Mapped[List["Tank"]] = relationship("Tank", back_populates="product")
    import_details: Mapped[List["ImportDetail"]] = relationship(
        "ImportDetail", back_populates="product"
    )
    export_details: Mapped[List["ExportDetail"]] = relationship(
        "ExportDetail", back_populates="product"
    )
    daily_balances: Mapped[List["DailyInventoryBalance"]] = relationship(
        "DailyInventoryBalance", back_populates="product"
    )
