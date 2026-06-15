import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  optionalNumberField,
  optionalStringField,
  requiredNumberField,
  requiredStringField,
} from '@/lib/server/input';
import { syncSalesOrderTotals } from '@/lib/server/sales-orders';

export const dynamic = 'force-dynamic';

type SalesOrderItemCreateInput = {
  salesOrderId?: unknown;
  skuCode?: unknown;
  productDescription?: unknown;
  width?: unknown;
  length?: unknown;
  category?: unknown;
  qtyCtn?: unknown;
  unitPrice?: unknown;
  total?: unknown;
  palletLocationSnapshot?: unknown;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SalesOrderItemCreateInput;
    const salesOrderId = requiredStringField(body.salesOrderId, 'salesOrderId');
    const skuCode = requiredStringField(body.skuCode, 'skuCode');
    const productDescription = requiredStringField(body.productDescription, 'productDescription');
    const qtyCtn = Math.trunc(requiredNumberField(body.qtyCtn, 'qtyCtn'));
    const unitPrice = requiredNumberField(body.unitPrice, 'unitPrice');
    const total = optionalNumberField(body.total, 'total') ?? qtyCtn * unitPrice;

    const createdSalesOrderItem = await prisma.$transaction(async (transaction) => {
      const existingOrder = await transaction.salesOrder.findUnique({
        where: {
          id: salesOrderId,
        },
      });

      if (!existingOrder) {
        throw new Error('Invalid salesOrderId');
      }

      const createdItem = await transaction.salesOrderItem.create({
        data: {
          salesOrderId,
          skuCode,
          productDescription,
          width: optionalStringField(body.width),
          length: optionalStringField(body.length),
          category: optionalStringField(body.category),
          qtyCtn,
          unitPrice,
          total,
          palletLocationSnapshot: optionalStringField(body.palletLocationSnapshot),
        },
      });
      await syncSalesOrderTotals(transaction, salesOrderId);

      return createdItem;
    });

    return NextResponse.json({
      ok: true,
      data: createdSalesOrderItem,
    });
  } catch (error) {
    console.error('Failed to create sales order item', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to create sales order item',
      },
      { status: error instanceof Error && error.message.startsWith('Invalid') ? 400 : 500 },
    );
  }
}
