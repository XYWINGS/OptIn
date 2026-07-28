export const AGE_CATEGORIES = [
  "Junior (Grades 6–9)",
  "Intermediate (Grades 10–11)",
  "Senior (Grades 12–13)",
  "Open",
] as const;

export type AgeCategory = (typeof AGE_CATEGORIES)[number];
export type ParticipationStatus = "present" | "absent";

export interface School {
  id: string;
  name: string;
  participantCount: number;
  presentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventRecord {
  id: string;
  name: string;
  description: string;
  ageCategory: AgeCategory;
  participantCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Participant {
  id: string;
  name: string;
  grade: number;
  schoolId: string;
  schoolName: string;
  eventId: string;
  eventName: string;
  status: ParticipationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OverviewData {
  schools: School[];
  events: EventRecord[];
  participants: Participant[];
}

export interface SchoolInput {
  name: string;
}

export interface EventInput {
  name: string;
  description: string;
  ageCategory: AgeCategory;
}

export interface ParticipantInput {
  name: string;
  grade: number;
  schoolId: string;
  eventId: string;
  status: ParticipationStatus;
}
