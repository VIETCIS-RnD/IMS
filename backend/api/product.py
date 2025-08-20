from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.models import User
from database.database import get_async_db
from dependencies.auth import get_current_user
from services.product import ProductService
from schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductResponse,
    PaginatedProductResponse,
)

router = APIRouter(prefix="/products", tags=["products"])


@router.get("/list", response_model=list[ProductResponse])
async def get_products_list(
    search: str = Query("", alias="search"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách tất cả products cho select dropdown"""
    try:
        service = ProductService(db)
        return await service.get_all_products_list_for(current_user.id, search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/", response_model=ProductResponse, status_code=201)
async def create_product(
    product_data: ProductCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo mới một product"""
    try:
        service = ProductService(db)
        product = await service.create_product_for(current_user.id, product_data)
        return product
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedProductResponse)
async def get_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách products với phân trang và tìm kiếm"""
    try:
        service = ProductService(db)
        result = await service.get_all_products_for(
            current_user.id, page=page, page_size=page_size, search=search
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(
    product_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin một product theo ID"""
    try:
        service = ProductService(db)
        product = await service.get_product_by_id_for(current_user.id, product_id)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")
        return product
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: int,
    product_data: ProductUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật thông tin product"""
    try:
        service = ProductService(db)
        product = await service.update_product_for(
            current_user.id, product_id, product_data
        )
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")
        return product
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{product_id}", status_code=204)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa product"""
    try:
        service = ProductService(db)
        success = await service.delete_product_for(current_user.id, product_id)
        if not success:
            raise HTTPException(status_code=404, detail="Product not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
