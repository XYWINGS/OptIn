import { NextResponse } from "next/server";
import { apiError, exactName, objectId, RequestError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import { serializeEvent } from "@/lib/serializers";
import type { EventDocument, ParticipantDocument } from "@/lib/server-types";
import { eventInput } from "@/lib/validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const _id = objectId(id, "Event");
    const input = eventInput(await request.json());
    const db = await getDatabase();
    const events = db.collection<EventDocument>("events");

    if (
      await events.findOne({
        _id: { $ne: _id },
        name: exactName(input.name),
      })
    ) {
      throw new RequestError("An event with this name already exists.", 409);
    }

    const event = await events.findOneAndUpdate(
      { _id },
      { $set: { ...input, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!event) throw new RequestError("Event not found.", 404);

    const participantCount = await db
      .collection<ParticipantDocument>("participants")
      .countDocuments({ eventId: _id });

    return NextResponse.json(serializeEvent(event, participantCount));
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const _id = objectId(id, "Event");
    const db = await getDatabase();

    const participantCount = await db
      .collection<ParticipantDocument>("participants")
      .countDocuments({ eventId: _id });
    if (participantCount > 0) {
      throw new RequestError(
        `Reassign or remove the ${participantCount} participant${
          participantCount === 1 ? "" : "s"
        } in this event before deleting it.`,
        409,
      );
    }

    const result = await db
      .collection<EventDocument>("events")
      .deleteOne({ _id });
    if (!result.deletedCount) throw new RequestError("Event not found.", 404);

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
