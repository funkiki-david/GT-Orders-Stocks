import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  optionalDateField,
  optionalNumberField,
  optionalStringField,
  requiredNumberField,
  requiredStringField,
} from '@/lib/server/input';
import {
  paymentStatusFromInfo,
  serializeSalesOrder,
} from '@/lib/server/sales-orders';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const salesOrders = await prisma.salesOrder.findMany({
      orderBy: [
        {
          orderDate: 'desc',
        },
        {
          createdAt: 'desc',
        },
      ],
      include: {
        customer: true,
        items: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    const data = salesOrders.map((order) => serializeSalesOrder(order));

    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (error) {
    console.error('Failed to load sales orders', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to load sales orders',
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      salesOrderNumber?: unknown;
      orderDate?: unknown;
      shipDate?: unknown;
      customerId?: unknown;
      customerSnapshot?: unknown;
      poNumber?: unknown;
      paymentInfo?: unknown;
      shipMethod?: unknown;
      shipCost?: unknown;
      salesRep?: unknown;
      items?: Array<{
        skuCode?: unknown;
        productDescription?: unknown;
        width?: unknown;
        length?: unknown;
        category?: unknown;
        qtyCtn?: unknown;
        unitPrice?: unknown;
        total?: unknown;
        palletLocationSnapshot?: unknown;
      }>;
    };

    const salesOrderNumber = requiredStringField(body.salesOrderNumber, 'salesOrderNumber');
    const customerSnapshot = requiredStringField(body.customerSnapshot, 'customerSnapshot');
    const items = Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: 'At least one line item is required',
        },
        { status: 400 },
      );
    }

    const preparedItems = items.map((item) => {
      const skuCode = requiredStringField(item.skuCode, 'skuCode');
      const productDescription = requiredStringField(item.productDescription, 'productDescription');
      const qtyCtn = Math.trunc(requiredNumberField(item.qtyCtn, 'qtyCtn'));
      const unitPrice = requiredNumberField(item.unitPrice, 'unitPrice');
      const providedTotal = optionalNumberField(item.total, 'total');
      const total = providedTotal ?? qtyCtn * unitPrice;

      if (qtyCtn < 0 || unitPrice < 0 || total < 0) {
        throw new Error('Line item numbers cannot be negative.');
      }

      return {
        skuCode,
        productDescription,
        width: optionalStringField(item.width),
        length: optionalStringField(item.length),
        category: optionalStringField(item.category),
        qtyCtn,
        unitPrice,
        total,
        palletLocationSnapshot: optionalStringField(item.palletLocationSnapshot),
      };
    });

    const totalQty = preparedItems.reduce((sum, item) => sum + item.qtyCtn, 0);
    const subtotal = preparedItems.reduce((sum, item) => sum + item.total, 0);
    const providedCustomerId = optionalStringField(body.customerId);
    const matchedCustomer =
      providedCustomerId === null
        ? await prisma.customer.findUnique({
            where: {
              companyName: customerSnapshot,
            },
          })
        : null;
    const customerId = providedCustomerId ?? matchedCustomer?.id ?? null;
    const paymentInfo = optionalStringField(body.paymentInfo);

    const salesOrder = await prisma.salesOrder.create({
      data: {
        salesOrderNumber,
        orderDate: optionalDateField(body.orderDate, 'orderDate'),
        shipDate: optionalDateField(body.shipDate, 'shipDate'),
        customerId,
        customerSnapshot,
        poNumber: optionalStringField(body.poNumber),
        paymentInfo,
        shipMethod: optionalStringField(body.shipMethod),
        shipCost: optionalNumberField(body.shipCost, 'shipCost'),
        salesRep: optionalStringField(body.salesRep),
        fulfillmentStatus: 'OPEN',
        paymentStatus: paymentStatusFromInfo(paymentInfo),
        subtotal,
        totalQty,
        items: {
          create: preparedItems,
        },
      },
      include: {
        customer: true,
        items: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      data: salesOrder,
    });
  } catch (error) {
    console.error('Failed to create sales order', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to create sales order',
      },
      { status: error instanceof Error ? 400 : 500 },
    );
  }
}
