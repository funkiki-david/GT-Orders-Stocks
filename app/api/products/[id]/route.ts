import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  optionalPatchString,
  patchNumberField,
  patchNumberFieldWithDefault,
  requiredPatchString,
} from '@/lib/server/input';

export const dynamic = 'force-dynamic';

type ProductUpdateInput = {
  skuCode?: unknown;
  productName?: unknown;
  category?: unknown;
  qtyCtn?: unknown;
  palletLocation?: unknown;
  sellingPrice?: unknown;
};

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const body = (await request.json()) as ProductUpdateInput;
    const product = await prisma.product.update({
      where: {
        id: params.id,
      },
      data: {
        skuCode: requiredPatchString(body.skuCode, 'skuCode'),
        productName: requiredPatchString(body.productName, 'productName'),
        category: optionalPatchString(body.category),
        qtyCtn: patchNumberFieldWithDefault(body.qtyCtn, 'qtyCtn', 0),
        palletLocation: optionalPatchString(body.palletLocation),
        sellingPrice: patchNumberField(body.sellingPrice, 'sellingPrice'),
      },
    });

    return NextResponse.json({
      ok: true,
      data: product,
    });
  } catch (error) {
    console.error('Failed to update product', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to update product',
      },
      { status: error instanceof Error && error.message.startsWith('Invalid') ? 400 : 500 },
    );
  }
}
