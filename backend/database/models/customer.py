from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String
from typing import List, Optional, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .export_detail import ExportDetail


class Customer(BaseModel):
    """Model cho bảng Customer - Lưu trữ thông tin về khách hàng"""

    __tablename__ = "customers"

    customer_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    customer_name: Mapped[str] = mapped_column(String(300))
    address: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    taxcode: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)

    # Relationships
    export_details: Mapped[List["ExportDetail"]] = relationship(
        "ExportDetail", back_populates="customer"
    )
