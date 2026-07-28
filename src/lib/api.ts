import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

export class RequestError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export function apiError(error: unknown) {
  console.error(error);
  const message =
    error instanceof Error && error.message
      ? error.message
      : "Something went wrong. Please try again.";
  const status =
    error instanceof RequestError
      ? error.status
      : message.includes("not found")
        ? 404
        : 500;
  return NextResponse.json({ error: message }, { status });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function objectId(value: string, label = "Record") {
  if (!ObjectId.isValid(value)) {
    throw new RequestError(`${label} not found.`, 404);
  }
  return new ObjectId(value);
}

export function cleanText(
  value: unknown,
  label: string,
  maximumLength: number,
) {
  if (typeof value !== "string" || !value.trim()) {
    throw new RequestError(`${label} is required.`);
  }

  const cleaned = value.trim();
  if (cleaned.length > maximumLength) {
    throw new RequestError(
      `${label} must be ${maximumLength} characters or fewer.`,
    );
  }
  return cleaned;
}

export function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export function exactName(value: string) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return { $regex: `^${escaped}$`, $options: "i" } as const;
}
