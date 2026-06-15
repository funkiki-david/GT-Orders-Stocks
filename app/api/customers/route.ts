import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  optionalStringField,
  requiredStringField,
} from '@/lib/server/input';
import { serializeCustomer } from '@/lib/server/sales-orders';

export const dynamic = 'force-dynamic';

type CustomerInput = {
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

export async function GET() {
  try {
    const customers = await prisma.customer.findMany({
      orderBy: {
        companyName: 'asc',
      },
      include: {
        salesOrders: {
          orderBy: [
            {
              orderDate: 'desc',
            },
            {
              salesOrderNumber: 'desc',
            },
          ],
          include: {
            items: {
              orderBy: {
                createdAt: 'asc',
              },
            },
          },
        },
      },
    });

    const data = customers.map((customer) => serializeCustomer(customer));

    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (error) {
    console.error('Failed to load customers', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to load customers',
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CustomerInput;
    const customer = await prisma.customer.create({
      data: {
        companyName: requiredStringField(body.companyName, 'companyName'),
        contactPerson: optionalStringField(body.contactPerson),
        phone: optionalStringField(body.phone),
        email: optionalStringField(body.email),
        billingAddress: optionalStringField(body.billingAddress),
        shippingAddress: optionalStringField(body.shippingAddress),
        paymentTerm: optionalStringField(body.paymentTerm),
        salesRep: optionalStringField(body.salesRep),
        notes: optionalStringField(body.notes),
      },
    });

    return NextResponse.json({
      ok: true,
      data: customer,
    });
  } catch (error) {
    console.error('Failed to create customer', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to create customer',
      },
      { status: error instanceof Error && error.message.startsWith('Invalid') ? 400 : 500 },
    );
  }
}
