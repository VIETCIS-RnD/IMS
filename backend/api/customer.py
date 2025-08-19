from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from schemas import (
    CustomerCreate,
    CustomerUpdate,
    CustomerResponse,
    PaginatedCustomerResponse,
)
from dependencies import get_current_user
from database.database import get_async_db
from services import CustomerService, PermissionError

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.get("/list", response_model=list[CustomerResponse])
async def get_customers_list(
    search: str = Query("", alias="search"), db: AsyncSession = Depends(get_async_db)
):
    """Lấy danh sách tất cả customers cho select dropdown"""
    try:
        customer_service = CustomerService(db)
        return await customer_service.get_all_customers_list(search or None)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedCustomerResponse)
async def get_customers(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str = Query("", alias="search"),
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Lấy danh sách tất cả customers (có tìm kiếm)"""
    customer_service = CustomerService(db)
    try:
        return await customer_service.get_all_customers_for(
            current_user.id, page, page_size, search or None
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.post("/", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
async def create_customer(
    customer_data: CustomerCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Tạo customer mới"""
    customer_service = CustomerService(db)
    try:
        return await customer_service.create_customer_for(
            current_user.id, customer_data
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.put("/{customer_id}", response_model=CustomerResponse)
async def update_customer(
    customer_id: int,
    customer_data: CustomerUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Cập nhật customer"""
    customer_service = CustomerService(db)
    try:
        return await customer_service.update_customer_for(
            current_user.id, customer_id, customer_data
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_customer(
    customer_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Xóa customer"""
    customer_service = CustomerService(db)
    try:
        return await customer_service.delete_customer_for(current_user.id, customer_id)
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(
    customer_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Lấy chi tiết customer"""
    customer_service = CustomerService(db)
    try:
        return await customer_service.get_customer_for(current_user.id, customer_id)
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
