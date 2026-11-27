import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/server/errors/app-error";

export async function GET() {
  try {
    const archived = await prisma.returnRequest.findMany({
      where: {
        deletedAt: { not: null },
      },
      include: {
        customer: true,
      },
      orderBy: {
        deletedAt: "desc",
      },
      take: 50,
    });

    return NextResponse.json({
      success: true,
      data: archived,
    });
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}
