import { NextRequest, NextResponse } from "next/server";
import { RequestService } from "@/server/services/request.service";
import { errorResponse } from "@/server/errors/app-error";
import { CreateNoteSchema } from "@/lib/validations/request.schema";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const notes = await RequestService.getNotes(id);
    return NextResponse.json({
      success: true,
      data: notes,
    });
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await req.json();
    const validatedInput = CreateNoteSchema.parse(body);

    const note = await RequestService.addNote(id, validatedInput);
    return NextResponse.json(
      {
        success: true,
        data: note,
      },
      { status: 201 }
    );
  } catch (err) {
    const res = errorResponse(err);
    return NextResponse.json(res.body, { status: res.status });
  }
}
