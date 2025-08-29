from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime
from sqlalchemy.orm import selectinload
from database.models import (
    InventoryImport,
    Vehicle,
    WorkShift,
    Branch,
    Supplier,
    ImportDetail,
    ImportDetailCompartment,
    File,
)
from schemas import (
    InventoryImportCreate,
    InventoryImportUpdate,
    PaginatedInventoryImportResponse,
    InventoryImportResponse,
    InventoryImportUpdateResponse,
)
from typing import Optional, List
from .rbac_helper import ensure_permission_global


class InventoryImportService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_inventory_imports_list(
        self,
        search: Optional[str] = None,
        work_shift_id: Optional[int] = None,
        vehicle_id: Optional[int] = None,
    ) -> List[InventoryImportUpdateResponse]:
        """Lấy tất cả inventory imports cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(InventoryImport)

        # Thêm filters
        if search:
            like = f"%{search}%"
            query = query.filter(InventoryImport.import_no.ilike(like))

        if work_shift_id:
            query = query.filter(InventoryImport.work_shift_id == work_shift_id)

        if vehicle_id:
            query = query.filter(InventoryImport.vehicle_id == vehicle_id)

        query = query.order_by(InventoryImport.id.desc()).options(
            selectinload(InventoryImport.vehicle).selectinload(
                Vehicle.vehicle_compartments
            ),
            selectinload(InventoryImport.import_details).selectinload(
                ImportDetail.product
            ),
            selectinload(InventoryImport.import_detail_compartments),
            selectinload(InventoryImport.files),
            selectinload(InventoryImport.supplier),
            selectinload(InventoryImport.work_shift),
            selectinload(InventoryImport.branch),
        )
        result = await self.db.execute(query)
        inventory_imports = result.scalars().all()

        return [
            InventoryImportUpdateResponse.model_validate(import_item)
            for import_item in inventory_imports
        ]

    async def get_all_inventory_imports(
        self,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
        work_shift_id: Optional[int] = None,
        vehicle_id: Optional[int] = None,
    ) -> PaginatedInventoryImportResponse:
        """Lấy tất cả inventory imports với phân trang và tìm kiếm"""
        query = select(InventoryImport)

        # Thêm filters
        if search:
            like = f"%{search}%"
            query = query.filter(InventoryImport.import_no.ilike(like))

        if work_shift_id:
            query = query.filter(InventoryImport.work_shift_id == work_shift_id)

        if vehicle_id:
            query = query.filter(InventoryImport.vehicle_id == vehicle_id)

        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results with eager loading
        query = (
            query.order_by(InventoryImport.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .options(
                selectinload(InventoryImport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryImport.import_details).selectinload(
                    ImportDetail.product
                ),
                selectinload(InventoryImport.import_detail_compartments),
                selectinload(InventoryImport.files),
                selectinload(InventoryImport.supplier),
                selectinload(InventoryImport.work_shift),
                selectinload(InventoryImport.branch),
            )
        )
        result = await self.db.execute(query)
        inventory_imports = result.scalars().all()

        return PaginatedInventoryImportResponse(
            data=[
                InventoryImportResponse.model_validate(import_item)
                for import_item in inventory_imports
            ],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_inventory_import_by_id(
        self, import_id: int
    ) -> Optional[InventoryImport]:
        """Lấy inventory import theo ID với eager loading"""
        result = await self.db.execute(
            select(InventoryImport)
            .options(
                selectinload(InventoryImport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryImport.import_details).selectinload(
                    ImportDetail.product
                ),
                selectinload(InventoryImport.import_detail_compartments),
                selectinload(InventoryImport.files),
                selectinload(InventoryImport.supplier),
                selectinload(InventoryImport.work_shift),
                selectinload(InventoryImport.branch),
            )
            .filter(InventoryImport.id == import_id)
        )
        return result.scalar_one_or_none()

    # "For" methods that handle permissions and business logic
    async def get_all_inventory_imports_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
        work_shift_id: Optional[int] = None,
        vehicle_id: Optional[int] = None,
    ) -> PaginatedInventoryImportResponse:
        """Get all inventory imports with permission check"""
        await ensure_permission_global(current_user_id, "inventory_import", "view")
        return await self.get_all_inventory_imports(
            page, page_size, search, work_shift_id, vehicle_id
        )

    async def get_inventory_import_for(
        self, current_user_id: int, import_id: int
    ) -> InventoryImportResponse:
        """Get inventory import with permission check"""
        await ensure_permission_global(current_user_id, "inventory_import", "view")

        import_item = await self.get_inventory_import_by_id(import_id)
        if not import_item:
            raise ValueError(f"Inventory import with ID {import_id} not found")

        return InventoryImportResponse.model_validate(import_item)

    async def create_inventory_import_for(
        self, current_user_id: int, import_data: InventoryImportCreate
    ) -> InventoryImportUpdateResponse:
        """Create inventory import with permission check"""
        await ensure_permission_global(current_user_id, "inventory_import", "create")

        # Kiểm tra xe có tồn tại không
        vehicle_result = await self.db.execute(
            select(Vehicle).filter(Vehicle.id == import_data.vehicle_id)
        )
        vehicle = vehicle_result.scalar_one_or_none()
        if not vehicle:
            raise ValueError(f"Vehicle with ID {import_data.vehicle_id} not found")

        # Kiểm tra work shift có tồn tại không
        work_shift_result = await self.db.execute(
            select(WorkShift).filter(WorkShift.id == import_data.work_shift_id)
        )
        work_shift = work_shift_result.scalar_one_or_none()
        if not work_shift:
            raise ValueError(
                f"Work shift with ID {import_data.work_shift_id} not found"
            )

        # Kiểm tra branch có tồn tại không
        branch_result = await self.db.execute(
            select(Branch).filter(Branch.id == import_data.branch_id)
        )
        branch = branch_result.scalar_one_or_none()
        if not branch:
            raise ValueError(f"Branch with ID {import_data.branch_id} not found")

        # Kiểm tra supplier có tồn tại không
        supplier_result = await self.db.execute(
            select(Supplier).filter(Supplier.id == import_data.supplier_id)
        )
        supplier = supplier_result.scalar_one_or_none()
        if not supplier:
            raise ValueError(f"Supplier with ID {import_data.supplier_id} not found")

        # Tự động tạo số nhập kho nếu không có
        import_no = import_data.import_no
        if import_no is None:
            import_no = await self._get_next_import_number(import_data.import_date)

        # Normalize import_date về 00:00:00
        normalized_import_date = datetime.combine(import_data.import_date.date(), datetime.min.time())
        normalized_voucher_date = datetime.combine(import_data.voucher_date.date(), datetime.min.time()) if import_data.voucher_date else None

        new_import = InventoryImport(
            voucher_date=normalized_voucher_date,
            trans_type=import_data.trans_type,
            work_shift_id=import_data.work_shift_id,
            supplier_id=import_data.supplier_id,
            branch_id=import_data.branch_id,
            vehicle_id=import_data.vehicle_id,
            note=import_data.note,
            import_no=import_no,
            import_code=import_data.import_code,
            import_date=normalized_import_date,
            source_product=import_data.source_product,
        )
        self.db.add(new_import)
        await self.db.commit()
        await self.db.refresh(new_import)

        # Tạo import details nếu có
        if hasattr(import_data, "import_details") and import_data.import_details:
            for detail_data in import_data.import_details:
                new_detail = ImportDetail(
                    inventory_import_id=new_import.id,
                    product_id=detail_data.product_id,
                    temperature=detail_data.temperature,
                    density=detail_data.density,
                    vcf=detail_data.vcf,
                    wcf=detail_data.wcf,
                    quantity=detail_data.quantity,
                    ltt=detail_data.ltt,
                    l15=detail_data.l15,
                    kilogram=detail_data.kilogram,
                    appraisal_date=detail_data.appraisal_date,
                    ltt_appraisal=detail_data.ltt_appraisal,
                    l15_appraisal=detail_data.l15_appraisal,
                    kilogram_appraisal=detail_data.kilogram_appraisal,
                )
                self.db.add(new_detail)

        # Tạo import detail compartments nếu có
        if (
            hasattr(import_data, "import_detail_compartments")
            and import_data.import_detail_compartments
        ):
            for compartment_data in import_data.import_detail_compartments:
                new_compartment_detail = ImportDetailCompartment(
                    inventory_import_id=new_import.id,
                    compartment_id=compartment_data.compartment_id,
                    vehicle_id=compartment_data.vehicle_id,
                    quantity=compartment_data.quantity,
                )
                self.db.add(new_compartment_detail)

        # Files sẽ được upload riêng sau khi tạo inventory import
        # Không tạo File records ở đây
        # Bỏ xử lý files_list vì không cần nữa

        await self.db.commit()

        # Load related data với eager loading
        try:
            # Auto update daily balance for the import date - cần update cho tất cả products
            from .daily_balance_service import DailyBalanceService
            daily_balance_service = DailyBalanceService(self.db)
            
            # Lấy tất cả products từ import details
            if hasattr(import_data, "import_details") and import_data.import_details:
                product_ids = set()
                for detail in import_data.import_details:
                    product_ids.add(detail.product_id)
                
                # Update daily balance cho từng product
                for product_id in product_ids:
                    try:
                        await daily_balance_service.update_daily_balance_for_date(
                            new_import.import_date.date(), product_id, new_import.branch_id
                        )
                    except Exception as e:
                        print(f"Warning: Failed to update daily balance for product {product_id}: {e}")
        except Exception as e:
            # Log error but don't fail the import
            print(f"Warning: Failed to update daily balance: {e}")

        # Load related data với eager loading
        try:
            result = await self.db.execute(
                select(InventoryImport)
                .options(
                    selectinload(InventoryImport.vehicle).selectinload(
                        Vehicle.vehicle_compartments
                    ),
                    selectinload(InventoryImport.import_details).selectinload(
                        ImportDetail.product
                    ),
                    selectinload(InventoryImport.import_detail_compartments),
                    selectinload(InventoryImport.files),
                    selectinload(InventoryImport.supplier),
                    selectinload(InventoryImport.work_shift),
                    selectinload(InventoryImport.branch),
                )
                .filter(InventoryImport.id == new_import.id)
            )
            import_with_relations = result.scalar_one_or_none()

            if import_with_relations:
                return InventoryImportUpdateResponse.model_validate(
                    import_with_relations
                )
            else:
                return InventoryImportUpdateResponse.model_validate(new_import)
        except Exception as e:
            # Fallback nếu có lỗi với eager loading
            print(f"Error with eager loading: {e}")
            return InventoryImportUpdateResponse.model_validate(new_import)

    async def update_inventory_import_for(
        self, current_user_id: int, import_id: int, import_data: InventoryImportUpdate
    ) -> InventoryImportUpdateResponse:
        """Update inventory import with permission check"""
        await ensure_permission_global(current_user_id, "inventory_import", "update")

        # Lấy import trong cùng session
        result = await self.db.execute(
            select(InventoryImport).filter(InventoryImport.id == import_id)
        )
        import_item = result.scalar_one_or_none()
        if not import_item:
            raise ValueError(f"Inventory import with ID {import_id} not found")

        # Cập nhật các trường
        if import_data.voucher_date is not None:
            import_item.voucher_date = import_data.voucher_date
        if import_data.trans_type is not None:
            import_item.trans_type = import_data.trans_type
        if import_data.work_shift_id is not None:
            import_item.work_shift_id = import_data.work_shift_id
        if import_data.supplier_id is not None:
            import_item.supplier_id = import_data.supplier_id
        if import_data.branch_id is not None:
            import_item.branch_id = import_data.branch_id
        if import_data.vehicle_id is not None:
            import_item.vehicle_id = import_data.vehicle_id
        if import_data.note is not None:
            import_item.note = import_data.note

        if import_data.import_date is not None:
            import_item.import_date = import_data.import_date
        if import_data.source_product is not None:
            import_item.source_product = import_data.source_product

        await self.db.commit()
        await self.db.refresh(import_item)

        # Cập nhật import details nếu có
        if import_data.import_details is not None:
            # Xóa import details cũ
            await self.db.execute(
                select(ImportDetail).filter(
                    ImportDetail.inventory_import_id == import_id
                )
            )
            result = await self.db.execute(
                select(ImportDetail).filter(
                    ImportDetail.inventory_import_id == import_id
                )
            )
            old_details = result.scalars().all()
            for detail in old_details:
                await self.db.delete(detail)

            # Tạo import details mới
            for detail_data in import_data.import_details:
                new_detail = ImportDetail(
                    inventory_import_id=import_id,
                    product_id=detail_data.product_id,
                    temperature=detail_data.temperature,
                    density=detail_data.density,
                    vcf=detail_data.vcf,
                    wcf=detail_data.wcf,
                    quantity=detail_data.quantity,
                    ltt=detail_data.ltt,
                    l15=detail_data.l15,
                    kilogram=detail_data.kilogram,
                    appraisal_date=detail_data.appraisal_date,
                    ltt_appraisal=detail_data.ltt_appraisal,
                    l15_appraisal=detail_data.l15_appraisal,
                    kilogram_appraisal=detail_data.kilogram_appraisal,
                )
                self.db.add(new_detail)

        # Cập nhật import detail compartments nếu có
        if import_data.import_detail_compartments is not None:
            # Xóa import detail compartments cũ
            await self.db.execute(
                select(ImportDetailCompartment).filter(
                    ImportDetailCompartment.vehicle_id == import_item.vehicle_id
                )
            )
            result = await self.db.execute(
                select(ImportDetailCompartment).filter(
                    ImportDetailCompartment.vehicle_id == import_item.vehicle_id
                )
            )
            old_compartment_details = result.scalars().all()
            for compartment_detail in old_compartment_details:
                await self.db.delete(compartment_detail)

            # Tạo import detail compartments mới
            for compartment_data in import_data.import_detail_compartments:
                new_compartment_detail = ImportDetailCompartment(
                    inventory_import_id=import_id,
                    compartment_id=compartment_data.compartment_id,
                    vehicle_id=compartment_data.vehicle_id,
                    quantity=compartment_data.quantity,
                )
                self.db.add(new_compartment_detail)

        # Cập nhật files nếu có
        if import_data.files_list is not None:
            # Xóa files cũ
            result = await self.db.execute(
                select(File).filter(File.inventory_import_id == import_id)
            )
            old_files = result.scalars().all()
            for file_item in old_files:
                await self.db.delete(file_item)

            # Tạo files mới
            for i, file_name in enumerate(import_data.files_list):
                new_file = File(
                    inventory_import_id=import_id,
                    file_name=file_name,
                    file_path=f"uploads/files/{import_id}_{i}",  # Placeholder path
                )
                self.db.add(new_file)

        await self.db.commit()

        # Trigger cập nhật daily balance cho tất cả products trong import
        try:
            from .daily_balance_service import DailyBalanceService
            daily_balance_service = DailyBalanceService(self.db)
            
            # Lấy tất cả products từ import details hiện tại
            current_details_query = select(ImportDetail).where(
                ImportDetail.inventory_import_id == import_id
            )
            current_details_result = await self.db.execute(current_details_query)
            current_details = current_details_result.scalars().all()
            
            product_ids = set()
            for detail in current_details:
                product_ids.add(detail.product_id)
            
            # Update daily balance cho từng product
            for product_id in product_ids:
                try:
                    await daily_balance_service.update_daily_balance_for_date(
                        import_item.import_date.date(), product_id, import_item.branch_id
                    )
                except Exception as e:
                    print(f"Warning: Failed to update daily balance for product {product_id}: {e}")
        except Exception as e:
            print(f"Warning: Failed to update daily balance: {e}")

        # Load related data với eager loading
        result = await self.db.execute(
            select(InventoryImport)
            .options(
                selectinload(InventoryImport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryImport.import_details).selectinload(
                    ImportDetail.product
                ),
                selectinload(InventoryImport.import_detail_compartments),
                selectinload(InventoryImport.files),
                selectinload(InventoryImport.supplier),
                selectinload(InventoryImport.work_shift),
                selectinload(InventoryImport.branch),
            )
            .filter(InventoryImport.id == import_item.id)
        )
        import_with_relations = result.scalar_one_or_none()

        if import_with_relations:
            return InventoryImportUpdateResponse.model_validate(import_with_relations)
        else:
            return InventoryImportUpdateResponse.model_validate(import_item)

    async def delete_inventory_import_for(
        self, current_user_id: int, import_id: int
    ) -> bool:
        """Delete inventory import with permission check"""
        await ensure_permission_global(current_user_id, "inventory_import", "delete")

        # Lấy import trong cùng session
        result = await self.db.execute(
            select(InventoryImport)
            .options(
                selectinload(InventoryImport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryImport.import_details).selectinload(
                    ImportDetail.product
                ),
                selectinload(InventoryImport.import_detail_compartments),
                selectinload(InventoryImport.files),
                selectinload(InventoryImport.supplier),
                selectinload(InventoryImport.work_shift),
                selectinload(InventoryImport.branch),
            )
            .filter(InventoryImport.id == import_id)
        )
        import_item = result.scalar_one_or_none()
        if not import_item:
            return False

        # Xóa các import_details trước để tránh lỗi FK/NOT NULL
        if import_item.import_details:
            for detail in list(import_item.import_details):
                await self.db.delete(detail)
            await self.db.flush()

        # Xóa các import_detail_compartments
        if import_item.import_detail_compartments:
            for compartment_detail in list(import_item.import_detail_compartments):
                await self.db.delete(compartment_detail)
            await self.db.flush()

        # Xóa các files
        if import_item.files:
            from utils.file_handler import FileHandler

            for file_item in list(import_item.files):
                # Xóa file thực tế từ hệ thống
                if FileHandler.file_exists(file_item.file_path):
                    FileHandler.delete_file(file_item.file_path)
                # Xóa record từ database
                await self.db.delete(file_item)
            await self.db.flush()

        # Sau đó xóa inventory_import
        await self.db.delete(import_item)
        await self.db.commit()

        return True

    async def _get_next_import_number(self, import_date: datetime | str) -> int:
        """Lấy số nhập kho tiếp theo cho ngày nhập kho"""
        # Lấy ngày từ import_date (bỏ qua giờ phút giây)
        if isinstance(import_date, str):
            import_day = datetime.fromisoformat(import_date).date()
        else:
            import_day = import_date.date()

        # Tìm import number lớn nhất trong ngày
        result = await self.db.execute(
            select(InventoryImport.import_no)
            .filter(
                func.date(InventoryImport.import_date) == import_day,
                InventoryImport.import_no.isnot(None),
            )
            .order_by(InventoryImport.import_no.desc())
            .limit(1)
        )
        max_import_no = result.scalar_one_or_none()

        # Nếu chưa có import nào trong ngày, bắt đầu từ 1
        if max_import_no is None:
            return 1

        # Nếu đã có, tăng lên 1
        return max_import_no + 1
