import { NextRequest, NextResponse } from "next/server";
import { RequestService } from "@/server/services/request.service";
import { errorResponse } from "@/server/errors/app-error";
import { TransitionStatusSchema } from "@/lib/validations/request.schema";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await req.json();
    const validatedInput = TransitionStatusSchema.parse(body);

    const updated = await RequestService.transitionStatus(id, validatedInput);
    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}
