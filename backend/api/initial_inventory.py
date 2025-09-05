from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database.database import get_async_db
from dependencies.auth import get_current_user
from database.models import User
from services.initial_inventory import InitialInventoryService
from services.daily_balance_service import DailyBalanceService
from schemas.initial_inventory import (
    InitialInventoryCreate,
    InitialInventoryUpdate,
    InitialInventoryResponse,
    InitialInventoryListResponse,
)
from datetime import date


router = APIRouter(prefix="/initial-inventory", tags=["Initial Inventory"])


@router.post("/upsert", response_model=InitialInventoryResponse, status_code=status.HTTP_201_CREATED)
async def upsert_initial_inventory(
    payload: InitialInventoryCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    try:
        service = InitialInventoryService(db)
        item = await service.upsert(payload)

        # Recalculate balances from effective_date
        try:
            daily_service = DailyBalanceService(db)
            await daily_service.update_daily_balance_for_date(item.effective_date, item.product_id, item.branch_id)
        except Exception as e:
            print(f"Warning: failed to update balances after initial inventory upsert: {e}")

        return item
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{record_id}", response_model=InitialInventoryResponse)
async def update_initial_inventory(
    record_id: int,
    payload: InitialInventoryUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    service = InitialInventoryService(db)
    item = await service.update(record_id, payload)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy bản ghi")

    try:
        daily_service = DailyBalanceService(db)
        await daily_service.update_daily_balance_for_date(item.effective_date, item.product_id, item.branch_id)
    except Exception as e:
        print(f"Warning: failed to update balances after initial inventory update: {e}")

    return item


@router.get("/list", response_model=InitialInventoryListResponse)
async def list_initial_inventory(
    product_id: int | None = Query(None),
    branch_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=200),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    service = InitialInventoryService(db)
    items, total = await service.list_paginated(product_id=product_id, branch_id=branch_id, page=page, page_size=page_size)
    return {"items": items, "total": total}


@router.get("/latest", response_model=InitialInventoryResponse | None)
async def get_latest_initial_inventory(
    product_id: int = Query(...),
    branch_id: int = Query(...),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    service = InitialInventoryService(db)
    return await service.latest(product_id=product_id, branch_id=branch_id)


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_initial_inventory(
    record_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    service = InitialInventoryService(db)
    ok = await service.delete(record_id)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy bản ghi")
    return None


