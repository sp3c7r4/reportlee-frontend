import { api } from "./api.ts";
import type { Role } from "./me.ts";

/**
 * Materials, suppliers, stock, delivery notes and purchase orders, all under `/workspaces/:wsId`.
 * Quantities only: nothing here knows a price. Quantities travel as strings with up to three decimals.
 * Which action a person is offered comes from the server (`actions` on an order); these helpers
 * only shape what the screen shows.
 */

export type Material = {
  id: string;
  name: string;
  unit: string;
  sku: string | null;
  archived: boolean;
};
export type Supplier = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  archived: boolean;
};
export type StockRow = {
  materialId: string;
  name: string;
  unit: string;
  spaceId: string | null;
  onHand: string;
  negative: boolean;
};
export type Line = { materialId: string; quantity: string };
export type DeliveryStatus = "draft" | "received" | "disputed";
export type OrderStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "sent"
  | "received"
  | "cancelled";

export type Delivery = {
  id: string;
  spaceId: string;
  spaceName: string;
  supplierId: string;
  supplierName: string;
  orderId: string | null;
  orderNumber: number | null;
  ref: string | null;
  status: DeliveryStatus;
  lines: { materialId: string; name: string; unit: string; quantity: string }[];
  photoCount: number;
  note: string | null;
  disputeReason: string | null;
  receivedAt: string | null;
  createdAt: string;
};
export type Order = {
  id: string;
  number: string;
  spaceId: string;
  spaceName: string;
  supplierId: string;
  supplierName: string;
  status: OrderStatus;
  note: string | null;
  reason: string | null;
  requestedBy: string;
  approvedBy: string | null;
  approvedAt: string | null;
  sentBy: string | null;
  sentAt: string | null;
  createdAt: string;
  lines: {
    materialId: string;
    name: string;
    unit: string;
    quantity: string;
    received: string;
  }[];
  actions: string[];
};
export type Page<T> = { items: T[]; nextCursor: string | null };

export const canManage = (role: Role): boolean =>
  role === "head" || role === "admin";

/** Why a typed quantity cannot be sent, or null. Matches the server: above 0, 3 decimals, 7 digits. */
export function quantityProblem(text: string, signed = false): string | null {
  const v = text.trim();
  const re = signed ? /^-?\d{1,7}(\.\d{1,3})?$/ : /^\d{1,7}(\.\d{1,3})?$/;
  if (!re.test(v) || Number(v) === 0 || (!signed && Number(v) < 0))
    return signed
      ? "Enter a quantity that is not 0, with up to 3 decimals."
      : "Enter a quantity above 0, with up to 3 decimals.";
  return null;
}

/** "10.000" becomes "10", "2.500" becomes "2.5". Display only. */
export const showQty = (q: string): string =>
  q.includes(".") ? q.replace(/\.?0+$/, "") : q;

const ORDER_STATUS: Record<OrderStatus, string> = {
  draft: "Draft",
  submitted: "Waiting for approval",
  approved: "Approved",
  sent: "Sent to supplier",
  received: "Received",
  cancelled: "Cancelled",
};
export const orderStatusLabel = (s: OrderStatus): string => ORDER_STATUS[s];
export const deliveryStatusLabel = (s: DeliveryStatus): string =>
  s === "draft"
    ? "Not yet received"
    : s === "received"
      ? "Received"
      : "Disputed";

/** Buttons for an order, in the order they read. An action the server did not list is never shown. */
export const ORDER_ACTIONS: { key: string; label: string }[] = [
  { key: "submit", label: "Submit for approval" },
  { key: "approve", label: "Approve" },
  { key: "send", label: "Send to supplier" },
  { key: "return", label: "Send back" },
  { key: "cancel", label: "Cancel order" },
];
export const orderActionsFor = (o: Pick<Order, "actions">) =>
  ORDER_ACTIONS.filter((a) => o.actions.includes(a.key));
/** Return and cancel need a reason. */
export const needsReason = (key: string): boolean =>
  key === "return" || key === "cancel";

export const createStockApi = (client: typeof api) => {
  const b = (ws: string) => `/workspaces/${ws}`;
  return {
    materials: (ws: string) => client.get<Material[]>(`${b(ws)}/materials`),
    addMaterial: (
      ws: string,
      body: { name: string; unit: string; sku?: string },
    ) => client.post<Material>(`${b(ws)}/materials`, body),
    archiveMaterial: (ws: string, id: string) =>
      client.post<Material>(`${b(ws)}/materials/${id}/archive`, {}),
    suppliers: (ws: string) => client.get<Supplier[]>(`${b(ws)}/suppliers`),
    addSupplier: (
      ws: string,
      body: { name: string; email?: string; phone?: string },
    ) => client.post<Supplier>(`${b(ws)}/suppliers`, body),
    stock: (ws: string, spaceId?: string) =>
      client.get<StockRow[]>(
        `${b(ws)}/stock${spaceId ? `?spaceId=${spaceId}` : ""}`,
      ),
    use: (
      ws: string,
      body: {
        spaceId?: string;
        materialId: string;
        quantity: string;
        note?: string;
      },
    ) =>
      client.post<{ onHand: string; negative: boolean }>(
        `${b(ws)}/stock/use`,
        body,
      ),
    adjust: (
      ws: string,
      body: {
        spaceId?: string;
        materialId: string;
        quantity: string;
        reason: string;
      },
    ) =>
      client.post<{ onHand: string; negative: boolean }>(
        `${b(ws)}/stock/adjust`,
        body,
      ),

    deliveries: (ws: string, cursor?: string) =>
      client.get<Page<Delivery>>(
        `${b(ws)}/deliveries${cursor ? `?cursor=${cursor}` : ""}`,
      ),
    delivery: (ws: string, id: string) =>
      client.get<Delivery>(`${b(ws)}/deliveries/${id}`),
    addDelivery: (
      ws: string,
      body: {
        spaceId?: string;
        supplierId: string;
        ref?: string;
        orderId?: string;
        lines: Line[];
        photoKeys: string[];
        note?: string;
      },
    ) => client.post<Delivery>(`${b(ws)}/deliveries`, body),
    receive: (ws: string, id: string) =>
      client.post<Delivery>(`${b(ws)}/deliveries/${id}/receive`, {}),
    dispute: (ws: string, id: string, reason: string) =>
      client.post<Delivery>(`${b(ws)}/deliveries/${id}/dispute`, { reason }),
    deliveryPresign: (ws: string, file: { type: string; size: number }) =>
      client.post<{ uploadUrl: string; key: string }>(
        `${b(ws)}/deliveries/photo/presign`,
        {
          contentType: file.type,
          size: file.size,
        },
      ),
    emailDelivery: (ws: string, id: string, to: string) =>
      client.post<{ queued: true }>(`${b(ws)}/deliveries/${id}/email`, { to }),

    orders: (ws: string, cursor?: string) =>
      client.get<Page<Order>>(
        `${b(ws)}/orders${cursor ? `?cursor=${cursor}` : ""}`,
      ),
    order: (ws: string, id: string) =>
      client.get<Order>(`${b(ws)}/orders/${id}`),
    addOrder: (
      ws: string,
      body: {
        spaceId?: string;
        supplierId: string;
        lines: Line[];
        note?: string;
      },
    ) => client.post<Order>(`${b(ws)}/orders`, body),
    act: (ws: string, id: string, key: string, reason?: string) =>
      client.post<Order & { emailQueued?: boolean }>(
        `${b(ws)}/orders/${id}/${key}`,
        reason === undefined ? {} : { reason },
      ),
    emailOrder: (ws: string, id: string, to: string) =>
      client.post<{ queued: true }>(`${b(ws)}/orders/${id}/email`, { to }),
  };
};
export const stockApi = createStockApi(api);
