from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from database.models import (
    DailyInventoryBalance,
    InventoryImport,
    ImportDetail,
    InventoryExport,
    ExportDetail
)
from datetime import datetime, date


class DailyBalanceService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def update_daily_balance_for_date(self, balance_date: date, product_id: int):
        """
        Cập nhật tồn kho cho một ngày cụ thể và một mặt hàng cụ thể
        """
        # Tính tổng import cho ngày này và product này
        import_query = select(
            func.coalesce(func.sum(ImportDetail.ltt), 0)
        ).join(
            InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
        ).where(
            and_(
                InventoryImport.import_date >= datetime.combine(balance_date, datetime.min.time()),
                InventoryImport.import_date <= datetime.combine(balance_date, datetime.max.time()),
                ImportDetail.product_id == product_id,
                ImportDetail.ltt.isnot(None)
            )
        )

        # Tính tổng export cho ngày này và product này
        export_query = select(
            func.coalesce(func.sum(ExportDetail.quantity_actual), 0)
        ).join(
            InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
        ).where(
            and_(
                InventoryExport.export_date >= datetime.combine(balance_date, datetime.min.time()),
                InventoryExport.export_date <= datetime.combine(balance_date, datetime.max.time()),
                ExportDetail.product_id == product_id,
                ExportDetail.quantity_actual.isnot(None)
            )
        )

        # Thực thi queries
        import_result = await self.db.execute(import_query)
        export_result = await self.db.execute(export_query)

        total_import = float(import_result.scalar_one() or 0.0)
        total_export = float(export_result.scalar_one() or 0.0)

        # Debug: In ra kết quả để kiểm tra
        print(f"DEBUG: Date {balance_date}, Product {product_id}")
        print(f"DEBUG: Total import = {total_import}")
        print(f"DEBUG: Total export = {total_export}")

        # Tính tồn kho đầu ngày (từ ngày trước đó)
        opening_balance = await self._get_opening_balance(balance_date, product_id)

        # Tính tồn kho cuối ngày
        closing_balance = opening_balance + total_import - total_export

        print(f"DEBUG: Opening balance = {opening_balance}")
        print(f"DEBUG: Closing balance = {closing_balance}")

        # Cập nhật hoặc tạo mới record
        await self._upsert_daily_balance(
            balance_date=balance_date,
            product_id=product_id,
            opening_balance=opening_balance,
            total_import=total_import,
            total_export=total_export,
            closing_balance=closing_balance
        )

        # Cập nhật tồn kho cho các ngày tiếp theo
        await self._update_future_balances(balance_date, product_id)

    async def _get_opening_balance(self, balance_date: date, product_id: int) -> float:
        """
        Lấy tồn kho đầu ngày từ bảng daily_balance cho một mặt hàng cụ thể
        """
        # Tìm record gần nhất trước ngày này cho product này
        query = select(DailyInventoryBalance.closing_balance).where(
            and_(
                DailyInventoryBalance.balance_date < balance_date,
                DailyInventoryBalance.product_id == product_id
            )
        ).order_by(DailyInventoryBalance.balance_date.desc()).limit(1)

        result = await self.db.execute(query)
        balance = result.scalar_one_or_none()
        
        if balance is not None:
            return float(balance)
        
        # Nếu không có record trước đó, tính từ đầu
        return await self._calculate_historical_balance(balance_date, product_id)

    async def _calculate_historical_balance(self, balance_date: date, product_id: int) -> float:
        """
        Tính tồn kho từ đầu đến ngày trước balance_date cho một mặt hàng cụ thể
        """
        # Tính tổng import từ đầu đến ngày trước cho product này
        import_query = select(
            func.coalesce(func.sum(ImportDetail.ltt), 0)
        ).join(
            InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
        ).where(
            and_(
                InventoryImport.import_date < datetime.combine(balance_date, datetime.min.time()),
                ImportDetail.product_id == product_id,
                ImportDetail.ltt.isnot(None)
            )
        )

        # Tính tổng export từ đầu đến ngày trước cho product này
        export_query = select(
            func.coalesce(func.sum(ExportDetail.quantity_actual), 0)
        ).join(
            InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
        ).where(
            and_(
                InventoryExport.export_date < datetime.combine(balance_date, datetime.min.time()),
                ExportDetail.product_id == product_id,
                ExportDetail.quantity_actual.isnot(None)
            )
        )

        import_result = await self.db.execute(import_query)
        export_result = await self.db.execute(export_query)

        total_import = float(import_result.scalar_one() or 0.0)
        total_export = float(export_result.scalar_one() or 0.0)

        return total_import - total_export

    async def _upsert_daily_balance(
        self,
        balance_date: date,
        product_id: int,
        opening_balance: float,
        total_import: float,
        total_export: float,
        closing_balance: float
    ):
        """
        Cập nhật hoặc tạo mới record trong daily_balance cho một mặt hàng cụ thể
        """
        # Tìm record hiện tại cho product này
        existing_query = select(DailyInventoryBalance).where(
            and_(
                DailyInventoryBalance.balance_date == balance_date,
                DailyInventoryBalance.product_id == product_id
            )
        )
        
        existing_result = await self.db.execute(existing_query)
        existing_record = existing_result.scalar_one_or_none()

        if existing_record:
            # Cập nhật record hiện tại
            existing_record.opening_balance = opening_balance
            existing_record.total_import = total_import
            existing_record.total_export = total_export
            existing_record.closing_balance = closing_balance
        else:
            # Tạo record mới
            new_record = DailyInventoryBalance(
                balance_date=balance_date,
                product_id=product_id,
                opening_balance=opening_balance,
                total_import=total_import,
                total_export=total_export,
                closing_balance=closing_balance
            )
            self.db.add(new_record)

        await self.db.commit()

    async def _update_future_balances(self, from_date: date, product_id: int):
        """
        Cập nhật tồn kho cho tất cả các ngày sau from_date cho một mặt hàng cụ thể
        """
        # Lấy tất cả records sau from_date cho product này
        future_records_query = select(DailyInventoryBalance).where(
            and_(
                DailyInventoryBalance.balance_date > from_date,
                DailyInventoryBalance.product_id == product_id
            )
        ).order_by(DailyInventoryBalance.balance_date)

        future_records_result = await self.db.execute(future_records_query)
        future_records = future_records_result.scalars().all()

        # Cập nhật từng ngày
        for record in future_records:
            await self.update_daily_balance_for_date(record.balance_date, product_id)

    async def get_balance_for_date_range(
        self,
        start_date: date,
        end_date: date,
        product_id: int
    ):
        """
        Lấy tồn kho cho một khoảng thời gian và một mặt hàng cụ thể
        """
        query = select(DailyInventoryBalance).where(
            and_(
                DailyInventoryBalance.balance_date >= start_date,
                DailyInventoryBalance.balance_date <= end_date,
                DailyInventoryBalance.product_id == product_id
            )
        ).order_by(DailyInventoryBalance.balance_date)

        result = await self.db.execute(query)
        return result.scalars().all()

    async def initialize_historical_data(self, start_date: date, end_date: date):
        """
        Khởi tạo dữ liệu lịch sử cho bảng daily_balance
        """
        from datetime import timedelta
        
        current_date = start_date
        while current_date <= end_date:
            await self.update_daily_balance_for_date(current_date)
            current_date += timedelta(days=1)
