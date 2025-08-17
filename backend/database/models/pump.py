from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, BigInteger, ForeignKey
from typing import List
from .base import BaseModel
from models.export_detail import ExportDetail
from models.tank import Tank


class Pump(BaseModel):
    """Model cho bảng Pump - Lưu trữ thông tin về các máy bơm"""
    __tablename__ = "pumps"
    
    tank_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("tanks.id"))
    pump_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    pump_name: Mapped[str] = mapped_column(String(300))
    
    # Relationships
    tank: Mapped["Tank"] = relationship("Tank", back_populates="pumps")
    export_details: Mapped[List["ExportDetail"]] = relationship("ExportDetail", back_populates="pump")
