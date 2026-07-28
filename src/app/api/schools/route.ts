import { NextResponse } from "next/server";
import { apiError, exactName, RequestError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import { serializeSchool } from "@/lib/serializers";
import type { SchoolDocument } from "@/lib/server-types";
import { schoolInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = schoolInput(await request.json());
    const db = await getDatabase();
    const schools = db.collection<SchoolDocument>("schools");

    if (await schools.findOne({ name: exactName(input.name) })) {
      throw new RequestError("A school with this name already exists.", 409);
    }

    const now = new Date();
    const result = await schools.insertOne({
      name: input.name,
      createdAt: now,
      updatedAt: now,
    } as SchoolDocument);
    const school = await schools.findOne({ _id: result.insertedId });

    return NextResponse.json(serializeSchool(school!), { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
