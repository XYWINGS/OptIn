import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { apiError, objectId, RequestError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import { serializeParticipant } from "@/lib/serializers";
import type {
  EventDocument,
  ParticipantDocument,
  SchoolDocument,
} from "@/lib/server-types";
import { participantInput } from "@/lib/validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const _id = objectId(id, "Participant");
    const input = participantInput(await request.json(), true);
    const db = await getDatabase();
    const participants =
      db.collection<ParticipantDocument>("participants");
    const current = await participants.findOne({ _id });
    if (!current) throw new RequestError("Participant not found.", 404);

    const schoolId = input.schoolId
      ? new ObjectId(input.schoolId)
      : current.schoolId;
    const eventId = input.eventId
      ? new ObjectId(input.eventId)
      : current.eventId;

    const [school, event] = await Promise.all([
      db.collection<SchoolDocument>("schools").findOne({ _id: schoolId }),
      db.collection<EventDocument>("events").findOne({ _id: eventId }),
    ]);
    if (!school) throw new RequestError("Selected school was not found.", 404);
    if (!event) throw new RequestError("Selected event was not found.", 404);

    const participant = await participants.findOneAndUpdate(
      { _id },
      {
        $set: {
          ...input,
          schoolId,
          eventId,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );

    return NextResponse.json(
      serializeParticipant(participant!, school.name, event.name),
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const _id = objectId(id, "Participant");
    const db = await getDatabase();
    const result = await db
      .collection<ParticipantDocument>("participants")
      .deleteOne({ _id });
    if (!result.deletedCount) {
      throw new RequestError("Participant not found.", 404);
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
