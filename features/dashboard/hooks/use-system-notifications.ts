"use client";

import { useCallback, useMemo, useState } from "react";
import { useShellBadges } from "@/features/dashboard/context/shell-badges-context";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { LOW_STOCK_THRESHOLD } from "@/shared/config/app.config";

export interface SystemNotification {
  id: string;
  type: "order" | "service" | "stock" | "info";
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: Date;
  priority: "low" | "medium" | "high";
}

export const NOTIFICATION_CONFIG = {
  STOCK: { LOW_THRESHOLD: LOW_STOCK_THRESHOLD },
  NOTIFICATIONS: { HIGH_PRIORITY_THRESHOLD: 5 },
  ROUTES: { ORDERS: "/dashboard/orders", PRODUCTS: "/dashboard/products" },
  STATUS: { PENDING: "PENDING" },
} as const;

export const NOTIFICATION_TYPES = {
  ORDER: "order",
  SERVICE: "service",
  STOCK: "stock",
  INFO: "info",
} as const;

export const PRIORITY_LEVELS = {
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
} as const;

const PRIORITY_ORDER: Record<"high" | "medium" | "low", number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const createNotification = (
  id: string,
  type: SystemNotification["type"],
  count: number,
  singular: string,
  plural: string,
  link: string,
  priority: SystemNotification["priority"],
): SystemNotification => ({
  id,
  type,
  title: `${count} ${count === 1 ? singular : plural}`,
  message: `Tienes ${count} ${
    count === 1 ? singular : plural
  } que requieren atención`,
  link,
  read: false,
  createdAt: new Date(),
  priority,
});

export function useSystemNotifications() {
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const canAccessOrders = canAccess(user?.role, "orders");
  const canAccessProducts = canAccess(user?.role, "products");

  const {
    pendingProductOrders,
    pendingServiceOrders,
    lowStockCount,
    outOfStockCount,
  } = useShellBadges();

  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());

  const baseNotifications = useMemo(() => {
    const newNotifications: SystemNotification[] = [];

    if (canAccessOrders && pendingProductOrders > 0) {
      newNotifications.push(
        createNotification(
          "pending-orders",
          NOTIFICATION_TYPES.ORDER,
          pendingProductOrders,
          "orden pendiente",
          "órdenes pendientes",
          `${NOTIFICATION_CONFIG.ROUTES.ORDERS}?status=PENDING`,
          pendingProductOrders >
            NOTIFICATION_CONFIG.NOTIFICATIONS.HIGH_PRIORITY_THRESHOLD
            ? PRIORITY_LEVELS.HIGH
            : PRIORITY_LEVELS.MEDIUM,
        ),
      );
    }

    if (canAccessOrders && pendingServiceOrders > 0) {
      newNotifications.push(
        createNotification(
          "pending-services",
          NOTIFICATION_TYPES.SERVICE,
          pendingServiceOrders,
          "solicitud pendiente",
          "solicitudes pendientes",
          `${NOTIFICATION_CONFIG.ROUTES.ORDERS}?status=PENDING`,
          pendingServiceOrders >
            NOTIFICATION_CONFIG.NOTIFICATIONS.HIGH_PRIORITY_THRESHOLD
            ? PRIORITY_LEVELS.HIGH
            : PRIORITY_LEVELS.MEDIUM,
        ),
      );
    }

    if (canAccessProducts && lowStockCount > 0) {
      newNotifications.push(
        createNotification(
          "low-stock",
          NOTIFICATION_TYPES.STOCK,
          lowStockCount,
          "producto con stock bajo",
          "productos con stock bajo",
          NOTIFICATION_CONFIG.ROUTES.PRODUCTS,
          lowStockCount >
            NOTIFICATION_CONFIG.NOTIFICATIONS.HIGH_PRIORITY_THRESHOLD
            ? PRIORITY_LEVELS.HIGH
            : PRIORITY_LEVELS.MEDIUM,
        ),
      );
    }

    if (canAccessProducts && outOfStockCount > 0) {
      newNotifications.push(
        createNotification(
          "out-of-stock",
          NOTIFICATION_TYPES.STOCK,
          outOfStockCount,
          "producto sin stock",
          "productos sin stock",
          NOTIFICATION_CONFIG.ROUTES.PRODUCTS,
          PRIORITY_LEVELS.HIGH,
        ),
      );
    }

    newNotifications.sort((a, b) => {
      if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority]) {
        return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
      }
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    return newNotifications;
  }, [
    canAccessOrders,
    canAccessProducts,
    pendingProductOrders,
    pendingServiceOrders,
    lowStockCount,
    outOfStockCount,
  ]);

  const notifications = useMemo(() => {
    return baseNotifications
      .filter((n) => !removedIds.has(n.id))
      .map((n) => ({
        ...n,
        read: readIds.has(n.id),
      }));
  }, [baseNotifications, readIds, removedIds]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => new Set(prev).add(id));
  }, []);

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const newSet = new Set(prev);
      baseNotifications.forEach((n) => {
        newSet.add(n.id);
      });
      return newSet;
    });
  }, [baseNotifications]);

  const removeNotification = useCallback((id: string) => {
    setRemovedIds((prev) => new Set(prev).add(id));
  }, []);

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
  };
}
