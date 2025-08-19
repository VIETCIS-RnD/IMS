from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.models import User
from database.database import get_async_db
from dependencies.auth import get_current_user
from services.pump import PumpService
from schemas.pump import (
    PumpCreate,
    PumpUpdate,
    PumpResponse,
    PumpUpdateResponse,
    PaginatedPumpResponse,
)

router = APIRouter(prefix="/pumps", tags=["pumps"])


@router.post("/", response_model=PumpUpdateResponse, status_code=201)
async def create_pump(
    pump_data: PumpCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo mới một pump"""
    try:
        service = PumpService(db)
        pump = await service.create_pump_for(current_user.id, pump_data)
        return pump
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/list", response_model=list[PumpResponse])
async def get_pumps_list(
    search: str = Query("", alias="search"), db: AsyncSession = Depends(get_async_db)
):
    """Lấy danh sách tất cả pumps cho select dropdown"""
    try:
        service = PumpService(db)
        return await service.get_all_pumps_list(search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedPumpResponse)
async def get_pumps(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách pumps với phân trang và tìm kiếm"""
    try:
        service = PumpService(db)
        result = await service.get_all_pumps_for(
            current_user.id, page=page, page_size=page_size, search=search
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{pump_id}", response_model=PumpResponse)
async def get_pump(
    pump_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin một pump theo ID"""
    try:
        service = PumpService(db)
        pump = await service.get_pump_by_id_for(current_user.id, pump_id)
        if not pump:
            raise HTTPException(status_code=404, detail="Pump not found")
        return pump
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{pump_id}", response_model=PumpUpdateResponse)
async def update_pump(
    pump_id: int,
    pump_data: PumpUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật thông tin pump"""
    try:
        service = PumpService(db)
        pump = await service.update_pump_for(current_user.id, pump_id, pump_data)
        if not pump:
            raise HTTPException(status_code=404, detail="Pump not found")
        return pump
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{pump_id}", status_code=204)
async def delete_pump(
    pump_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa pump"""
    try:
        service = PumpService(db)
        success = await service.delete_pump_for(current_user.id, pump_id)
        if not success:
            raise HTTPException(status_code=404, detail="Pump not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
