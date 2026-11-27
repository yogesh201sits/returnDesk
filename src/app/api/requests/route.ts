import { NextRequest, NextResponse } from "next/server";
import { RequestService } from "@/server/services/request.service";
import { errorResponse } from "@/server/errors/app-error";
import {
  CreateRequestSchema,
  RequestQuerySchema,
} from "@/lib/validations/request.schema";

export async function GET(req: NextRequest) {
  try {
    const searchParams = Object.fromEntries(req.nextUrl.searchParams.entries());
    const validatedQuery = RequestQuerySchema.parse(searchParams);

    const result = await RequestService.listRequests(validatedQuery);
    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validatedInput = CreateRequestSchema.parse(body);

    const request = await RequestService.createRequest(validatedInput);
    return NextResponse.json(
      {
        success: true,
        data: request,
      },
      { status: 201 }
    );
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}
