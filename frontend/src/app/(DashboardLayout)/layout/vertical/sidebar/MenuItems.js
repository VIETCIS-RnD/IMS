import { uniqueId } from "lodash";

import {
  IconUserCircle,
  IconPackage,
  IconAperture,
  IconFileCheck,
  IconHome,
  IconBuilding,
  IconUsers,
  IconTruck,
  IconCreditCard,
  IconClock,
  IconDeviceUsb,
  IconChargingPile,
  IconOld,
  IconFileExport,
  IconFileImport,
  IconApps,
  IconReport

} from "@tabler/icons-react";

const Menuitems = [
  {
    navlabel: true,
    subheader: "Báo cáo",
  },
  {
    id: uniqueId(),
    title: "Tổng quan",
    icon: IconAperture,
    href: "/",
    chipColor: "secondary",
    permission: "report.view_overview",
  },
  {
    id: uniqueId(),
    title: "Báo cáo nhập kho",
    icon: IconReport,
    href: "/overviews/import-report",
    chipColor: "secondary",
    permission: "report.view_import",
  },
  {
    id: uniqueId(),
    title: "Báo cáo xuất kho",
    icon: IconReport,
    href: "/overviews/export-report",
    chipColor: "secondary",
    permission: "report.view_export",
  },
  {
    id: uniqueId(),
    title: "Báo cáo xuất nhập tồn",
    icon: IconReport,
    href: "/overviews/inventory-report",
    chipColor: "secondary",
    permission: "report.view_inventory",
  },
  {
    navlabel: true,
    subheader: "Ứng dụng",
  },
  {
    id: uniqueId(),
    title: "Quản lý chung",
    icon: IconApps,
    chipColor: "secondary",
    children: [
      {
        id: uniqueId(),
        title: "Branches",
        icon: IconBuilding,
        chipColor: "secondary",
        href: "/apps/branches",
        permission: "branch.view",
      },
      {
        id: uniqueId(),
        title: "Suppliers",
        icon: IconOld,
        chipColor: "secondary",
        href: "/apps/suppliers",
        permission: "supplier.view",
      },
      {
        id: uniqueId(),
        title: "Customers",
        icon: IconUsers,
        chipColor: "secondary",
        href: "/apps/customers",
        permission: "customer.view",
      },
      {
        id: uniqueId(),
        title: "Products",
        icon: IconPackage,
        chipColor: "secondary",
        href: "/apps/products",
        permission: "product.view",
      },
      {
        id: uniqueId(),
        title: "Tanks",
        icon: IconDeviceUsb,
        chipColor: "secondary",
        href: "/apps/tanks",
        permission: "tank.view",
      },
      {
        id: uniqueId(),
        title: "Arms",
        icon: IconChargingPile,
        chipColor: "secondary",
        href: "/apps/arms",
        permission: "arm.view",
      },
      {
        id: uniqueId(),
        title: "Vehicles",
        icon: IconTruck,
        chipColor: "secondary",
        href: "/apps/vehicles",
        permission: "vehicle.view",
      },
      {
        id: uniqueId(),
        title: "MagneticCards",
        icon: IconCreditCard,
        chipColor: "secondary",
        href: "/apps/magnetic-cards",
        permission: "magnetic_card.view",
      },
    ],
  },

  // {
  //   navlabel: true,
  //   subheader: "Lệnh nhập, xuất kho",
  // },
  {
    id: uniqueId(),
    title: "Lệnh nhập, xuất kho",
    icon: IconFileImport,
    chipColor: "secondary",
    children: [
      {
        id: uniqueId(),
        title: "WorkShifts",
        icon: IconClock,
        chipColor: "secondary",
        href: "/work-shifts",
        permission: "work_shift.view",
      },
      {
        id: uniqueId(),
        title: "Nhập kho",
        icon: IconFileImport,
        chipColor: "secondary",
        href: "/inventories/inventory-imports",
        permission: "inventory_import.view",
      },
      {
        id: uniqueId(),
        title: "Xuất kho",
        icon: IconFileExport,
        chipColor: "secondary",
        href: "/inventories/inventory-exports",
        permission: "inventory_export.view",
      },
    ]
  },
  {
    id: uniqueId(),
    title: "Tồn kho ban đầu",
    icon: IconReport,
    chipColor: "secondary",
    href: "/inventories/initial-inventory",
    permission: "beginning_inventory.view",
  },
  {
    navlabel: true,
    subheader: "Hệ thống",
  },
  {
    id: uniqueId(),
    title: "UserManagement",
    icon: IconUserCircle,
    chipColor: "secondary",
    href: "/systems/user-management",
    permission: "user.view",
  },
  {
    id: uniqueId(),
    title: "RoleManagement",
    icon: IconPackage, // Changed to IconPackage for roles
    chipColor: "secondary",
    href: "/systems/role-management",
    permission: "role.view",
  },
  {
    id: uniqueId(),
    title: "TenantManagement",
    icon: IconHome, // Changed to IconPackage for roles
    chipColor: "secondary",
    href: "/systems/tenant-management",
    permission: "tenant.view",
  },
  {
    id: uniqueId(),
    title: "AuditLog",
    icon: IconFileCheck,
    chipColor: "secondary",
    href: "/systems/audit-log",
    permission: "audit_log.view",
  },

];

export default Menuitems;
