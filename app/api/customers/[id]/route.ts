import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { optionalPatchString, requiredPatchString } from '@/lib/server/input';

export const dynamic = 'force-dynamic';

type CustomerUpdateInput = {
  companyName?: unknown;
  contactPerson?: unknown;
  phone?: unknown;
  email?: unknown;
  billingAddress?: unknown;
  shippingAddress?: unknown;
  paymentTerm?: unknown;
  salesRep?: unknown;
  notes?: unknown;
};

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const body = (await request.json()) as CustomerUpdateInput;
    const customer = await prisma.customer.update({
      where: {
        id: params.id,
      },
      data: {
        companyName: requiredPatchString(body.companyName, 'companyName'),
        contactPerson: optionalPatchString(body.contactPerson),
        phone: optionalPatchString(body.phone),
        email: optionalPatchString(body.email),
        billingAddress: optionalPatchString(body.billingAddress),
        shippingAddress: optionalPatchString(body.shippingAddress),
        paymentTerm: optionalPatchString(body.paymentTerm),
        salesRep: optionalPatchString(body.salesRep),
        notes: optionalPatchString(body.notes),
      },
    });

    return NextResponse.json({
      ok: true,
      data: customer,
    });
  } catch (error) {
    console.error('Failed to update customer', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to update customer',
      },
      { status: error instanceof Error && error.message.startsWith('Invalid') ? 400 : 500 },
    );
  }
}
