import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  optionalPatchString,
  patchNumberField,
  patchNumberFieldWithDefault,
  requiredPatchString,
} from '@/lib/server/input';
import { syncSalesOrderTotals } from '@/lib/server/sales-orders';

export const dynamic = 'force-dynamic';

type SalesOrderItemUpdateInput = {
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

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const body = (await request.json()) as SalesOrderItemUpdateInput;
    const existingItem = await prisma.salesOrderItem.findUnique({
      where: {
        id: params.id,
      },
    });

    if (!existingItem) {
      throw new Error('Invalid salesOrderItem');
    }

    const qtyCtn = patchNumberFieldWithDefault(body.qtyCtn, 'qtyCtn', 0);
    const unitPrice = patchNumberFieldWithDefault(body.unitPrice, 'unitPrice', 0);
    const providedTotal = patchNumberFieldWithDefault(body.total, 'total', 0);
    const nextQty = qtyCtn ?? existingItem.qtyCtn;
    const nextUnitPrice = unitPrice ?? Number(existingItem.unitPrice);
    const total = providedTotal ?? (qtyCtn !== undefined || unitPrice !== undefined ? nextQty * nextUnitPrice : undefined);

    const updatedSalesOrderItem = await prisma.$transaction(async (transaction) => {
      const updatedItem = await transaction.salesOrderItem.update({
        where: {
          id: params.id,
        },
        data: {
          skuCode: requiredPatchString(body.skuCode, 'skuCode'),
          productDescription: requiredPatchString(body.productDescription, 'productDescription'),
          width: optionalPatchString(body.width),
          length: optionalPatchString(body.length),
          category: optionalPatchString(body.category),
          qtyCtn,
          unitPrice,
          total,
          palletLocationSnapshot: optionalPatchString(body.palletLocationSnapshot),
        },
      });
      await syncSalesOrderTotals(transaction, updatedItem.salesOrderId);

      return updatedItem;
    });

    return NextResponse.json({
      ok: true,
      data: updatedSalesOrderItem,
    });
  } catch (error) {
    console.error('Failed to update sales order item', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to update sales order item',
      },
      { status: error instanceof Error && error.message.startsWith('Invalid') ? 400 : 500 },
    );
  }
}
