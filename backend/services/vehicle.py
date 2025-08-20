from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from sqlalchemy.orm import selectinload
from database.models import Vehicle, VehicleCompartment
from schemas import (
    VehicleCreate,
    VehicleUpdate,
    PaginatedVehicleResponse,
    VehicleResponse,
)
from typing import Optional, List
from .rbac_helper import ensure_permission_global


class VehicleService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_vehicles_list(
        self, search: Optional[str] = None
    ) -> List[VehicleResponse]:
        """Lấy tất cả vehicles cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(Vehicle).options(selectinload(Vehicle.vehicle_compartments))
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Vehicle.driver_name.ilike(like)) | (Vehicle.license_plate.ilike(like))
            )

        query = query.order_by(Vehicle.id.asc())
        result = await self.db.execute(query)
        vehicles = result.scalars().all()

        return [VehicleResponse.model_validate(vehicle) for vehicle in vehicles]

    async def get_all_vehicles(
        self, page: int = 1, page_size: int = 10, search: Optional[str] = None
    ) -> PaginatedVehicleResponse:
        """Lấy tất cả vehicles với phân trang và tìm kiếm"""
        query = select(Vehicle).options(selectinload(Vehicle.vehicle_compartments))
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Vehicle.driver_name.ilike(like)) | (Vehicle.license_plate.ilike(like))
            )
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = (
            query.order_by(Vehicle.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        vehicles = result.scalars().all()

        return PaginatedVehicleResponse(
            data=[VehicleResponse.model_validate(vehicle) for vehicle in vehicles],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_vehicle_by_id(self, vehicle_id: int) -> Optional[Vehicle]:
        """Lấy vehicle theo ID"""
        result = await self.db.execute(
            select(Vehicle)
            .options(selectinload(Vehicle.vehicle_compartments))
            .filter(Vehicle.id == vehicle_id)
        )
        return result.scalar_one_or_none()

    async def create_vehicle(self, vehicle_data: VehicleCreate) -> Vehicle:
        """Tạo vehicle mới với compartments"""
        new_vehicle = Vehicle(
            driver_name=vehicle_data.driver_name,
            license_plate=vehicle_data.license_plate,
            vehicle_type=vehicle_data.vehicle_type,
            barem_deadline=vehicle_data.barem_deadline,
            status=1,  # Mặc định là "rảnh"
        )
        self.db.add(new_vehicle)
        await self.db.flush()  # Để lấy vehicle.id

        # Tạo compartments
        for compartment_data in vehicle_data.compartments:
            new_compartment = VehicleCompartment(
                vehicle_id=new_vehicle.id,
                slot_number=compartment_data.slot_number,
                capacity=compartment_data.capacity,
            )
            self.db.add(new_compartment)

        await self.db.commit()
        await self.db.refresh(new_vehicle)
        return new_vehicle

    async def update_vehicle(
        self, vehicle_id: int, vehicle_data: VehicleUpdate
    ) -> Optional[Vehicle]:
        """Cập nhật vehicle"""
        # Lấy vehicle trong cùng session
        result = await self.db.execute(select(Vehicle).filter(Vehicle.id == vehicle_id))
        vehicle = result.scalar_one_or_none()
        if not vehicle:
            return None
        if vehicle_data.driver_name is not None:
            vehicle.driver_name = vehicle_data.driver_name
        if vehicle_data.license_plate is not None:
            vehicle.license_plate = vehicle_data.license_plate
        if vehicle_data.vehicle_type is not None:
            vehicle.vehicle_type = vehicle_data.vehicle_type
        if vehicle_data.barem_deadline is not None:
            vehicle.barem_deadline = vehicle_data.barem_deadline

        # Cập nhật compartments nếu có
        if vehicle_data.compartments is not None:
            # Xóa compartments cũ
            await self.db.execute(
                select(VehicleCompartment).filter(
                    VehicleCompartment.vehicle_id == vehicle_id
                )
            )
            result = await self.db.execute(
                select(VehicleCompartment).filter(
                    VehicleCompartment.vehicle_id == vehicle_id
                )
            )
            old_compartments = result.scalars().all()
            for compartment in old_compartments:
                await self.db.delete(compartment)

            # Tạo compartments mới
            for compartment_data in vehicle_data.compartments:
                new_compartment = VehicleCompartment(
                    vehicle_id=vehicle_id,
                    slot_number=compartment_data.slot_number,
                    capacity=compartment_data.capacity,
                )
                self.db.add(new_compartment)

        await self.db.commit()
        await self.db.refresh(vehicle)
        return vehicle

    async def delete_vehicle(self, vehicle_id: int) -> bool:
        """Xóa vehicle"""
        result = await self.db.execute(select(Vehicle).filter(Vehicle.id == vehicle_id))
        vehicle = result.scalar_one_or_none()
        if not vehicle:
            return False

        # Xóa compartments trước
        await self.db.execute(
            delete(VehicleCompartment).where(
                VehicleCompartment.vehicle_id == vehicle_id
            )
        )
        await self.db.flush()

        # Sau đó xóa vehicle
        await self.db.delete(vehicle)
        await self.db.commit()
        return True

    # "For" methods that handle permissions and business logic
    async def get_all_vehicles_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
    ) -> PaginatedVehicleResponse:
        """Get all vehicles with permission check"""
        await ensure_permission_global(current_user_id, "vehicle", "view")
        return await self.get_all_vehicles(page, page_size, search)

    async def get_vehicle_by_id_for(
        self, current_user_id: int, vehicle_id: int
    ) -> Optional[Vehicle]:
        """Get vehicle by ID with permission check"""
        await ensure_permission_global(current_user_id, "vehicle", "view")
        return await self.get_vehicle_by_id(vehicle_id)

    async def create_vehicle_for(
        self, current_user_id: int, vehicle_data: VehicleCreate
    ) -> Vehicle:
        """Create vehicle with permission check"""
        await ensure_permission_global(current_user_id, "vehicle", "create")
        return await self.create_vehicle(vehicle_data)

    async def update_vehicle_for(
        self, current_user_id: int, vehicle_id: int, vehicle_data: VehicleUpdate
    ) -> Optional[Vehicle]:
        """Update vehicle with permission check"""
        await ensure_permission_global(current_user_id, "vehicle", "update")
        return await self.update_vehicle(vehicle_id, vehicle_data)

    async def get_all_vehicles_list_for(
        self, current_user_id: int, search: Optional[str] = None
    ) -> List[VehicleResponse]:
        """Get all vehicles list with permission check"""
        await ensure_permission_global(current_user_id, "vehicle", "view")
        return await self.get_all_vehicles_list(search)

    async def delete_vehicle_for(self, current_user_id: int, vehicle_id: int) -> bool:
        """Delete vehicle with permission check"""
        await ensure_permission_global(current_user_id, "vehicle", "delete")
        return await self.delete_vehicle(vehicle_id)
