import { ObjectId } from "mongodb";
import { cleanText, RequestError } from "./api";
import {
  AGE_CATEGORIES,
  type AgeCategory,
  type EventInput,
  type ParticipantInput,
  type ParticipationStatus,
  type SchoolInput,
} from "./types";

export function schoolInput(body: unknown): SchoolInput {
  const input = body as Record<string, unknown>;
  return { name: cleanText(input?.name, "School name", 120) };
}

export function eventInput(body: unknown): EventInput {
  const input = body as Record<string, unknown>;
  const ageCategory = input?.ageCategory;
  if (
    typeof ageCategory !== "string" ||
    !AGE_CATEGORIES.includes(ageCategory as AgeCategory)
  ) {
    throw new RequestError("Select a valid age category.");
  }

  return {
    name: cleanText(input?.name, "Event name", 120),
    description: cleanText(input?.description, "Description", 1200),
    ageCategory: ageCategory as AgeCategory,
  };
}

export function participantInput(
  body: unknown,
  partial = false,
): Partial<ParticipantInput> {
  const input = body as Record<string, unknown>;
  const result: Partial<ParticipantInput> = {};

  if (!partial || input?.name !== undefined) {
    result.name = cleanText(input?.name, "Participant name", 120);
  }

  if (!partial || input?.grade !== undefined) {
    const grade = Number(input?.grade);
    if (!Number.isInteger(grade) || grade < 6 || grade > 13) {
      throw new RequestError("Grade must be an integer from 6 to 13.");
    }
    result.grade = grade;
  }

  if (!partial || input?.schoolId !== undefined) {
    if (
      typeof input?.schoolId !== "string" ||
      !ObjectId.isValid(input.schoolId)
    ) {
      throw new RequestError("Select a valid school.");
    }
    result.schoolId = input.schoolId;
  }

  if (!partial || input?.eventId !== undefined) {
    if (
      typeof input?.eventId !== "string" ||
      !ObjectId.isValid(input.eventId)
    ) {
      throw new RequestError("Select a valid event.");
    }
    result.eventId = input.eventId;
  }

  if (!partial || input?.status !== undefined) {
    if (input?.status !== "present" && input?.status !== "absent") {
      throw new RequestError("Select a valid participation status.");
    }
    result.status = input.status as ParticipationStatus;
  }

  return result;
}
