from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime, date


# Pump Detail Schemas
class WorkShiftPumpDetailCreate(BaseModel):
    pump_id: int
    initial_reading: float = 0
    final_reading: float = 0
    trial_export: float = 0


class WorkShiftPumpDetailUpdate(BaseModel):
    initial_reading: Optional[float] = None
    final_reading: Optional[float] = None
    trial_export: Optional[float] = None


class WorkShiftPumpDetailResponse(BaseModel):
    id: int
    pump_id: int
    pump_code: Optional[str] = None
    pump_name: Optional[str] = None
    initial_reading: float
    final_reading: float
    trial_export: float
    export_quantity: float
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

    @field_validator("pump_code", mode="before")
    @classmethod
    def get_pump_code(cls, v, info):
        if v is None and hasattr(info.data, "pump") and info.data.pump:
            return info.data.pump.pump_code
        return v

    @field_validator("pump_name", mode="before")
    @classmethod
    def get_pump_name(cls, v, info):
        if v is None and hasattr(info.data, "pump") and info.data.pump:
            return info.data.pump.pump_name
        return v

    def model_post_init(self, __context) -> None:
        """Post init để set pump_code và pump_name từ relationship"""
        if hasattr(self, "pump") and self.pump:
            if not self.pump_code:
                self.pump_code = self.pump.pump_code
            if not self.pump_name:
                self.pump_name = self.pump.pump_name


# Tank Detail Schemas
class WorkShiftTankDetailCreate(BaseModel):
    tank_id: int
    height_overall: float = 0
    height_water: Optional[float] = None
    temperature: float = 0
    specific_gravity: float = 0
    vcf: float = 0
    volume_overall: float = 0
    volume_water: Optional[float] = None
    volume_pipeline: Optional[float] = None
    conversion_ltt: float = 0
    conversion_l15: float = 0


class WorkShiftTankDetailUpdate(BaseModel):
    height_overall: Optional[float] = None
    height_water: Optional[float] = None
    temperature: Optional[float] = None
    specific_gravity: Optional[float] = None
    vcf: Optional[float] = None
    volume_overall: Optional[float] = None
    volume_water: Optional[float] = None
    volume_pipeline: Optional[float] = None
    conversion_ltt: Optional[float] = None
    conversion_l15: Optional[float] = None


class WorkShiftTankDetailResponse(BaseModel):
    id: int
    tank_id: int
    tank_code: Optional[str] = None
    tank_name: Optional[str] = None
    height_overall: float
    height_water: Optional[float] = None
    temperature: float
    specific_gravity: float
    vcf: float
    volume_overall: float
    volume_water: Optional[float] = None
    volume_pipeline: Optional[float] = None
    conversion_ltt: float
    conversion_l15: float
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

    @field_validator("tank_code", mode="before")
    @classmethod
    def get_tank_code(cls, v, info):
        if v is None and hasattr(info.data, "tank") and info.data.tank:
            return info.data.tank.tank_code
        return v

    @field_validator("tank_name", mode="before")
    @classmethod
    def get_tank_name(cls, v, info):
        if v is None and hasattr(info.data, "tank") and info.data.tank:
            return info.data.tank.tank_name
        return v

    def model_post_init(self, __context) -> None:
        """Post init để set tank_code và tank_name từ relationship"""
        if hasattr(self, "tank") and self.tank:
            if not self.tank_code:
                self.tank_code = self.tank.tank_code
            if not self.tank_name:
                self.tank_name = self.tank.tank_name


# Work Shift Schemas
class WorkShiftCreate(BaseModel):
    sealing_staff: Optional[str] = None
    ticket_writer: Optional[str] = None
    warehouse_manager: Optional[str] = None


class WorkShiftUpdate(BaseModel):
    sealing_staff: Optional[str] = None
    ticket_writer: Optional[str] = None
    warehouse_manager: Optional[str] = None
    shift_end_time: Optional[datetime] = None
    is_closed: Optional[bool] = None


class WorkShiftResponse(BaseModel):
    id: int
    shift_date: date
    shift_number: int
    shift_start_time: datetime
    shift_end_time: Optional[datetime] = None
    sealing_staff: Optional[str] = None
    ticket_writer: Optional[str] = None
    warehouse_manager: Optional[str] = None
    is_active: bool
    is_closed: bool
    pump_details: List[WorkShiftPumpDetailResponse] = []
    tank_details: List[WorkShiftTankDetailResponse] = []
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class WorkShiftSimpleResponse(BaseModel):
    id: int
    shift_date: date
    shift_number: int
    shift_start_time: datetime
    shift_end_time: Optional[datetime] = None
    is_active: bool
    is_closed: bool
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedWorkShiftResponse(BaseModel):
    data: List[WorkShiftSimpleResponse]
    total: int
    page: int
    page_size: int
