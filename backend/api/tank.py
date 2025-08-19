from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.models import User
from database.database import get_async_db
from dependencies.auth import get_current_user
from services.tank import TankService
from schemas.tank import (
    TankCreate,
    TankUpdate,
    TankResponse,
    TankUpdateResponse,
    PaginatedTankResponse,
)

router = APIRouter(prefix="/tanks", tags=["tanks"])


@router.get("/list", response_model=list[TankUpdateResponse])
async def get_tanks_list(
    search: str = Query("", alias="search"), db: AsyncSession = Depends(get_async_db)
):
    """Lấy danh sách tất cả tanks cho select dropdown"""
    try:
        service = TankService(db)
        return await service.get_all_tanks_list(search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/", response_model=TankUpdateResponse, status_code=201)
async def create_tank(
    tank_data: TankCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo mới một tank"""
    try:
        service = TankService(db)
        tank = await service.create_tank_for(current_user.id, tank_data)
        return tank
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedTankResponse)
async def get_tanks(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách tanks với phân trang và tìm kiếm"""
    try:
        service = TankService(db)
        result = await service.get_all_tanks_for(
            current_user.id, page=page, page_size=page_size, search=search
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{tank_id}", response_model=TankResponse)
async def get_tank(
    tank_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin một tank theo ID"""
    try:
        service = TankService(db)
        tank = await service.get_tank_by_id_for(current_user.id, tank_id)
        if not tank:
            raise HTTPException(status_code=404, detail="Tank not found")
        return tank
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{tank_id}", response_model=TankUpdateResponse)
async def update_tank(
    tank_id: int,
    tank_data: TankUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật thông tin tank"""
    try:
        service = TankService(db)
        tank = await service.update_tank_for(current_user.id, tank_id, tank_data)
        if not tank:
            raise HTTPException(status_code=404, detail="Tank not found")
        return tank
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{tank_id}", status_code=204)
async def delete_tank(
    tank_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa tank"""
    try:
        service = TankService(db)
        success = await service.delete_tank_for(current_user.id, tank_id)
        if not success:
            raise HTTPException(status_code=404, detail="Tank not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
