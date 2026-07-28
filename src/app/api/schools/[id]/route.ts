import { NextResponse } from "next/server";
import { apiError, exactName, objectId, RequestError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import { serializeSchool } from "@/lib/serializers";
import type { ParticipantDocument, SchoolDocument } from "@/lib/server-types";
import { schoolInput } from "@/lib/validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const _id = objectId(id, "School");
    const input = schoolInput(await request.json());
    const db = await getDatabase();
    const schools = db.collection<SchoolDocument>("schools");

    if (
      await schools.findOne({
        _id: { $ne: _id },
        name: exactName(input.name),
      })
    ) {
      throw new RequestError("A school with this name already exists.", 409);
    }

    const school = await schools.findOneAndUpdate(
      { _id },
      { $set: { name: input.name, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!school) throw new RequestError("School not found.", 404);

    const [participantCount, presentCount] = await Promise.all([
      db
        .collection<ParticipantDocument>("participants")
        .countDocuments({ schoolId: _id }),
      db
        .collection<ParticipantDocument>("participants")
        .countDocuments({ schoolId: _id, status: "present" }),
    ]);

    return NextResponse.json(
      serializeSchool(school, participantCount, presentCount),
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const _id = objectId(id, "School");
    const db = await getDatabase();
    const schools = db.collection<SchoolDocument>("schools");

    const school = await schools.findOne({ _id });
    if (!school) throw new RequestError("School not found.", 404);

    const participantResult = await db
      .collection<ParticipantDocument>("participants")
      .deleteMany({ schoolId: _id });
    await schools.deleteOne({ _id });

    return NextResponse.json({
      deleted: true,
      removedParticipants: participantResult.deletedCount,
    });
  } catch (error) {
    return apiError(error);
  }
}
