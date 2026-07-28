import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import {
  serializeEvent,
  serializeParticipant,
  serializeSchool,
} from "@/lib/serializers";
import type {
  EventDocument,
  ParticipantDocument,
  SchoolDocument,
} from "@/lib/server-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDatabase();
    const [schools, events, participants] = await Promise.all([
      db
        .collection<SchoolDocument>("schools")
        .find()
        .sort({ name: 1 })
        .toArray(),
      db
        .collection<EventDocument>("events")
        .find()
        .sort({ name: 1 })
        .toArray(),
      db
        .collection<ParticipantDocument>("participants")
        .find()
        .sort({ updatedAt: -1 })
        .toArray(),
    ]);

    const schoolCounts = new Map<string, { total: number; present: number }>();
    const eventCounts = new Map<string, number>();

    for (const participant of participants) {
      const schoolId = participant.schoolId.toHexString();
      const schoolCount = schoolCounts.get(schoolId) ?? {
        total: 0,
        present: 0,
      };
      schoolCount.total += 1;
      if (participant.status === "present") schoolCount.present += 1;
      schoolCounts.set(schoolId, schoolCount);

      const eventId = participant.eventId.toHexString();
      eventCounts.set(eventId, (eventCounts.get(eventId) ?? 0) + 1);
    }

    const schoolNames = new Map(
      schools.map((school) => [school._id.toHexString(), school.name]),
    );
    const eventNames = new Map(
      events.map((event) => [event._id.toHexString(), event.name]),
    );

    return NextResponse.json({
      schools: schools.map((school) => {
        const count = schoolCounts.get(school._id.toHexString());
        return serializeSchool(
          school,
          count?.total ?? 0,
          count?.present ?? 0,
        );
      }),
      events: events.map((event) =>
        serializeEvent(
          event,
          eventCounts.get(event._id.toHexString()) ?? 0,
        ),
      ),
      participants: participants.map((participant) =>
        serializeParticipant(
          participant,
          schoolNames.get(participant.schoolId.toHexString()) ??
            "Unknown school",
          eventNames.get(participant.eventId.toHexString()) ?? "Unknown event",
        ),
      ),
    });
  } catch (error) {
    return apiError(error);
  }
}
