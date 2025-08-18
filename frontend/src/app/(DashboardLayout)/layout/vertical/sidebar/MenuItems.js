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
} from "@tabler/icons-react";

const Menuitems = [
  {
    navlabel: true,
    subheader: "Home",
  },

  {
    id: uniqueId(),
    title: "Modern",
    icon: IconAperture,
    href: "/",
    chipColor: "secondary",
  },
  {
    navlabel: true,
    subheader: "Apps",
  },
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
    title: "Pumps",
    icon: IconChargingPile,
    chipColor: "secondary",
    href: "/apps/pumps",
    permission: "pump.view",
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
  {
    navlabel: true,
    subheader: "Systems",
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
