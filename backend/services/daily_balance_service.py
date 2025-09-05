from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from database.models import (
    DailyInventoryBalance,
    InventoryImport,
    ImportDetail,
    InventoryExport,
    ExportDetail,
    InitialInventory,
)
from datetime import datetime, date


class DailyBalanceService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def update_daily_balance_for_date(self, balance_date: date, product_id: int, branch_id: int):
        """
        Cập nhật tồn kho cho một ngày cụ thể, một mặt hàng cụ thể và một chi nhánh cụ thể
        """
        # Tính tổng import cho ngày này, product này và branch này
        import_query = select(
            func.coalesce(func.sum(ImportDetail.ltt), 0)
        ).join(
            InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
        ).where(
            and_(
                InventoryImport.import_date >= datetime.combine(balance_date, datetime.min.time()),
                InventoryImport.import_date <= datetime.combine(balance_date, datetime.max.time()),
                ImportDetail.product_id == product_id,
                InventoryImport.branch_id == branch_id,
                ImportDetail.ltt.isnot(None)
            )
        )

        # Tính tổng export cho ngày này, product này và branch này
        export_query = select(
            func.coalesce(func.sum(ExportDetail.quantity_actual), 0)
        ).join(
            InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
        ).where(
            and_(
                InventoryExport.export_date >= datetime.combine(balance_date, datetime.min.time()),
                InventoryExport.export_date <= datetime.combine(balance_date, datetime.max.time()),
                ExportDetail.product_id == product_id,
                InventoryExport.branch_id == branch_id,
                ExportDetail.quantity_actual.isnot(None)
            )
        )

        # Thực thi queries
        import_result = await self.db.execute(import_query)
        export_result = await self.db.execute(export_query)

        total_import = float(import_result.scalar_one() or 0.0)
        total_export = float(export_result.scalar_one() or 0.0)

        # Tính tồn kho đầu ngày (từ ngày trước đó)
        opening_balance = await self._get_opening_balance(balance_date, product_id, branch_id)

        # Tính tồn kho cuối ngày
        closing_balance = opening_balance + total_import - total_export

        # Cập nhật hoặc tạo mới record
        await self._upsert_daily_balance(
            balance_date=balance_date,
            product_id=product_id,
            branch_id=branch_id,
            opening_balance=opening_balance,
            total_import=total_import,
            total_export=total_export,
            closing_balance=closing_balance
        )

        # Cập nhật tồn kho cho các ngày tiếp theo
        await self._update_future_balances(balance_date, product_id, branch_id)

    async def _get_opening_balance(self, balance_date: date, product_id: int, branch_id: int) -> float:
        """
        Quy tắc:
        - Nếu có tồn kho ban đầu (effective_date ≤ balance_date) và ngày hiệu lực của nó
          mới hơn mọi daily balance trước đó → dùng tồn đầu + phát sinh từ ngày hiệu lực.
        - Nếu không thoả điều kiện trên nhưng có daily balance trước đó → dùng closing của ngày đó.
        - Nếu không có cả hai → tính lịch sử (tổng nhập − tổng xuất) từ đầu.
        """
        # Daily balance gần nhất trước ngày cần tính
        latest_daily_q = select(DailyInventoryBalance).where(
            and_(
                DailyInventoryBalance.balance_date < balance_date,
                DailyInventoryBalance.product_id == product_id,
                DailyInventoryBalance.branch_id == branch_id,
            )
        ).order_by(DailyInventoryBalance.balance_date.desc()).limit(1)

        latest_daily_rs = await self.db.execute(latest_daily_q)
        latest_daily = latest_daily_rs.scalar_one_or_none()

        # Tồn kho ban đầu gần nhất
        initial_query = select(InitialInventory).where(
            and_(
                InitialInventory.product_id == product_id,
                InitialInventory.branch_id == branch_id,
                InitialInventory.effective_date <= balance_date,
            )
        ).order_by(InitialInventory.effective_date.desc()).limit(1)

        initial_result = await self.db.execute(initial_query)
        initial_record = initial_result.scalar_one_or_none()

        # Ưu tiên tồn kho ban đầu nếu mới hơn mọi daily balance trước đó
        if initial_record is not None and (
            latest_daily is None
            or initial_record.effective_date > latest_daily.balance_date
        ):
            effective_date = initial_record.effective_date

            # Tính phát sinh từ ngày hiệu lực đến trước balance_date
            import_since_initial_q = select(
                func.coalesce(func.sum(ImportDetail.ltt), 0)
            ).join(
                InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
            ).where(
                and_(
                    InventoryImport.import_date >= datetime.combine(effective_date, datetime.min.time()),
                    InventoryImport.import_date < datetime.combine(balance_date, datetime.min.time()),
                    ImportDetail.product_id == product_id,
                    InventoryImport.branch_id == branch_id,
                    ImportDetail.ltt.isnot(None),
                )
            )

            export_since_initial_q = select(
                func.coalesce(func.sum(ExportDetail.quantity_actual), 0)
            ).join(
                InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
            ).where(
                and_(
                    InventoryExport.export_date >= datetime.combine(effective_date, datetime.min.time()),
                    InventoryExport.export_date < datetime.combine(balance_date, datetime.min.time()),
                    ExportDetail.product_id == product_id,
                    InventoryExport.branch_id == branch_id,
                    ExportDetail.quantity_actual.isnot(None),
                )
            )

            import_rs = await self.db.execute(import_since_initial_q)
            export_rs = await self.db.execute(export_since_initial_q)

            total_import_since_initial = float(import_rs.scalar_one() or 0.0)
            total_export_since_initial = float(export_rs.scalar_one() or 0.0)

            return float(initial_record.initial_quantity) + total_import_since_initial - total_export_since_initial

        # Nếu không dùng tồn đầu kỳ, dùng closing của daily balance gần nhất nếu có
        if latest_daily is not None:
            return float(latest_daily.closing_balance)

        # Nếu không có cả hai, tính từ đầu lịch sử
        return await self._calculate_historical_balance(balance_date, product_id, branch_id)

    async def _calculate_historical_balance(self, balance_date: date, product_id: int, branch_id: int) -> float:
        """
        Tính tồn kho từ đầu đến ngày trước balance_date cho một mặt hàng cụ thể và chi nhánh cụ thể
        """
        # Tính tổng import từ đầu đến ngày trước cho product này và branch này
        import_query = select(
            func.coalesce(func.sum(ImportDetail.ltt), 0)
        ).join(
            InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
        ).where(
            and_(
                InventoryImport.import_date < datetime.combine(balance_date, datetime.min.time()),
                ImportDetail.product_id == product_id,
                InventoryImport.branch_id == branch_id,
                ImportDetail.ltt.isnot(None)
            )
        )

        # Tính tổng export từ đầu đến ngày trước cho product này và branch này
        export_query = select(
            func.coalesce(func.sum(ExportDetail.quantity_actual), 0)
        ).join(
            InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
        ).where(
            and_(
                InventoryExport.export_date < datetime.combine(balance_date, datetime.min.time()),
                ExportDetail.product_id == product_id,
                InventoryExport.branch_id == branch_id,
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
        branch_id: int,
        opening_balance: float,
        total_import: float,
        total_export: float,
        closing_balance: float
    ):
        """
        Cập nhật hoặc tạo mới record trong daily_balance cho một mặt hàng cụ thể và chi nhánh cụ thể
        """
        # Tìm record hiện tại cho product này và branch này
        existing_query = select(DailyInventoryBalance).where(
            and_(
                DailyInventoryBalance.balance_date == balance_date,
                DailyInventoryBalance.product_id == product_id,
                DailyInventoryBalance.branch_id == branch_id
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
                branch_id=branch_id,
                opening_balance=opening_balance,
                total_import=total_import,
                total_export=total_export,
                closing_balance=closing_balance
            )
            self.db.add(new_record)

        await self.db.commit()

    async def _update_future_balances(self, from_date: date, product_id: int, branch_id: int):
        """
        Cập nhật tồn kho cho tất cả các ngày sau from_date cho một mặt hàng cụ thể và chi nhánh cụ thể
        """
        # Lấy tất cả records sau from_date cho product này và branch này
        future_records_query = select(DailyInventoryBalance).where(
            and_(
                DailyInventoryBalance.balance_date > from_date,
                DailyInventoryBalance.product_id == product_id,
                DailyInventoryBalance.branch_id == branch_id
            )
        ).order_by(DailyInventoryBalance.balance_date)

        future_records_result = await self.db.execute(future_records_query)
        future_records = future_records_result.scalars().all()

        # Cập nhật từng ngày
        for record in future_records:
            await self.update_daily_balance_for_date(record.balance_date, product_id, branch_id)

    async def get_balance_for_date_range(
        self,
        start_date: date,
        end_date: date,
        product_id: int,
        branch_id: int
    ):
        """
        Lấy tồn kho cho một khoảng thời gian, một mặt hàng cụ thể và một chi nhánh cụ thể
        """
        query = select(DailyInventoryBalance).where(
            and_(
                DailyInventoryBalance.balance_date >= start_date,
                DailyInventoryBalance.balance_date <= end_date,
                DailyInventoryBalance.product_id == product_id,
                DailyInventoryBalance.branch_id == branch_id
            )
        ).order_by(DailyInventoryBalance.balance_date)

        result = await self.db.execute(query)
        return result.scalars().all()

    async def initialize_historical_data(self, start_date: date, end_date: date, product_id: int, branch_id: int):
        """
        Khởi tạo dữ liệu lịch sử cho bảng daily_balance cho một mặt hàng cụ thể và chi nhánh cụ thể
        """
        from datetime import timedelta
        
        current_date = start_date
        while current_date <= end_date:
            await self.update_daily_balance_for_date(current_date, product_id, branch_id)
            current_date += timedelta(days=1)
