import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  optionalNumberField,
  optionalNumberFieldWithDefault,
  optionalStringField,
  requiredStringField,
} from '@/lib/server/input';

export const dynamic = 'force-dynamic';

type ProductInput = {
  skuCode?: unknown;
  productName?: unknown;
  category?: unknown;
  qtyCtn?: unknown;
  palletLocation?: unknown;
  sellingPrice?: unknown;
};

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: {
        skuCode: 'asc',
      },
    });
    const reservedBySku = await prisma.salesOrderItem.groupBy({
      by: ['skuCode'],
      where: {
        salesOrder: {
          fulfillmentStatus: {
            in: ['OPEN', 'SHIPPED'],
          },
        },
      },
      _sum: {
        qtyCtn: true,
      },
    });
    const reservedQtyBySku = new Map(
      reservedBySku.map((item) => [item.skuCode, item._sum.qtyCtn ?? 0]),
    );
    const productsWithAvailability = products.map((product) => {
      const reservedQty = reservedQtyBySku.get(product.skuCode) ?? 0;

      return {
        ...product,
        reservedQty,
        availableQty: product.qtyCtn - reservedQty,
      };
    });

    return NextResponse.json({
      ok: true,
      data: productsWithAvailability,
    });
  } catch (error) {
    console.error('Failed to load products', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to load products',
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ProductInput;
    const product = await prisma.product.create({
      data: {
        skuCode: requiredStringField(body.skuCode, 'skuCode'),
        productName: requiredStringField(body.productName, 'productName'),
        category: optionalStringField(body.category),
        qtyCtn: optionalNumberFieldWithDefault(body.qtyCtn, 'qtyCtn', 0),
        palletLocation: optionalStringField(body.palletLocation),
        sellingPrice: optionalNumberField(body.sellingPrice, 'sellingPrice'),
      },
    });

    return NextResponse.json({
      ok: true,
      data: product,
    });
  } catch (error) {
    console.error('Failed to create product', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to create product',
      },
      { status: error instanceof Error && error.message.startsWith('Invalid') ? 400 : 500 },
    );
  }
}
