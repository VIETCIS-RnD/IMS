from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.database import get_async_db
from dependencies.auth import get_current_user
from database.models import User
from services import MagneticCardService
from schemas import (
    MagneticCardCreate,
    MagneticCardUpdate,
    MagneticCardResponse,
    PaginatedMagneticCardResponse,
)

router = APIRouter(prefix="/magnetic-cards", tags=["magnetic_cards"])


@router.get("/", response_model=PaginatedMagneticCardResponse)
async def get_magnetic_cards(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách magnetic cards với phân trang và tìm kiếm"""
    try:
        service = MagneticCardService(db)
        result = await service.get_all_magnetic_cards_for(
            current_user.id, page=page, page_size=page_size, search=search
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/list", response_model=list[MagneticCardResponse])
async def get_magnetic_cards_list(
    search: str = Query("", alias="search"), db: AsyncSession = Depends(get_async_db)
):
    """Lấy danh sách tất cả magnetic cards cho select dropdown"""
    try:
        service = MagneticCardService(db)
        return await service.get_all_magnetic_cards_list(search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{card_id}", response_model=MagneticCardResponse)
async def get_magnetic_card(
    card_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin magnetic card theo ID"""
    try:
        service = MagneticCardService(db)
        card = await service.get_magnetic_card_by_id_for(current_user.id, card_id)
        if not card:
            raise HTTPException(status_code=404, detail="Magnetic card không tồn tại")
        return MagneticCardResponse.model_validate(card)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/", response_model=MagneticCardResponse, status_code=201)
async def create_magnetic_card(
    card_data: MagneticCardCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo magnetic card mới"""
    try:
        service = MagneticCardService(db)
        card = await service.create_magnetic_card_for(current_user.id, card_data)
        return MagneticCardResponse.model_validate(card)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{card_id}", response_model=MagneticCardResponse)
async def update_magnetic_card(
    card_id: int,
    card_data: MagneticCardUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật magnetic card"""
    try:
        service = MagneticCardService(db)
        card = await service.update_magnetic_card_for(
            current_user.id, card_id, card_data
        )
        if not card:
            raise HTTPException(status_code=404, detail="Magnetic card không tồn tại")
        return MagneticCardResponse.model_validate(card)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{card_id}", status_code=204)
async def delete_magnetic_card(
    card_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa magnetic card"""
    try:
        service = MagneticCardService(db)
        success = await service.delete_magnetic_card_for(current_user.id, card_id)
        if not success:
            raise HTTPException(status_code=404, detail="Magnetic card không tồn tại")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
