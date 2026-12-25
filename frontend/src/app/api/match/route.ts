const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const formData = await request.formData();
  const resume = formData.get("resume");
  const jobDescription = formData.get("job_description");

  if (!(resume instanceof File)) {
    return Response.json({ detail: "A PDF resume is required." }, { status: 400 });
  }
  if (!resume.name.toLowerCase().endsWith(".pdf")) {
    return Response.json({ detail: "Only PDF resumes are allowed." }, { status: 400 });
  }
  if (resume.size === 0) {
    return Response.json({ detail: "The resume file is empty." }, { status: 400 });
  }
  if (resume.size > MAX_FILE_SIZE) {
    return Response.json(
      { detail: "The PDF must be smaller than 10 MB." },
      { status: 413 },
    );
  }
  if (typeof jobDescription !== "string" || !jobDescription.trim()) {
    return Response.json(
      { detail: "A job description is required." },
      { status: 400 },
    );
  }

  const apiBase = (
    process.env.RESUME_MATCHER_API_URL ?? "http://127.0.0.1:8000"
  ).replace(/\/+$/, "");

  try {
    const upstreamForm = new FormData();
    upstreamForm.append("resume", resume, resume.name);
    upstreamForm.append("job_description", jobDescription);

    const upstream = await fetch(`${apiBase}/upload-details`, {
      method: "POST",
      body: upstreamForm,
      cache: "no-store",
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "content-type":
          upstream.headers.get("content-type") ?? "application/json",
      },
    });
  } catch (error) {
    console.error("Resume matching API proxy failed.", error);
    return Response.json(
      {
        detail:
          "Could not reach the matching API. Make sure the FastAPI server is running.",
      },
      { status: 502 },
    );
  }
}
