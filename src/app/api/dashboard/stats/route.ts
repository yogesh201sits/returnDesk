import { NextResponse } from "next/server";
import { RequestService } from "@/server/services/request.service";
import { errorResponse } from "@/server/errors/app-error";

export async function GET() {
  try {
    const stats = await RequestService.getDashboardStats();
    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}
