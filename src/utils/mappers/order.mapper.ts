import type {
  ApiOrder,
  ApiOrderItem,
  ApiOrderStatus,
  ApiSubOrder,
  ApiSubOrderStatus,
  Order,
  OrderItem,
  OrderStatus,
  ShipmentStatus,
  SubOrder,
} from '@/types/order.type';

const mapOrderStatus = (status: ApiOrderStatus): OrderStatus =>
  status === 'paid' ? 'paid' : status;

const SUB_ORDER_TO_SHIPMENT: Record<ApiSubOrderStatus, ShipmentStatus> = {
  pending_payment: 'pending',
  paid: 'pending',
  shipped: 'in_transit',
  delivered: 'delivered',
  return_requested: 'return_requested',
  returned: 'returned',
  cancelled: 'cancelled',
};

const mapItem = (item: ApiOrderItem): OrderItem => ({
  id: item.id,
  productId: item.variant.product?.id ?? '',
  variantId: item.variant.id,
  name: item.variant.product?.name ?? 'Producto',
  imageUrl: item.variant.images?.[0]?.url ?? item.variant.product?.images?.[0]?.url,
  sku: item.variant.sku,
  quantity: item.quantity,
  unitPrice: item.unitPrice,
  attributes: item.variant.values,
});

const mapSubOrder = (subOrder: ApiSubOrder): SubOrder => ({
  id: subOrder.id,
  providerId: subOrder.providerId ?? '-',
  shippingCost: subOrder.shippingCost,
  shipmentStatus: SUB_ORDER_TO_SHIPMENT[subOrder.status],
  rawStatus: subOrder.status,
  tracking: subOrder.tracking ?? null,
  // Mock de URL de OCA si existe tracking
  trackingUrl: subOrder.tracking
    ? `https://www.oca.com.ar/DoorToDoor/Tracking/?number=${subOrder.tracking}`
    : undefined,
  items: (subOrder.items ?? []).map(mapItem),
});

function computeDeliveredAt(apiOrder: ApiOrder): string | null {
  if (apiOrder.deliveredAt) return apiOrder.deliveredAt;
  if (apiOrder.status !== 'delivered') return null;

  const subOrderDates = apiOrder.subOrders
    .map((s) => s.updatedAt)
    .filter((d): d is string => typeof d === 'string' && d.length > 0)
    .sort();

  return (
    subOrderDates[subOrderDates.length - 1] ??
    apiOrder.updatedAt ??
    apiOrder.createdAt
  );
}

export const mapApiOrderToOrder = (apiOrder: ApiOrder): Order => ({
  id: apiOrder.id,
  orderNumber: apiOrder.id.slice(0, 8),
  createdAt: apiOrder.createdAt,
  updatedAt: apiOrder.updatedAt,
  deliveredAt: computeDeliveredAt(apiOrder),
  storeName: apiOrder.customerName,
  customerName: apiOrder.customerName,
  customerEmail: apiOrder.customerEmail,
  customerAddress: apiOrder.customerAddress,
  customerCp: apiOrder.customerCp,
  customerLocalidad: apiOrder.customerLocalidad,
  customerProvincia: apiOrder.customerProvincia,
  status: mapOrderStatus(apiOrder.status),
  total: apiOrder.total,
  channel: apiOrder.channel,
  subOrders: apiOrder.subOrders.map(mapSubOrder),
});

export const mapApiOrdersToOrders = (apiOrders: ApiOrder[]): Order[] =>
  apiOrders.map(mapApiOrderToOrder);