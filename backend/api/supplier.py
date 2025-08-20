from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.models import User
from database.database import get_async_db
from dependencies.auth import get_current_user
from services.supplier import SupplierService
from schemas.supplier import (
    SupplierCreate,
    SupplierUpdate,
    SupplierResponse,
    PaginatedSupplierResponse,
)

router = APIRouter(prefix="/suppliers", tags=["suppliers"])


@router.post("/", response_model=SupplierResponse, status_code=201)
async def create_supplier(
    supplier_data: SupplierCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo mới một supplier"""
    try:
        service = SupplierService(db)
        supplier = await service.create_supplier_for(current_user.id, supplier_data)
        return supplier
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/list", response_model=list[SupplierResponse])
async def get_suppliers_list(
    search: str = Query("", alias="search"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách tất cả suppliers cho select dropdown"""
    try:
        service = SupplierService(db)
        return await service.get_all_suppliers_list_for(current_user.id, search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedSupplierResponse)
async def get_suppliers(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách suppliers với phân trang và tìm kiếm"""
    try:
        service = SupplierService(db)
        result = await service.get_all_suppliers_for(
            current_user.id, page=page, page_size=page_size, search=search
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{supplier_id}", response_model=SupplierResponse)
async def get_supplier(
    supplier_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin một supplier theo ID"""
    try:
        service = SupplierService(db)
        supplier = await service.get_supplier_by_id_for(current_user.id, supplier_id)
        if not supplier:
            raise HTTPException(status_code=404, detail="Supplier not found")
        return supplier
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{supplier_id}", response_model=SupplierResponse)
async def update_supplier(
    supplier_id: int,
    supplier_data: SupplierUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật thông tin supplier"""
    try:
        service = SupplierService(db)
        supplier = await service.update_supplier_for(
            current_user.id, supplier_id, supplier_data
        )
        if not supplier:
            raise HTTPException(status_code=404, detail="Supplier not found")
        return supplier
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{supplier_id}", status_code=204)
async def delete_supplier(
    supplier_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa supplier"""
    try:
        service = SupplierService(db)
        success = await service.delete_supplier_for(current_user.id, supplier_id)
        if not success:
            raise HTTPException(status_code=404, detail="Supplier not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
