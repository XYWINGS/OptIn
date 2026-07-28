import type {
  EventDocument,
  ParticipantDocument,
  SchoolDocument,
} from "./server-types";

export function serializeSchool(
  school: SchoolDocument,
  participantCount = 0,
  presentCount = 0,
) {
  return {
    id: school._id.toHexString(),
    name: school.name,
    participantCount,
    presentCount,
    createdAt: school.createdAt.toISOString(),
    updatedAt: school.updatedAt.toISOString(),
  };
}

export function serializeEvent(event: EventDocument, participantCount = 0) {
  return {
    id: event._id.toHexString(),
    name: event.name,
    description: event.description,
    ageCategory: event.ageCategory,
    participantCount,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export function serializeParticipant(
  participant: ParticipantDocument,
  schoolName: string,
  eventName: string,
) {
  return {
    id: participant._id.toHexString(),
    name: participant.name,
    grade: participant.grade,
    schoolId: participant.schoolId.toHexString(),
    schoolName,
    eventId: participant.eventId.toHexString(),
    eventName,
    status: participant.status,
    createdAt: participant.createdAt.toISOString(),
    updatedAt: participant.updatedAt.toISOString(),
  };
}
