from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import Customer
from schemas import (
    CustomerCreate,
    CustomerUpdate,
    PaginatedCustomerResponse,
    CustomerResponse,
)
from typing import Optional, List
from .rbac_helper import ensure_permission_global


class CustomerService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_customers_list(
        self, search: Optional[str] = None
    ) -> List[CustomerResponse]:
        """Lấy tất cả customers cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(Customer)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Customer.customer_code.ilike(like))
                | (Customer.customer_name.ilike(like))
                | (Customer.tax_code.ilike(like))
                | (Customer.address.ilike(like))
            )

        query = query.order_by(Customer.id.asc())
        result = await self.db.execute(query)
        customers = result.scalars().all()

        return [CustomerResponse.model_validate(customer) for customer in customers]

    async def get_all_customers(
        self, page: int = 1, page_size: int = 10, search: Optional[str] = None
    ) -> PaginatedCustomerResponse:
        """Lấy tất cả customers với phân trang và tìm kiếm"""
        query = select(Customer)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Customer.customer_code.ilike(like))
                | (Customer.customer_name.ilike(like))
                | (Customer.tax_code.ilike(like))
                | (Customer.address.ilike(like))
            )
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = (
            query.order_by(Customer.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        customers = result.scalars().all()

        return PaginatedCustomerResponse(
            data=[CustomerResponse.model_validate(customer) for customer in customers],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_customer_by_id(self, customer_id: int) -> Optional[Customer]:
        """Lấy customer theo ID"""
        result = await self.db.execute(
            select(Customer).filter(Customer.id == customer_id)
        )
        return result.scalar_one_or_none()

    async def create_customer(self, customer_data: CustomerCreate) -> Customer:
        """Tạo customer mới"""
        new_customer = Customer(
            customer_code=customer_data.customer_code,
            customer_name=customer_data.customer_name,
            taxcode=customer_data.taxcode,
            address=customer_data.address,
        )
        self.db.add(new_customer)
        await self.db.commit()
        await self.db.refresh(new_customer)
        return new_customer

    async def update_customer(
        self, customer_id: int, customer_data: CustomerUpdate
    ) -> Optional[Customer]:
        """Cập nhật customer"""
        # Lấy customer trong cùng session
        result = await self.db.execute(
            select(Customer).filter(Customer.id == customer_id)
        )
        customer = result.scalar_one_or_none()
        if not customer:
            return None
        if customer_data.customer_code is not None:
            customer.customer_code = customer_data.customer_code
        if customer_data.customer_name is not None:
            customer.customer_name = customer_data.customer_name
        if customer_data.taxcode is not None:
            customer.taxcode = customer_data.taxcode
        if customer_data.address is not None:
            customer.address = customer_data.address
        await self.db.commit()
        await self.db.refresh(customer)
        return customer

    async def delete_customer(self, customer_id: int) -> bool:
        """Xóa customer"""
        # Lấy customer trong cùng session
        result = await self.db.execute(
            select(Customer).filter(Customer.id == customer_id)
        )
        customer = result.scalar_one_or_none()
        if not customer:
            return False
        await self.db.delete(customer)
        await self.db.commit()
        return True

    # "For" methods that handle permissions and business logic
    async def get_all_customers_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
    ) -> PaginatedCustomerResponse:
        """Get all customers with permission check"""
        await ensure_permission_global(current_user_id, "customer", "view")
        return await self.get_all_customers(page, page_size, search)

    async def get_customer_by_id_for(
        self, current_user_id: int, customer_id: int
    ) -> Optional[Customer]:
        """Get customer by ID with permission check"""
        await ensure_permission_global(current_user_id, "customer", "view")
        return await self.get_customer_by_id(customer_id)

    async def create_customer_for(
        self, current_user_id: int, customer_data: CustomerCreate
    ) -> Customer:
        """Create customer with permission check"""
        await ensure_permission_global(current_user_id, "customer", "create")
        return await self.create_customer(customer_data)

    async def update_customer_for(
        self, current_user_id: int, customer_id: int, customer_data: CustomerUpdate
    ) -> Optional[Customer]:
        """Update customer with permission check"""
        await ensure_permission_global(current_user_id, "customer", "update")
        return await self.update_customer(customer_id, customer_data)

    async def delete_customer_for(self, current_user_id: int, customer_id: int) -> bool:
        """Delete customer with permission check"""
        await ensure_permission_global(current_user_id, "customer", "delete")
        return await self.delete_customer(customer_id)
