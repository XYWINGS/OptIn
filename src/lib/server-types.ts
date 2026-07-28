import { ObjectId } from "mongodb";
import type { AgeCategory, ParticipationStatus } from "./types";

export interface SchoolDocument {
  _id: ObjectId;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventDocument {
  _id: ObjectId;
  name: string;
  description: string;
  ageCategory: AgeCategory;
  createdAt: Date;
  updatedAt: Date;
}

export interface ParticipantDocument {
  _id: ObjectId;
  name: string;
  grade: number;
  schoolId: ObjectId;
  eventId: ObjectId;
  status: ParticipationStatus;
  createdAt: Date;
  updatedAt: Date;
}
