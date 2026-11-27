import { NextRequest, NextResponse } from "next/server";
import { RequestService } from "@/server/services/request.service";
import { errorResponse } from "@/server/errors/app-error";
import { UpdateRequestSchema } from "@/lib/validations/request.schema";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const request = await RequestService.getRequestById(id);
    return NextResponse.json({
      success: true,
      data: request,
    });
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await req.json();
    const validatedInput = UpdateRequestSchema.parse(body);

    const updated = await RequestService.updateRequest(id, validatedInput);
    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const result = await RequestService.removeRequest(id);
    return NextResponse.json(result);
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}
