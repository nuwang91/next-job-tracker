"use server";

import { pool } from "@/lib/db";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { JobIdSchema, JobInputSchema, type JobInput } from "./schemas";
import type { CreatedJob } from "./types";

type JobFormState =
  | {
      error: { type: "server"; message: string };
    }
  | {
      error: {
        type: "validation";
        fields: Partial<Record<keyof JobInput, string>>;
        values: JobInput;
      };
    }
  | { error: null };

const toText = (value: FormDataEntryValue | undefined) =>
  typeof value === "string" ? value : "";

export async function deleteJob(formData: FormData) {
  const result = JobIdSchema.safeParse(formData.get("id"));

  if (!result.success) {
    throw new Error("Invalid Job ID");
  }

  await pool.query("delete from jobs j WHERE j.id = $1;", [result.data]);

  updateTag("jobs");
}

export async function createJob(
  previousState: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  let job: CreatedJob;
  const input = Object.fromEntries(formData);
  const result = JobInputSchema.safeParse(input);

  if (!result.success) {
    const { fieldErrors } = z.flattenError(result.error);

    return {
      error: {
        type: "validation",
        fields: {
          company: fieldErrors.company?.[0],
          role: fieldErrors.role?.[0],
          status: fieldErrors.status?.[0],
          notes: fieldErrors.notes?.[0],
        },
        // Send back what was typed, untrimmed, so the form can refill itself
        values: {
          company: toText(input.company),
          role: toText(input.role),
          status: JobInputSchema.shape.status
            .catch("applied")
            .parse(input.status),
          notes: toText(input.notes),
        },
      },
    };
  }

  const { company, role, status, notes } = result.data;

  try {
    const { rows } = await pool.query<CreatedJob>(
      "insert into jobs(company, role, status, notes) values($1, $2, $3, $4) returning id",
      [company, role, status, notes],
    );

    job = rows[0];
  } catch (e) {
    console.error("Failed to create job:", e);

    return {
      error: {
        message: "Unable to create job. Please try again.",
        type: "server",
      },
    };
  }

  if (job && job.id) {
    updateTag("jobs");
    redirect(`/jobs?created=${job.id}`);
  }

  return { error: null };
}
