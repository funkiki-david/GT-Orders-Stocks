export type InventoryItem = {
  sku: string;
  name: string;
  category: string;
  qty: number;
  palletLocation?: string;
};

export type Customer = {
  id?: string;
  name: string;
  orders: number;
  total: number;
  payment: string;
  salesRep: string;
  lastOrder: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  billingAddress?: string;
  shippingAddress?: string;
  paymentTerm?: string;
  notes?: string;
};

export type CustomerAccountProfile = {
  id?: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  billingAddress?: string;
  shippingAddress?: string;
  paymentTerm?: string;
  salesRep?: string;
  notes?: string;
};

export type SalesOrderLineItem = {
  id?: string;
  sku: string;
  description: string;
  width: string;
  length: string;
  category: string;
  qty: number;
  unitPrice: number;
  total: number;
};

export type FulfillmentStatus = 'Open' | 'Shipped' | 'Billed Closed' | 'Cancelled';
export type PaymentStatus = 'Unpaid' | 'Paid' | 'No Charge';
export type CancelReason = 'Customer Cancelled' | 'Out of Stock' | 'Wrong Order' | 'Other' | '';

export type SalesOrder = {
  id?: string;
  invoice: string;
  date: string;
  shipDate: string;
  customer: string;
  po: string;
  payment: string;
  shipMethod: string;
  shipCost: string;
  salesRep: string;
  items: SalesOrderLineItem[];
  totalQty: number;
  subtotal: number;
  fulfillmentStatus?: FulfillmentStatus;
  paymentStatus?: PaymentStatus;
  cancelReason?: CancelReason;
  statusNotes?: string;
};

export type ShipmentStatus = 'Ready to Ship' | 'Shipped' | 'Cancelled' | 'Closed';

export type ShipmentLineItem = {
  sku: string;
  description: string;
  qty: number;
  category: string;
};

export type ShipmentRecord = {
  id: string;
  shipmentNumber: string;
  sourceSalesOrder: string;
  customer: string;
  shipDate: string;
  shipMethod: string;
  status: ShipmentStatus;
  totalQty: number;
  lineCount: number;
  items: ShipmentLineItem[];
  orderStatus: FulfillmentStatus;
  paymentStatus: PaymentStatus;
  paymentInfo: string;
  poNumber: string;
  salesRep: string;
  shippingAddress: string;
  contactPerson: string;
  phone: string;
  paymentTerm: string;
  readinessLabel: string;
  blockers: string[];
  nextAction: string;
  documentNote: string;
};
