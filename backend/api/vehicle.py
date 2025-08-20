from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.database import get_async_db
from dependencies.auth import get_current_user
from database.models import User
from services import VehicleService
from schemas import (
    VehicleCreate,
    VehicleUpdate,
    VehicleResponse,
    VehicleUpdateResponse,
    PaginatedVehicleResponse,
)

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.get("/", response_model=PaginatedVehicleResponse)
async def get_vehicles(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách vehicles với phân trang và tìm kiếm"""
    try:
        service = VehicleService(db)
        result = await service.get_all_vehicles_for(
            current_user.id, page=page, page_size=page_size, search=search
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/list", response_model=list[VehicleResponse])
async def get_vehicles_list(
    search: str = Query("", alias="search"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách tất cả vehicles cho select dropdown"""
    try:
        service = VehicleService(db)
        return await service.get_all_vehicles_list_for(current_user.id, search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle(
    vehicle_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin vehicle theo ID"""
    try:
        service = VehicleService(db)
        vehicle = await service.get_vehicle_by_id_for(current_user.id, vehicle_id)
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle không tồn tại")
        return VehicleResponse.model_validate(vehicle)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/", response_model=VehicleUpdateResponse, status_code=201)
async def create_vehicle(
    vehicle_data: VehicleCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo vehicle mới"""
    try:
        service = VehicleService(db)
        vehicle = await service.create_vehicle_for(current_user.id, vehicle_data)
        return VehicleUpdateResponse.model_validate(vehicle)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{vehicle_id}", response_model=VehicleUpdateResponse)
async def update_vehicle(
    vehicle_id: int,
    vehicle_data: VehicleUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật vehicle"""
    try:
        service = VehicleService(db)
        vehicle = await service.update_vehicle_for(
            current_user.id, vehicle_id, vehicle_data
        )
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle không tồn tại")
        return VehicleUpdateResponse.model_validate(vehicle)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{vehicle_id}", status_code=204)
async def delete_vehicle(
    vehicle_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa vehicle"""
    try:
        service = VehicleService(db)
        success = await service.delete_vehicle_for(current_user.id, vehicle_id)
        if not success:
            raise HTTPException(status_code=404, detail="Vehicle không tồn tại")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
