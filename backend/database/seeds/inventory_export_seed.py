from sqlalchemy.ext.asyncio import AsyncSession
from database.models import Tenant, InventoryExport, Vehicle, WorkShift, Branch
from services import InventoryExportService
from schemas import InventoryExportCreate
from datetime import datetime, timezone


async def seed_default_inventory_exports(db: AsyncSession, tenant: Tenant) -> None:
    """Seed inventory export data mặc định cho tenant"""
    service = InventoryExportService(db)
    response = await service.get_all_inventory_exports()
    
    if not response.data:
        # Lấy work shift đầu tiên
        from sqlalchemy import select
        work_shift_result = await db.execute(select(WorkShift).limit(1))
        work_shift = work_shift_result.scalar_one_or_none()
        
        # Lấy branch đầu tiên
        branch_result = await db.execute(select(Branch).limit(1))
        branch = branch_result.scalar_one_or_none()
        
        # Lấy vehicle đầu tiên
        vehicle_result = await db.execute(select(Vehicle).limit(1))
        vehicle = vehicle_result.scalar_one_or_none()
        
        if work_shift and branch and vehicle:
            # Tạo một số inventory exports mẫu
            export_data_list = [
                InventoryExportCreate(
                    work_shift_id=work_shift.id,
                    branch_id=branch.id,
                    vehicle_id=vehicle.id,
                    export_date=datetime.now(timezone.utc),
                    export_code="EXP20241201001",
                    trans_type=1
                ),
                InventoryExportCreate(
                    work_shift_id=work_shift.id,
                    branch_id=branch.id,
                    vehicle_id=vehicle.id,
                    export_date=datetime.now(timezone.utc),
                    export_code="EXP20241201002",
                    trans_type=2
                ),
            ]
            
            for export_data in export_data_list:
                try:
                    await service.create_inventory_export(export_data)
                    print(f"✅ Created inventory export: {export_data.export_code}")
                except Exception as e:
                    print(f"❌ Error creating inventory export {export_data.export_code}: {e}")
        else:
            print("⚠️ Cannot create inventory exports: missing work_shift, branch, or vehicle")
    else:
        print("ℹ️ Inventory exports already exist")
