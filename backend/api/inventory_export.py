from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.database import get_async_db
from dependencies.auth import get_current_user
from dependencies.tenant import get_current_tenant
from database.models import User, Tenant
from services.inventory_export import InventoryExportService
from schemas import (
    InventoryExportCreate,
    InventoryExportUpdate,
    InventoryExportResponse,
    InventoryExportUpdateResponse,
    PaginatedInventoryExportResponse,
)

router = APIRouter(prefix="/inventory-exports", tags=["Inventory Exports"])


@router.get("/", response_model=PaginatedInventoryExportResponse)
async def list_inventory_exports(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Lấy danh sách inventory exports với phân trang và tìm kiếm"""
    try:
        service = InventoryExportService(db)
        exports = await service.get_all_inventory_exports_for(
            current_user.id, page, page_size, search, work_shift_id, vehicle_id
        )
        return exports
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/list", response_model=list[InventoryExportUpdateResponse])
async def get_inventory_exports_list(
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
):
    """Lấy danh sách tất cả inventory exports cho select dropdown"""
    try:
        service = InventoryExportService(db)
        return await service.get_all_inventory_exports_list(
            search or None, work_shift_id, vehicle_id
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{export_id}", response_model=InventoryExportResponse)
async def get_inventory_export(
    export_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Lấy thông tin inventory export theo ID"""
    try:
        service = InventoryExportService(db)
        export = await service.get_inventory_export_for(current_user.id, export_id)
        if not export:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory export không tồn tại",
            )
        return InventoryExportResponse.model_validate(export)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/",
    response_model=InventoryExportUpdateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_inventory_export(
    export_data: InventoryExportCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Tạo inventory export mới"""
    try:
        service = InventoryExportService(db)
        export = await service.create_inventory_export_for(current_user.id, export_data)
        return InventoryExportUpdateResponse.model_validate(export)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.put("/{export_id}", response_model=InventoryExportUpdateResponse)
async def update_inventory_export(
    export_id: int,
    export_data: InventoryExportUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Cập nhật inventory export"""
    try:
        service = InventoryExportService(db)
        export = await service.update_inventory_export_for(
            current_user.id, export_id, export_data
        )
        if not export:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory export không tồn tại",
            )
        return InventoryExportUpdateResponse.model_validate(export)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/next-order/{export_date}")
async def get_next_order_number(
    export_date: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Lấy mã đơn hàng tiếp theo cho ngày xuất kho"""
    try:
        service = InventoryExportService(db)
        order_number = await service._get_next_order_number(export_date)
        return {"next_order": order_number}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.delete("/{export_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_inventory_export(
    export_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Xóa inventory export"""
    try:
        service = InventoryExportService(db)
        success = await service.delete_inventory_export_for(current_user.id, export_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory export không tồn tại",
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )
