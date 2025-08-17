from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import Customer
from schemas import CustomerCreate, CustomerUpdate, PaginatedCustomerResponse, CustomerResponse
from typing import Optional
from services import RBACService
from database.tenant_session import TenantSession
from database.database import engine
from .rbac_helper import ensure_permission_global


class CustomerService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_customers(self, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedCustomerResponse:
        """Lấy tất cả customers với phân trang và tìm kiếm"""
        async with TenantSession(bind=engine) as session:
            query = select(Customer)
            if search:
                like = f"%{search}%"
                query = query.filter(
                    (Customer.customer_code.ilike(like)) | 
                    (Customer.customer_name.ilike(like)) |
                    (Customer.address.ilike(like)) |
                    (Customer.taxcode.ilike(like))
                )
            # Get total count
            result = await session.execute(query)
            total = len(result.scalars().all())
            
            # Get paginated results
            query = query.order_by(Customer.id.asc()).offset((page - 1) * page_size).limit(page_size)
            result = await session.execute(query)
            customers = result.scalars().all()
            
            return PaginatedCustomerResponse(
                data=[CustomerResponse.model_validate(customer) for customer in customers],
                total=total,
                page=page,
                page_size=page_size
            )   

    async def get_customer_by_id(self, customer_id: int) -> Optional[Customer]:
        """Lấy customer theo ID"""
        async with TenantSession(bind=engine) as session:
            result = await session.execute(
                select(Customer).filter(Customer.id == customer_id)
            )
            return result.scalar_one_or_none()

    async def create_customer(self, customer_data: CustomerCreate) -> Customer:
        """Tạo customer mới"""
        async with TenantSession(bind=engine) as session:
            new_customer = Customer(
                customer_code=customer_data.customer_code,
                customer_name=customer_data.customer_name,
                address=customer_data.address,
                taxcode=customer_data.taxcode
            )
            session.add(new_customer)
            await session.commit()
            await session.refresh(new_customer)
            return new_customer

    async def update_customer(self, customer_id: int, customer_data: CustomerUpdate) -> Optional[Customer]:
        """Cập nhật customer"""
        async with TenantSession(bind=engine) as session:
            # Lấy customer trong cùng session
            result = await session.execute(
                select(Customer).filter(Customer.id == customer_id)
            )
            customer = result.scalar_one_or_none()
            if not customer:
                return None
            if customer_data.customer_code is not None:
                customer.customer_code = customer_data.customer_code
            if customer_data.customer_name is not None:
                customer.customer_name = customer_data.customer_name
            if customer_data.address is not None:
                customer.address = customer_data.address
            if customer_data.taxcode is not None:
                customer.taxcode = customer_data.taxcode
            await session.commit()
            await session.refresh(customer)
            return customer

    async def delete_customer(self, customer_id: int) -> bool:
        """Xóa customer"""
        async with TenantSession(bind=engine) as session:
            # Lấy customer trong cùng session
            result = await session.execute(
                select(Customer).filter(Customer.id == customer_id)
            )
            customer = result.scalar_one_or_none()
            if not customer:
                return False
            await session.delete(customer)
            await session.commit()
            return True

    # "For" methods that handle permissions and business logic
    async def get_all_customers_for(self, current_user_id: int, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedCustomerResponse:
        """Get all customers with permission check"""
        await ensure_permission_global(current_user_id, "customer", "view")
        
        async with TenantSession(bind=engine) as session:
            return await self.get_all_customers(page, page_size, search)

    async def get_customer_for(self, current_user_id: int, customer_id: int) -> CustomerResponse:
        """Get customer by ID with permission check"""
        await ensure_permission_global(current_user_id, "customer", "view")
        
        async with TenantSession(bind=engine) as session:
            # Lấy customer trong cùng session
            result = await session.execute(
                select(Customer).filter(Customer.id == customer_id)
            )
            customer = result.scalar_one_or_none()
            if not customer:
                from fastapi import HTTPException, status
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
            
            return CustomerResponse.model_validate(customer)

    async def create_customer_for(self, current_user_id: int, customer_data: CustomerCreate) -> CustomerResponse:
        """Create customer with permission check"""
        await ensure_permission_global(current_user_id, "customer", "create")
        
        async with TenantSession(bind=engine) as session:
            
            customer = await self.create_customer(customer_data)
            return CustomerResponse.model_validate(customer)

    async def update_customer_for(self, current_user_id: int, customer_id: int, customer_data: CustomerUpdate) -> CustomerResponse:
        """Update customer with permission check"""
        await ensure_permission_global(current_user_id, "customer", "update")
        
        async with TenantSession(bind=engine) as session:
            # Lấy customer trong cùng session
            result = await session.execute(
                select(Customer).filter(Customer.id == customer_id)
            )
            customer = result.scalar_one_or_none()
            if not customer:
                from fastapi import HTTPException, status
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
            
            # Cập nhật customer
            if customer_data.customer_code is not None:
                customer.customer_code = customer_data.customer_code
            if customer_data.customer_name is not None:
                customer.customer_name = customer_data.customer_name
            if customer_data.address is not None:
                customer.address = customer_data.address
            if customer_data.taxcode is not None:
                customer.taxcode = customer_data.taxcode
            await session.commit()
            await session.refresh(customer)
            
            return CustomerResponse.model_validate(customer)

    async def delete_customer_for(self, current_user_id: int, customer_id: int) -> dict:
        """Delete customer with permission check"""
        await ensure_permission_global(current_user_id, "customer", "delete")
        
        async with TenantSession(bind=engine) as session:
            # Lấy customer trong cùng session
            result = await session.execute(
                select(Customer).filter(Customer.id == customer_id)
            )
            customer = result.scalar_one_or_none()
            if not customer:
                from fastapi import HTTPException, status
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
            
            await session.delete(customer)
            await session.commit()
            
            return {"message": f"Customer with ID: {customer_id} has been deleted"}
