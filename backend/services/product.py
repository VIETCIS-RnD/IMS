from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import Product
from schemas import (
    ProductCreate,
    ProductUpdate,
    PaginatedProductResponse,
    ProductResponse,
)
from typing import Optional, List
from .rbac_helper import ensure_permission_global


class ProductService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_products_list(
        self, search: Optional[str] = None
    ) -> List[ProductResponse]:
        """Lấy tất cả products cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(Product)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Product.product_code.ilike(like))
                | (Product.product_name.ilike(like))
                | (Product.description.ilike(like))
            )

        query = query.order_by(Product.id.asc())
        result = await self.db.execute(query)
        products = result.scalars().all()

        return [ProductResponse.model_validate(product) for product in products]

    async def get_all_products(
        self, page: int = 1, page_size: int = 10, search: Optional[str] = None
    ) -> PaginatedProductResponse:
        """Lấy tất cả products với phân trang và tìm kiếm"""
        query = select(Product)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Product.product_code.ilike(like))
                | (Product.product_name.ilike(like))
                | (Product.description.ilike(like))
            )
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = (
            query.order_by(Product.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        products = result.scalars().all()

        return PaginatedProductResponse(
            data=[ProductResponse.model_validate(product) for product in products],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_product_by_id(self, product_id: int) -> Optional[Product]:
        """Lấy product theo ID"""
        result = await self.db.execute(select(Product).filter(Product.id == product_id))
        return result.scalar_one_or_none()

    async def create_product(self, product_data: ProductCreate) -> Product:
        """Tạo product mới"""
        new_product = Product(
            product_code=product_data.product_code,
            product_name=product_data.product_name,
            description=product_data.description,
            color=product_data.color,
        )
        self.db.add(new_product)
        await self.db.commit()
        await self.db.refresh(new_product)
        return new_product

    async def update_product(
        self, product_id: int, product_data: ProductUpdate
    ) -> Optional[Product]:
        """Cập nhật product"""
        # Lấy product trong cùng session
        result = await self.db.execute(select(Product).filter(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            return None
        if product_data.product_code is not None:
            product.product_code = product_data.product_code
        if product_data.product_name is not None:
            product.product_name = product_data.product_name
        if product_data.description is not None:
            product.description = product_data.description
        if product_data.color is not None:
            product.color = product_data.color
        await self.db.commit()
        await self.db.refresh(product)
        return product

    async def delete_product(self, product_id: int) -> bool:
        """Xóa product"""
        # Lấy product trong cùng session
        result = await self.db.execute(select(Product).filter(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            return False
        await self.db.delete(product)
        await self.db.commit()
        return True

    # "For" methods that handle permissions and business logic
    async def get_all_products_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
    ) -> PaginatedProductResponse:
        """Get all products with permission check"""
        await ensure_permission_global(current_user_id, "product", "view")
        return await self.get_all_products(page, page_size, search)

    async def get_product_by_id_for(
        self, current_user_id: int, product_id: int
    ) -> Optional[Product]:
        """Get product by ID with permission check"""
        await ensure_permission_global(current_user_id, "product", "view")
        return await self.get_product_by_id(product_id)

    async def create_product_for(
        self, current_user_id: int, product_data: ProductCreate
    ) -> Product:
        """Create product with permission check"""
        await ensure_permission_global(current_user_id, "product", "create")
        return await self.create_product(product_data)

    async def update_product_for(
        self, current_user_id: int, product_id: int, product_data: ProductUpdate
    ) -> Optional[Product]:
        """Update product with permission check"""
        await ensure_permission_global(current_user_id, "product", "update")
        return await self.update_product(product_id, product_data)

    async def get_all_products_list_for(
        self, current_user_id: int, search: Optional[str] = None
    ) -> List[ProductResponse]:
        """Get all products list with permission check"""
        await ensure_permission_global(current_user_id, "product", "view")
        return await self.get_all_products_list(search)

    async def delete_product_for(self, current_user_id: int, product_id: int) -> bool:
        """Delete product with permission check"""
        await ensure_permission_global(current_user_id, "product", "delete")
        return await self.delete_product(product_id)
