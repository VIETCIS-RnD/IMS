from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import Permission, Module

GLOBAL_MODULES = [
    ("user", "User management"),
    ("role", "Role management"),
    ("permission", "Permission management"),
    ("module", "Module management"),
    ("tenant", "Tenant management"),
    ("audit_log", "Audit log management"),
    ("demo", "Demo data management"),
    ("branch", "Branch management"),
    ("customer", "Customer management"),
    ("supplier", "Supplier management"),
    ("product", "Product management"),
    ("tank", "Tank management"),
    ("arm", "Arm management"),
    ("vehicle", "Vehicle management"),
    ("work_shift", "Work shift management"),
    ("inventory_import", "Inventory import management"),
    ("inventory_export", "Inventory export management"),
    ("magnetic_card", "Magnetic card management"),
    ("file_upload", "File upload management"),
    ("beginning_inventory", "Beginning inventory management"),
    ("report", "Report management"),
]

GLOBAL_PERMISSIONS = [
    # User
    ("user.view", "View users"),
    ("user.create", "Create users"),
    ("user.update", "Update users"),
    ("user.delete", "Delete users"),
    # Role
    ("role.view", "View roles"),
    ("role.create", "Create roles"),
    ("role.update", "Update roles"),
    ("role.delete", "Delete roles"),
    ("role.assign-role", "Assign roles to users"),
    # Permission
    ("permission.view", "View permissions"),
    ("permission.create", "Create permissions"),
    ("permission.assign", "Assign permissions to roles"),
    ("permission.remove", "Remove permissions from roles"),
    ("permission.check", "Check user permissions"),
    # Module
    ("module.view", "View modules"),
    ("module.create", "Create modules"),
    # Tenant
    ("tenant.view", "View tenants"),
    ("tenant.create", "Create tenants"),
    ("tenant.update", "Update tenants"),
    ("tenant.delete", "Delete tenants"),
    ("audit_log.view", "View audit logs"),
    ("audit_log.create", "Create audit logs"),
    ("audit_log.update", "Update audit logs"),
    ("audit_log.delete", "Delete audit logs"),
    # Demo
    ("demo.view", "View demo data"),
    ("demo.create", "Create demo data"),
    ("demo.update", "Update demo data"),
    ("demo.delete", "Delete demo data"),
    # Branch
    ("branch.view", "View branches"),
    ("branch.create", "Create branches"),
    ("branch.update", "Update branches"),
    ("branch.delete", "Delete branches"),
    # Customer
    ("customer.view", "View customers"),
    ("customer.create", "Create customers"),
    ("customer.update", "Update customers"),
    ("customer.delete", "Delete customers"),
    # Supplier
    ("supplier.view", "View suppliers"),
    ("supplier.create", "Create suppliers"),
    ("supplier.update", "Update suppliers"),
    ("supplier.delete", "Delete suppliers"),
    # Product
    ("product.view", "View products"),
    ("product.create", "Create products"),
    ("product.update", "Update products"),
    ("product.delete", "Delete products"),
    # Tank
    ("tank.view", "View tanks"),
    ("tank.create", "Create tanks"),
    ("tank.update", "Update tanks"),
    ("tank.delete", "Delete tanks"),
    # Arm
    ("arm.view", "View arms"),
    ("arm.create", "Create arms"),
    ("arm.update", "Update arms"),
    ("arm.delete", "Delete arms"),
    # Vehicle
    ("vehicle.view", "View vehicles"),
    ("vehicle.create", "Create vehicles"),
    ("vehicle.update", "Update vehicles"),
    ("vehicle.delete", "Delete vehicles"),
    # Work shift
    ("work_shift.view", "View work shifts"),
    ("work_shift.create", "Create work shifts"),
    ("work_shift.update", "Update work shifts"),
    ("work_shift.delete", "Delete work shifts"),
    # Inventory import
    ("inventory_import.view", "View inventory imports"),
    ("inventory_import.create", "Create inventory imports"),
    ("inventory_import.update", "Update inventory imports"),
    ("inventory_import.delete", "Delete inventory imports"),
    # File upload
    ("file_upload.view", "View file uploads"),
    ("file_upload.create", "Create file uploads"),
    ("file_upload.update", "Update file uploads"),
    ("file_upload.delete", "Delete file uploads"),
    # Inventory export
    ("inventory_export.view", "View inventory exports"),
    ("inventory_export.create", "Create inventory exports"),
    ("inventory_export.update", "Update inventory exports"),
    ("inventory_export.delete", "Delete inventory exports"),
    # Magnetic card
    ("magnetic_card.view", "View magnetic cards"),
    ("magnetic_card.create", "Create magnetic cards"),
    ("magnetic_card.update", "Update magnetic cards"),
    ("magnetic_card.delete", "Delete magnetic cards"),
    # Beginning inventory
    ("beginning_inventory.view", "View beginning inventory"),
    ("beginning_inventory.create", "Create beginning inventory"),
    ("beginning_inventory.update", "Update beginning inventory"),
    ("beginning_inventory.delete", "Delete beginning inventory"),
    # Report
    ("report.view_overview", "View overview reports"),
    ("report.view_import", "View import reports"),
    ("report.view_export", "View export reports"),
    ("report.view_inventory", "View inventory reports")
]


async def seed_global_modules_and_permissions(db: AsyncSession) -> None:
    """Seed global modules và permissions (không thuộc tenant nào)"""

    # Seed modules
    for name, desc in GLOBAL_MODULES:
        result = await db.execute(select(Module).filter_by(name=name))
        module = result.scalar_one_or_none()
        if not module:
            module = Module(name=name, description=desc)
            db.add(module)
            await db.commit()
            print(f"✅ Created global module: {name}")
        else:
            print(f"ℹ️ Global module {name} already exists")

    # Seed permissions
    for name, desc in GLOBAL_PERMISSIONS:
        result = await db.execute(select(Permission).filter_by(name=name))
        permission = result.scalar_one_or_none()
        if not permission:
            permission = Permission(name=name, description=desc)
            db.add(permission)
            await db.commit()
            print(f"✅ Created global permission: {name}")
        else:
            print(f"ℹ️ Global permission {name} already exists")
