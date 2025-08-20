from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.models import User
from database.database import get_async_db
from dependencies.auth import get_current_user
from services.arm import ArmService
from schemas.arm import (
    ArmCreate,
    ArmUpdate,
    ArmResponse,
    ArmUpdateResponse,
    PaginatedArmResponse,
)

router = APIRouter(prefix="/arms", tags=["arms"])


@router.post("/", response_model=ArmUpdateResponse, status_code=201)
async def create_arm(
    arm_data: ArmCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo mới một arm"""
    try:
        service = ArmService(db)
        arm = await service.create_arm_for(current_user.id, arm_data)
        return arm
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/list", response_model=list[ArmResponse])
async def get_arms_list(
    search: str = Query("", alias="search"), db: AsyncSession = Depends(get_async_db)
):
    """Lấy danh sách tất cả arms cho select dropdown"""
    try:
        service = ArmService(db)
        return await service.get_all_arms_list(search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedArmResponse)
async def get_arms(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách arms với phân trang và tìm kiếm"""
    try:
        service = ArmService(db)
        result = await service.get_all_arms_for(
            current_user.id, page=page, page_size=page_size, search=search
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{arm_id}", response_model=ArmResponse)
async def get_arm(
    arm_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin một arm theo ID"""
    try:
        service = ArmService(db)
        arm = await service.get_arm_by_id_for(current_user.id, arm_id)
        if not arm:
            raise HTTPException(status_code=404, detail="Arm not found")
        return arm
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{arm_id}", response_model=ArmUpdateResponse)
async def update_arm(
    arm_id: int,
    arm_data: ArmUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật thông tin arm"""
    try:
        service = ArmService(db)
        arm = await service.update_arm_for(current_user.id, arm_id, arm_data)
        if not arm:
            raise HTTPException(status_code=404, detail="Arm not found")
        return arm
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{arm_id}", status_code=204)
async def delete_arm(
    arm_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa arm"""
    try:
        service = ArmService(db)
        success = await service.delete_arm_for(current_user.id, arm_id)
        if not success:
            raise HTTPException(status_code=404, detail="Arm not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
