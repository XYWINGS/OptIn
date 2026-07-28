import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { apiError, RequestError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import { serializeParticipant } from "@/lib/serializers";
import type {
  EventDocument,
  ParticipantDocument,
  SchoolDocument,
} from "@/lib/server-types";
import { participantInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = participantInput(await request.json());
    const db = await getDatabase();
    const schoolId = new ObjectId(input.schoolId);
    const eventId = new ObjectId(input.eventId);

    const [school, event] = await Promise.all([
      db.collection<SchoolDocument>("schools").findOne({ _id: schoolId }),
      db.collection<EventDocument>("events").findOne({ _id: eventId }),
    ]);
    if (!school) throw new RequestError("Selected school was not found.", 404);
    if (!event) throw new RequestError("Selected event was not found.", 404);

    const now = new Date();
    const result = await db
      .collection<ParticipantDocument>("participants")
      .insertOne({
        name: input.name!,
        grade: input.grade!,
        schoolId,
        eventId,
        status: input.status!,
        createdAt: now,
        updatedAt: now,
      } as ParticipantDocument);
    const participant = await db
      .collection<ParticipantDocument>("participants")
      .findOne({ _id: result.insertedId });

    return NextResponse.json(
      serializeParticipant(participant!, school.name, event.name),
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
