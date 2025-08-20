from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from datetime import date
from database.models import User
from database.database import get_async_db
from dependencies.auth import get_current_user
from services.work_shift import WorkShiftService
from schemas.work_shift import (
    WorkShiftUpdate,
    WorkShiftResponse,
    WorkShiftSimpleResponse,
    PaginatedWorkShiftResponse,
    WorkShiftArmDetailUpdate,
    WorkShiftTankDetailUpdate,
)

router = APIRouter(prefix="/work-shifts", tags=["work-shifts"])


@router.post("/", response_model=WorkShiftResponse, status_code=201)
async def create_work_shift(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo mới một ca làm việc"""
    try:
        service = WorkShiftService(db)
        work_shift = await service.create_work_shift_for(current_user.id)
        return work_shift
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/list", response_model=list[WorkShiftSimpleResponse])
async def get_work_shifts_list(
    search_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách tất cả work shifts cho select dropdown"""
    try:
        service = WorkShiftService(db)
        return await service.get_all_work_shifts_list_for(current_user.id, search_date)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedWorkShiftResponse)
async def get_work_shifts(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách ca làm việc với phân trang"""
    try:
        service = WorkShiftService(db)
        return await service.get_all_work_shifts_for(
            current_user.id, page, page_size, search_date
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{work_shift_id}", response_model=WorkShiftResponse)
async def get_work_shift(
    work_shift_id: int = Path(..., description="ID của ca làm việc"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy chi tiết ca làm việc theo ID"""
    try:
        service = WorkShiftService(db)
        work_shift = await service.get_work_shift_for(current_user.id, work_shift_id)
        return work_shift
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{work_shift_id}", response_model=WorkShiftResponse)
async def update_work_shift(
    work_shift_id: int = Path(..., description="ID của ca làm việc"),
    work_shift_data: WorkShiftUpdate = None,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật thông tin ca làm việc"""
    try:
        service = WorkShiftService(db)
        work_shift = await service.update_work_shift_for(
            current_user.id, work_shift_id, work_shift_data
        )
        return work_shift
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{work_shift_id}/arms/{arm_id}", response_model=WorkShiftResponse)
async def update_arm_detail(
    work_shift_id: int = Path(..., description="ID của ca làm việc"),
    arm_id: int = Path(..., description="ID của arm"),
    arm_data: WorkShiftArmDetailUpdate = None,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật chi tiết arm trong ca làm việc"""
    try:
        service = WorkShiftService(db)
        work_shift = await service.update_arm_detail_for(
            current_user.id, work_shift_id, arm_id, arm_data
        )
        return work_shift
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{work_shift_id}/tanks/{tank_id}", response_model=WorkShiftResponse)
async def update_tank_detail(
    work_shift_id: int = Path(..., description="ID của ca làm việc"),
    tank_id: int = Path(..., description="ID của tank"),
    tank_data: WorkShiftTankDetailUpdate = None,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật chi tiết tank trong ca làm việc"""
    try:
        service = WorkShiftService(db)
        work_shift = await service.update_tank_detail_for(
            current_user.id, work_shift_id, tank_id, tank_data
        )
        return work_shift
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{work_shift_id}", status_code=204)
async def delete_work_shift(
    work_shift_id: int = Path(..., description="ID của ca làm việc"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa ca làm việc"""
    try:
        service = WorkShiftService(db)
        await service.delete_work_shift_for(current_user.id, work_shift_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/update-legacy-data", status_code=200)
async def update_legacy_data(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật data cũ để có arm_code và tank_code"""
    try:
        service = WorkShiftService(db)
        updated_count = await service.update_legacy_data()
        return {
            "message": f"Updated {updated_count} records",
            "updated_count": updated_count,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
