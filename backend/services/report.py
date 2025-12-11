from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func, extract
from sqlalchemy.orm import selectinload
from datetime import date, timedelta, datetime
from database.models import (
    Branch,
    Product,
    Tank,
    Customer,
    Supplier,
    Vehicle,
    MagneticCard,
    DailyInventoryBalance,
)

from .daily_balance_service import DailyBalanceService
from schemas.report import (
    InventoryReportResponse,
    InventoryReportItem,
    ImportReportRequest,
    ImportReportResponse,
    ImportReportItem,
    ExportReportRequest,
    ExportReportResponse,
    ExportReportItem,
    OverviewReportResponse,
    WeeklyStatsResponse,
    ProductDailyStatsItem,
)
from database.models import InventoryImport, ImportDetail, InventoryExport, ExportDetail


class ReportService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.daily_balance_service = DailyBalanceService(db)

    async def get_inventory_report(
        self, start_date: datetime, end_date: datetime, product_id: int, branch_id: int
    ) -> InventoryReportResponse:
        """
        Tạo báo cáo xuất nhập tồn theo quantity_actual - Sử dụng daily balance table
        """

        # Chuyển đổi datetime sang date
        start_date_only = start_date.date()
        end_date_only = end_date.date()

        # Lấy tên product
        product_result = await self.db.execute(
            select(Product.product_name).where(Product.id == product_id)
        )
        product_name = product_result.scalar_one_or_none()
        if not product_name:
            raise ValueError(f"Không tìm thấy product với ID {product_id}")

        # Lấy dữ liệu từ daily balance table cho product này và branch này
        try:
            daily_balances = (
                await self.daily_balance_service.get_balance_for_date_range(
                    start_date_only, end_date_only, product_id, branch_id
                )
            )
        except Exception as e:
            print(f"Error in get_balance_for_date_range: {e}")
            daily_balances = []

        # Nếu không có dữ liệu trong daily balance, tính toán và lưu vào
        if not daily_balances:
            try:
                start_date_init = (
                    await self.daily_balance_service.get_last_balance_before(
                        start_date_only, product_id, branch_id
                    )
                )

                # Sử dụng start_date_init nếu có, nếu không thì dùng start_date_only
                actual_start_date = (
                    start_date_init if start_date_init is not None else start_date_only
                )

                await self.daily_balance_service.initialize_historical_data(
                    actual_start_date,
                    end_date_only,
                    product_id,
                    branch_id,
                )
                daily_balances = (
                    await self.daily_balance_service.get_balance_for_date_range(
                        start_date_only, end_date_only, product_id, branch_id
                    )
                )
            except Exception as e:
                print(f"Error in initialize_historical_data: {e}")
                daily_balances = []

        # Lấy tên branch
        branch_result = await self.db.execute(
            select(Branch.branch_name).where(Branch.id == branch_id)
        )
        branch_name = branch_result.scalar_one_or_none()

        # Tạo danh sách ngày từ start_date đến end_date
        date_list = []
        current_date = start_date_only
        while current_date <= end_date_only:
            date_list.append(current_date)
            current_date += timedelta(days=1)

        # Tạo report items từ daily balance data
        report_items = []
        daily_balance_dict = {
            balance.balance_date: balance for balance in daily_balances
        }

        for current_date in date_list:
            balance = daily_balance_dict.get(current_date)

            if balance:
                # Có dữ liệu trong daily balance
                report_items.append(
                    InventoryReportItem(
                        product_name=product_name,
                        date=datetime.combine(current_date, datetime.min.time()),
                        opening_balance=float(balance.opening_balance),
                        import_quantity=float(balance.total_import),
                        export_quantity=float(balance.total_export),
                        ending_balance=float(balance.closing_balance),
                        branch_name=branch_name or "Không xác định",
                    )
                )
            else:
                # Không có dữ liệu: cố gắng tính và upsert daily balance cho ngày này
                try:
                    await self.daily_balance_service.update_daily_balance_for_date(
                        current_date, product_id, branch_id
                    )
                    refreshed = (
                        await self.daily_balance_service.get_balance_for_date_range(
                            current_date, current_date, product_id, branch_id
                        )
                    )
                    if refreshed:
                        b = refreshed[0]
                        report_items.append(
                            InventoryReportItem(
                                product_name=product_name,
                                date=datetime.combine(
                                    current_date, datetime.min.time()
                                ),
                                opening_balance=float(b.opening_balance),
                                import_quantity=float(b.total_import),
                                export_quantity=float(b.total_export),
                                ending_balance=float(b.closing_balance),
                                branch_name=branch_name or "Không xác định",
                            )
                        )
                        continue
                except Exception as e:
                    print(
                        f"Warning: failed to upsert daily balance for {current_date}: {e}"
                    )

                # Fallback: tạo record hiển thị giá trị 0 nếu vẫn không có dữ liệu
                report_items.append(
                    InventoryReportItem(
                        product_name=product_name,
                        date=datetime.combine(current_date, datetime.min.time()),
                        opening_balance=0.0,
                        import_quantity=0.0,
                        export_quantity=0.0,
                        ending_balance=0.0,
                        branch_name=branch_name or "Không xác định",
                    )
                )

        try:
            return InventoryReportResponse(
                data=report_items,
                total_records=len(report_items),
                start_date=start_date,
                end_date=end_date,
                product_filter=product_name,
                branch_filter=branch_name,
            )
        except Exception as e:
            print(f"Error creating response: {e}")
            # Fallback response
            return InventoryReportResponse(
                data=[],
                total_records=0,
                start_date=start_date,
                end_date=end_date,
                product_filter=product_name or "Unknown",
                branch_filter=branch_name or "Unknown",
            )

    async def get_import_report(
        self, request: ImportReportRequest
    ) -> ImportReportResponse:
        """
        Lấy báo cáo nhập kho theo mặt hàng
        """

        # Lấy tên mặt hàng
        product_query = select(Product.product_name).where(
            Product.id == request.product_id
        )
        product_result = await self.db.execute(product_query)
        product_name = product_result.scalar_one()

        # Lấy tên chi nhánh nếu có
        branch_name = None
        if request.branch_id:
            branch_query = select(Branch.branch_name).where(
                Branch.id == request.branch_id
            )
            branch_result = await self.db.execute(branch_query)
            branch_name = branch_result.scalar_one()

        # Query để lấy dữ liệu nhập kho với eager loading - lấy theo InventoryImport
        query = (
            select(InventoryImport)
            .options(
                selectinload(InventoryImport.supplier),
                selectinload(InventoryImport.vehicle),
                selectinload(InventoryImport.branch),
                selectinload(InventoryImport.import_details).selectinload(
                    ImportDetail.product
                ),
            )
            .where(
                and_(
                    InventoryImport.import_date
                    >= datetime.combine(request.start_date, datetime.min.time()),
                    InventoryImport.import_date
                    <= datetime.combine(request.end_date, datetime.max.time()),
                )
            )
        )

        # Thêm filter theo chi nhánh nếu có
        if request.branch_id:
            query = query.where(InventoryImport.branch_id == request.branch_id)

        query = query.order_by(InventoryImport.import_date.desc())

        result = await self.db.execute(query)
        inventory_imports = result.scalars().all()

        # Tạo danh sách items
        import_items = []
        total_import = 0.0

        for inventory_import in inventory_imports:
            # Tìm ImportDetail cho product_id này
            product_import_details = [
                detail
                for detail in inventory_import.import_details
                if detail.product_id == request.product_id
                and detail.ltt
                and detail.ltt > 0
            ]

            if product_import_details:
                # Tính tổng ltt cho product này trong lệnh nhập này
                import_quantity = sum(
                    float(detail.ltt) for detail in product_import_details
                )

                import_items.append(
                    ImportReportItem(
                        product_name=product_name,
                        date=inventory_import.import_date,
                        import_quantity=import_quantity,
                        supplier_name=inventory_import.supplier.supplier_name,
                        vehicle_plate=inventory_import.vehicle.license_plate,
                        import_code=inventory_import.import_code,
                        import_date=inventory_import.import_date,
                        branch_name=inventory_import.branch.branch_name,
                    )
                )
                total_import += import_quantity

        return ImportReportResponse(
            items=import_items,
            product_filter=product_name,
            branch_filter=branch_name,
            total_import=total_import,
        )

    async def get_export_report(
        self, request: ExportReportRequest
    ) -> ExportReportResponse:
        """
        Lấy báo cáo xuất kho theo mặt hàng
        """

        # Lấy tên mặt hàng
        product_query = select(Product.product_name).where(
            Product.id == request.product_id
        )
        product_result = await self.db.execute(product_query)
        product_name = product_result.scalar_one()

        # Lấy tên chi nhánh nếu có
        branch_name = None
        if request.branch_id:
            branch_query = select(Branch.branch_name).where(
                Branch.id == request.branch_id
            )
            branch_result = await self.db.execute(branch_query)
            branch_name = branch_result.scalar_one()

        # Query để lấy dữ liệu xuất kho với eager loading - lấy theo InventoryExport
        query = (
            select(InventoryExport)
            .options(
                selectinload(InventoryExport.vehicle),
                selectinload(InventoryExport.branch),
                selectinload(InventoryExport.export_details).selectinload(
                    ExportDetail.product
                ),
            )
            .where(
                and_(
                    InventoryExport.export_date
                    >= datetime.combine(request.start_date, datetime.min.time()),
                    InventoryExport.export_date
                    <= datetime.combine(request.end_date, datetime.max.time()),
                )
            )
        )

        # Thêm filter theo chi nhánh nếu có
        if request.branch_id:
            query = query.where(InventoryExport.branch_id == request.branch_id)

        query = query.order_by(InventoryExport.export_date.desc())

        result = await self.db.execute(query)
        inventory_exports = result.scalars().all()

        # Tạo danh sách items
        export_items = []
        total_export = 0.0

        for inventory_export in inventory_exports:
            # Tìm ExportDetail cho product_id này
            product_export_details = [
                detail
                for detail in inventory_export.export_details
                if detail.product_id == request.product_id
                and detail.quantity_actual
                and detail.quantity_actual > 0
            ]

            if product_export_details:
                # Tính tổng quantity cho product này trong lệnh xuất này
                export_quantity = sum(
                    float(detail.quantity_actual) for detail in product_export_details
                )

                export_items.append(
                    ExportReportItem(
                        product_name=product_name,
                        date=inventory_export.export_date,
                        export_quantity=export_quantity,
                        vehicle_plate=inventory_export.vehicle.license_plate,
                        export_code=inventory_export.export_code,
                        export_date=inventory_export.export_date,
                        branch_name=inventory_export.branch.branch_name,
                    )
                )
                total_export += export_quantity

        return ExportReportResponse(
            items=export_items,
            product_filter=product_name,
            branch_filter=branch_name,
            total_export=total_export,
        )

    async def get_overview_report(self) -> OverviewReportResponse:
        """
        Lấy báo cáo tổng quan
        """

        now = datetime.now()

        # Lấy tổng số mặt hàng
        total_product = await self.db.execute(select(func.count(Product.id).filter()))
        total_product = total_product.scalar_one()

        # Lấy tổng số tank
        total_tank = await self.db.execute(select(func.count(Tank.id)))
        total_tank = total_tank.scalar_one()

        # Lấy tổng số khách hàng
        total_customer = await self.db.execute(select(func.count(Customer.id)))
        total_customer = total_customer.scalar_one()

        # Lấy tổng số nhà cung cấp
        total_supplier = await self.db.execute(select(func.count(Supplier.id)))
        total_supplier = total_supplier.scalar_one()

        # Lấy tổng số phương tiện
        total_vehicle = await self.db.execute(select(func.count(Vehicle.id)))
        total_vehicle = total_vehicle.scalar_one()

        # Lấy tổng số thẻ magnetic
        total_magnetic_card = await self.db.execute(select(func.count(MagneticCard.id)))
        total_magnetic_card = total_magnetic_card.scalar_one()

        # Lấy tổng số phiếu nhập trong tháng hiện tại
        total_import_orders = await self.db.execute(
            select(func.count(InventoryImport.id)).where(
                extract("year", InventoryImport.import_date) == now.year,
                extract("month", InventoryImport.import_date) == now.month,
            )
        )
        total_import_orders = total_import_orders.scalar_one()

        # Lấy tổng số phiếu xuất trong tháng hiện tại
        total_export_orders = await self.db.execute(
            select(func.count(InventoryExport.id)).where(
                extract("year", InventoryExport.export_date) == now.year,
                extract("month", InventoryExport.export_date) == now.month,
            )
        )
        total_export_orders = total_export_orders.scalar_one()

        # Lấy tổng số lượng nhập (lít) trong tháng hiện tại
        total_import_quantity_result = await self.db.execute(
            select(func.coalesce(func.sum(ImportDetail.ltt), 0))
            .join(
                InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
            )
            .where(
                ImportDetail.ltt.isnot(None),
                extract("year", InventoryImport.import_date) == now.year,
                extract("month", InventoryImport.import_date) == now.month,
            )
        )
        total_import_quantity = float(total_import_quantity_result.scalar_one())

        # Lấy tổng số lượng xuất (lít) trong tháng hiện tại
        total_export_quantity_result = await self.db.execute(
            select(func.coalesce(func.sum(ExportDetail.quantity_actual), 0))
            .join(
                InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
            )
            .where(
                ExportDetail.quantity_actual.isnot(None),
                extract("year", InventoryExport.export_date) == now.year,
                extract("month", InventoryExport.export_date) == now.month,
            )
        )
        total_export_quantity = float(total_export_quantity_result.scalar_one())

        # Tính tồn kho hiện tại từ DailyInventoryBalance (lấy closing_balance của ngày gần nhất)
        latest_balance_query = select(
            func.coalesce(func.sum(DailyInventoryBalance.closing_balance), 0)
        ).where(
            DailyInventoryBalance.balance_date
            == select(func.max(DailyInventoryBalance.balance_date))
            .where(DailyInventoryBalance.balance_date.isnot(None))
            .scalar_subquery()
        )
        total_inventory_result = await self.db.execute(latest_balance_query)
        total_inventory = float(total_inventory_result.scalar_one())

        return OverviewReportResponse(
            total_product=total_product,
            total_tank=total_tank,
            total_customer=total_customer,
            total_supplier=total_supplier,
            total_vehicle=total_vehicle,
            total_magnetic_card=total_magnetic_card,
            total_import_orders=total_import_orders,
            total_export_orders=total_export_orders,
            total_import_quantity=total_import_quantity,
            total_export_quantity=total_export_quantity,
            total_inventory=total_inventory,
        )

    async def get_weekly_stats(self) -> WeeklyStatsResponse:
        """
        Lấy thống kê nhập/xuất kho trong 7 ngày gần nhất theo sản phẩm
        """

        # Tính 7 ngày gần nhất
        end_date = date.today()
        start_date = end_date - timedelta(days=6)

        # Tạo danh sách 7 ngày
        date_list = []
        current_date = start_date
        while current_date <= end_date:
            date_list.append(current_date)
            current_date += timedelta(days=1)

        # Lấy tất cả sản phẩm
        products_query = select(Product.id, Product.product_name, Product.color)
        products_result = await self.db.execute(products_query)
        all_products = {
            row.id: {"name": row.product_name, "color": row.color or "#1976d2"}
            for row in products_result
        }

        # Lấy tổng nhập theo sản phẩm và ngày
        import_query = (
            select(
                ImportDetail.product_id,
                func.date(InventoryImport.import_date).label("date"),
                func.coalesce(func.sum(ImportDetail.ltt), 0).label("total_import"),
            )
            .join(
                InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
            )
            .where(
                and_(
                    func.date(InventoryImport.import_date) >= start_date,
                    func.date(InventoryImport.import_date) <= end_date,
                    ImportDetail.ltt.isnot(None),
                )
            )
            .group_by(ImportDetail.product_id, func.date(InventoryImport.import_date))
        )

        import_result = await self.db.execute(import_query)
        import_data = {}
        for row in import_result:
            key = (row.product_id, row.date)
            import_data[key] = float(row.total_import)

        # Lấy tổng xuất theo sản phẩm và ngày
        export_query = (
            select(
                ExportDetail.product_id,
                func.date(InventoryExport.export_date).label("date"),
                func.coalesce(func.sum(ExportDetail.quantity_actual), 0).label(
                    "total_export"
                ),
            )
            .join(
                InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
            )
            .where(
                and_(
                    func.date(InventoryExport.export_date) >= start_date,
                    func.date(InventoryExport.export_date) <= end_date,
                    ExportDetail.quantity_actual.isnot(None),
                )
            )
            .group_by(ExportDetail.product_id, func.date(InventoryExport.export_date))
        )

        export_result = await self.db.execute(export_query)
        export_data = {}
        for row in export_result:
            key = (row.product_id, row.date)
            export_data[key] = float(row.total_export)

        # Tạo danh sách thống kê theo sản phẩm và ngày - đảm bảo có đủ 7 ngày
        stats_items = []

        for product_id, product_info in all_products.items():
            # Tạo record cho tất cả 7 ngày
            for current_date in date_list:
                import_qty = import_data.get((product_id, current_date), 0.0)
                export_qty = export_data.get((product_id, current_date), 0.0)

                stats_items.append(
                    ProductDailyStatsItem(
                        product_id=product_id,
                        product_name=product_info["name"],
                        product_color=product_info["color"],
                        date=current_date,
                        import_quantity=import_qty,
                        export_quantity=export_qty,
                    )
                )

        return WeeklyStatsResponse(data=stats_items)

    async def get_stats_by_time_range_grouped(
        self, time_range: str
    ) -> WeeklyStatsResponse:
        """
        Lấy thống kê nhập/xuất kho theo khoảng thời gian với nhóm dữ liệu
        """

        # Tính ngày bắt đầu và kết thúc dựa trên time_range
        end_date = date.today()

        if time_range == "1_week":
            start_date = end_date - timedelta(days=6)
            group_by = "day"
        elif time_range == "1_month":
            # 1 tháng trước - tính chính xác
            if end_date.month == 1:
                start_date = end_date.replace(year=end_date.year - 1, month=12, day=1)
            else:
                start_date = end_date.replace(month=end_date.month - 1, day=1)
            group_by = "day"
        elif time_range == "3_months":
            # 3 tháng trước - tính chính xác
            if end_date.month <= 3:
                start_date = end_date.replace(
                    year=end_date.year - 1, month=end_date.month + 9, day=1
                )
            else:
                start_date = end_date.replace(month=end_date.month - 3, day=1)
            group_by = "week"
        elif time_range == "6_months":
            # 6 tháng trước - tính chính xác
            if end_date.month <= 6:
                start_date = end_date.replace(
                    year=end_date.year - 1, month=end_date.month + 6, day=1
                )
            else:
                start_date = end_date.replace(month=end_date.month - 6, day=1)
            group_by = "month"
        elif time_range == "1_year":
            # 1 năm trước - tính chính xác
            start_date = end_date.replace(year=end_date.year - 1, month=1, day=1)
            group_by = "month"
        elif time_range == "3_years":
            # 3 năm trước - tính chính xác
            start_date = end_date.replace(year=end_date.year - 3, month=1, day=1)
            group_by = "quarter"
        else:
            # Mặc định là 1 tuần
            start_date = end_date - timedelta(days=6)
            group_by = "day"

        # Lấy tất cả sản phẩm
        products_query = select(Product.id, Product.product_name, Product.color)
        products_result = await self.db.execute(products_query)
        all_products = {
            row.id: {"name": row.product_name, "color": row.color or "#1976d2"}
            for row in products_result
        }

        # Tạo danh sách ngày/tuần/tháng trong khoảng thời gian
        if group_by == "day":
            date_list = []
            current_date = start_date
            while current_date <= end_date:
                date_list.append(current_date)
                current_date += timedelta(days=1)
        elif group_by == "week":
            date_list = []
            # Bắt đầu từ đầu tuần của start_date
            current_date = start_date - timedelta(days=start_date.weekday())
            while current_date <= end_date:
                date_list.append(current_date)
                current_date += timedelta(days=7)
        elif group_by == "month":
            date_list = []
            # Bắt đầu từ đầu tháng của start_date
            current_date = start_date.replace(day=1)
            while current_date <= end_date:
                date_list.append(current_date)
                # Chuyển sang tháng tiếp theo
                if current_date.month == 12:
                    current_date = current_date.replace(
                        year=current_date.year + 1, month=1
                    )
                else:
                    current_date = current_date.replace(month=current_date.month + 1)
        elif group_by == "quarter":
            date_list = []
            # Bắt đầu từ đầu quý của start_date
            quarter_start_month = ((start_date.month - 1) // 3) * 3 + 1
            current_date = start_date.replace(month=quarter_start_month, day=1)
            while current_date <= end_date:
                date_list.append(current_date)
                # Chuyển sang quý tiếp theo
                if current_date.month == 10:  # Q4 -> Q1 năm sau
                    current_date = current_date.replace(
                        year=current_date.year + 1, month=1
                    )
                else:
                    current_date = current_date.replace(month=current_date.month + 3)

        # Lấy tổng nhập theo sản phẩm và ngày/tuần/tháng
        if group_by == "day":
            date_expr = func.date(InventoryImport.import_date)
        elif group_by == "week":
            # Nhóm theo tuần (bắt đầu từ thứ 2)
            date_expr = func.date(func.date_trunc("week", InventoryImport.import_date))
        elif group_by == "month":
            # Nhóm theo tháng
            date_expr = func.date(func.date_trunc("month", InventoryImport.import_date))
        elif group_by == "quarter":
            # Nhóm theo quý
            date_expr = func.date(
                func.date_trunc("quarter", InventoryImport.import_date)
            )

        import_query = (
            select(
                ImportDetail.product_id,
                date_expr.label("date"),
                func.coalesce(func.sum(ImportDetail.ltt), 0).label("total_import"),
            )
            .join(
                InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
            )
            .where(
                and_(
                    func.date(InventoryImport.import_date) >= start_date,
                    func.date(InventoryImport.import_date) <= end_date,
                    ImportDetail.ltt.isnot(None),
                )
            )
            .group_by(ImportDetail.product_id, date_expr)
        )

        import_result = await self.db.execute(import_query)
        import_data = {}
        for row in import_result:
            key = (row.product_id, row.date)
            import_data[key] = float(row.total_import)

        # Lấy tổng xuất theo sản phẩm và ngày/tuần/tháng
        if group_by == "day":
            export_date_expr = func.date(InventoryExport.export_date)
        elif group_by == "week":
            # Nhóm theo tuần (bắt đầu từ thứ 2)
            export_date_expr = func.date(
                func.date_trunc("week", InventoryExport.export_date)
            )
        elif group_by == "month":
            # Nhóm theo tháng
            export_date_expr = func.date(
                func.date_trunc("month", InventoryExport.export_date)
            )
        elif group_by == "quarter":
            # Nhóm theo quý
            export_date_expr = func.date(
                func.date_trunc("quarter", InventoryExport.export_date)
            )

        export_query = (
            select(
                ExportDetail.product_id,
                export_date_expr.label("date"),
                func.coalesce(func.sum(ExportDetail.quantity_actual), 0).label(
                    "total_export"
                ),
            )
            .join(
                InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
            )
            .where(
                and_(
                    func.date(InventoryExport.export_date) >= start_date,
                    func.date(InventoryExport.export_date) <= end_date,
                    ExportDetail.quantity_actual.isnot(None),
                )
            )
            .group_by(ExportDetail.product_id, export_date_expr)
        )

        export_result = await self.db.execute(export_query)
        export_data = {}
        for row in export_result:
            key = (row.product_id, row.date)
            export_data[key] = float(row.total_export)

        # Tạo danh sách thống kê theo sản phẩm và ngày/tuần/tháng
        stats_items = []

        for product_id, product_info in all_products.items():
            # Tạo record cho tất cả ngày/tuần/tháng trong khoảng thời gian
            for current_date in date_list:
                import_qty = import_data.get((product_id, current_date), 0.0)
                export_qty = export_data.get((product_id, current_date), 0.0)

                stats_items.append(
                    ProductDailyStatsItem(
                        product_id=product_id,
                        product_name=product_info["name"],
                        product_color=product_info["color"],
                        date=current_date,
                        import_quantity=import_qty,
                        export_quantity=export_qty,
                    )
                )

        return WeeklyStatsResponse(data=stats_items)
