import { NextResponse } from "next/server";
import { apiError, exactName, RequestError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import { serializeEvent } from "@/lib/serializers";
import type { EventDocument } from "@/lib/server-types";
import { eventInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = eventInput(await request.json());
    const db = await getDatabase();
    const events = db.collection<EventDocument>("events");

    if (await events.findOne({ name: exactName(input.name) })) {
      throw new RequestError("An event with this name already exists.", 409);
    }

    const now = new Date();
    const result = await events.insertOne({
      ...input,
      createdAt: now,
      updatedAt: now,
    } as EventDocument);
    const event = await events.findOne({ _id: result.insertedId });

    return NextResponse.json(serializeEvent(event!), { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
