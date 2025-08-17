from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, Integer
from typing import List
from .base import BaseModel
from models.export_detail import ExportDetail


class MagneticCard(BaseModel):
    """Model cho bảng MagneticCard - Lưu trữ thông tin về các thẻ từ"""
    __tablename__ = "magnetic_cards"
    
    card_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    status: Mapped[int] = mapped_column(Integer)
    
    # Relationships
    export_details: Mapped[List["ExportDetail"]] = relationship("ExportDetail", back_populates="magnetic_card")
