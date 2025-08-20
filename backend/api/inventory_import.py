from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.database import get_async_db
from dependencies.auth import get_current_user
from dependencies.tenant import get_current_tenant
from database.models import User, Tenant
from services.inventory_import import InventoryImportService
from schemas import (
    InventoryImportCreate,
    InventoryImportUpdate,
    InventoryImportResponse,
    InventoryImportUpdateResponse,
    PaginatedInventoryImportResponse,
)

router = APIRouter(prefix="/inventory-imports", tags=["Inventory Imports"])


@router.get("/", response_model=PaginatedInventoryImportResponse)
async def list_inventory_imports(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách inventory imports với phân trang và tìm kiếm"""
    try:
        service = InventoryImportService(db)
        imports = await service.get_all_inventory_imports_for(
            current_user.id, page, page_size, search, work_shift_id, vehicle_id
        )
        return imports
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/list", response_model=list[InventoryImportUpdateResponse])
async def get_inventory_imports_list(
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
):
    """Lấy danh sách inventory imports cho dropdown (không phân trang)"""
    try:
        service = InventoryImportService(db)
        imports = await service.get_all_inventory_imports_list(
            search, work_shift_id, vehicle_id
        )
        return imports
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{import_id}", response_model=InventoryImportResponse)
async def get_inventory_import(
    import_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Lấy thông tin inventory import theo ID"""
    try:
        service = InventoryImportService(db)
        import_item = await service.get_inventory_import_for(current_user.id, import_id)
        return import_item
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/",
    response_model=InventoryImportUpdateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_inventory_import(
    import_data: InventoryImportCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo inventory import mới"""
    try:
        service = InventoryImportService(db)
        import_item = await service.create_inventory_import_for(
            current_user.id, import_data
        )
        return import_item
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.put("/{import_id}", response_model=InventoryImportUpdateResponse)
async def update_inventory_import(
    import_id: int,
    import_data: InventoryImportUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật inventory import"""
    try:
        service = InventoryImportService(db)
        import_item = await service.update_inventory_import_for(
            current_user.id, import_id, import_data
        )
        return import_item
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/next-import/{import_date}")
async def get_next_import_number(
    import_date: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy số nhập kho tiếp theo cho ngày nhập kho"""
    try:
        service = InventoryImportService(db)
        import_number = await service._get_next_import_number(import_date)
        return {"next_import": import_number}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.delete("/{import_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_inventory_import(
    import_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa inventory import"""
    try:
        service = InventoryImportService(db)
        success = await service.delete_inventory_import_for(current_user.id, import_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory import không tồn tại",
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )
