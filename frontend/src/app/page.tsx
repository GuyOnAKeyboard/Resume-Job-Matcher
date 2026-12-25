"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  clearMatchDraft,
  loadMatchDraft,
  saveMatchDraft,
} from "@/lib/match-draft";

type MatchAnalysis = {
  overall_assessment: string;
  semantic_similarity_analysis: string;
  strengths: string[];
  skill_gaps: string[];
  suggestions: string[];
};

type MatchData = {
  filename: string | null;
  file_type: string;
  file_size: number;
  hard_skill_overlap: {
    overlap_ratio: number;
    overlap_percentage: number;
    matched_skills: string[];
    missing_skills: string[];
  };
  overall_match_score: {
    score_percentage: number;
    semantic_similarity_percentage: number;
    hard_skill_overlap_percentage: number;
    weights: {
      semantic_similarity: number;
      hard_skill_overlap: number;
    };
  };
  match_analysis: {
    analysis: MatchAnalysis;
  };
};

type MatchResponse = {
  success: boolean;
  message: string;
  data: MatchData;
};

type ApiError = {
  detail?: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function formatFileSize(size: number) {
  return size < 1024 * 1024
    ? `${Math.max(1, Math.round(size / 1024))} KB`
    : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function BrandMark() {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <rect x="1" y="1" width="34" height="34" rx="11" fill="currentColor" />
      <path
        d="M10 24V12h3.1l4.9 6.1 4.9-6.1H26v12h-3.5v-6.8L18 22.5l-4.5-5.3V24H10Z"
        fill="white"
      />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v4A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 3.75h6.2L18 8.6v11.65H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M13 4v5h5M8.5 13h6M8.5 16h6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4 10h12m0 0-5-5m5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="m4.5 10.2 3.4 3.4 7.6-7.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"
        fill="currentColor"
      />
    </svg>
  );
}

function LoadingIcon() {
  return <span className="loading-spinner" aria-hidden="true" />;
}

function SkillList({
  title,
  skills,
  variant,
}: {
  title: string;
  skills: string[];
  variant: "matched" | "missing";
}) {
  return (
    <section className={`skill-card skill-card--${variant}`}>
      <div className="skill-card__heading">
        <div className={`skill-card__icon skill-card__icon--${variant}`}>
          {variant === "matched" ? <CheckIcon /> : <span aria-hidden="true">-</span>}
        </div>
        <div>
          <h3>{title}</h3>
          <p>
            {skills.length} {skills.length === 1 ? "skill" : "skills"}
          </p>
        </div>
      </div>
      {skills.length > 0 ? (
        <ul className="skill-tags">
          {skills.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      ) : (
        <p className="empty-skills">
          {variant === "matched"
            ? "No required skills matched exactly."
            : "No missing required skills found."}
        </p>
      )}
    </section>
  );
}

export default function Home() {
  const [resume, setResume] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<MatchData | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [draftMessage, setDraftMessage] = useState(
    "Checking for a saved draft in this browser.",
  );
  const [isClearing, setIsClearing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const draftSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    loadMatchDraft<MatchData>()
      .then((draft) => {
        if (!active) return;
        if (draft) {
          setResume(draft.resume);
          setJobDescription(draft.jobDescription);
          setResult(draft.result);
          setDraftMessage("Draft restored from this browser.");
        } else {
          setDraftMessage(
            "Changes are saved in this browser and stay after refresh. Clear them when finished.",
          );
        }
        setDraftReady(true);
      })
      .catch(() => {
        if (!active) return;
        setDraftMessage(
          "Browser storage is unavailable. Your draft may not survive a refresh.",
        );
        setDraftReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!draftReady || (!resume && !jobDescription.trim() && !result)) return;

    draftSaveTimerRef.current = window.setTimeout(() => {
      draftSaveTimerRef.current = null;
      setDraftMessage("Saving your draft in this browser.");
      void saveMatchDraft({ resume, jobDescription, result })
        .then(() => {
          setDraftMessage("Draft saved in this browser.");
        })
        .catch(() => {
          setDraftMessage(
            "Could not save this draft. Keep a separate copy before refreshing.",
          );
        });
    }, 350);

    return () => {
      if (draftSaveTimerRef.current !== null) {
        window.clearTimeout(draftSaveTimerRef.current);
        draftSaveTimerRef.current = null;
      }
    };
  }, [draftReady, resume, jobDescription, result]);

  useEffect(() => {
    if (result) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  function chooseResume(file?: File) {
    if (!file) return;
    setError("");
    setResult(null);

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setResume(null);
      setError("Choose a PDF resume to continue.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setResume(null);
      setError("The PDF must be smaller than 10 MB.");
      return;
    }

    setResume(file);
    setResult(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseResume(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    chooseResume(event.dataTransfer.files[0]);
  }

  async function handleClearDraft() {
    if (draftSaveTimerRef.current !== null) {
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }

    setIsClearing(true);
    try {
      await clearMatchDraft();
      setResume(null);
      setJobDescription("");
      setResult(null);
      setError("");
      setDraftMessage("Saved resume and report cleared from this browser.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setDraftMessage("Could not clear the saved draft from this browser.");
    } finally {
      setIsClearing(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!resume) {
      setError("Choose a PDF resume to continue.");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Add a job description to continue.");
      return;
    }
    setIsLoading(true);

    try {
      const body = new FormData();
      body.append("resume", resume);
      body.append("job_description", jobDescription.trim());

      const response = await fetch("/api/match", {
        method: "POST",
        body,
      });
      let payload: MatchResponse | ApiError;
      try {
        payload = (await response.json()) as MatchResponse | ApiError;
      } catch {
        throw new Error(
          `The matching service returned an invalid response (HTTP ${response.status}).`,
        );
      }

      if (!response.ok || !("data" in payload)) {
        throw new Error(
          "detail" in payload && payload.detail
            ? payload.detail
            : "The match could not be calculated. Please try again.",
        );
      }

      setResult(payload.data);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The match could not be calculated. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  const score = result?.overall_match_score.score_percentage ?? 0;
  const analysis = result?.match_analysis.analysis;

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Matchwise home">
          <span className="brand__mark">
            <BrandMark />
          </span>
          <span className="brand__name">matchwise</span>
        </Link>
        <div className="topbar__note">
          <span className="status-dot" />
          <span>Resume and role fit, made clearer</span>
        </div>
      </header>

      <main className="page-content">
        <section className="hero">
          <p className="eyebrow">
            <span className="eyebrow__line" />
            CAREER MATCHING, WITH CONTEXT
          </p>
          <h1>
            Find the fit
            <br />
            <span>behind the job title.</span>
          </h1>
          <p className="hero__copy">
            Compare your experience with what a role actually needs. Get a clear
            score, skill gaps, and practical next steps.
          </p>
        </section>

        <section className="workspace" aria-label="Resume and job description">
          <div className="form-card">
            <div className="card-heading">
              <div>
                <p className="section-kicker">START A MATCH</p>
                <h2>Bring your next role into focus</h2>
                <p className="card-heading__copy">
                  Add a resume and the job description you have in mind.
                </p>
              </div>
              {(resume || jobDescription || result) && (
                <button
                  className="clear-draft-button"
                  type="button"
                  onClick={handleClearDraft}
                  disabled={isLoading || isClearing}
                >
                  {isClearing ? "Clearing..." : "Clear saved draft"}
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit}>
              <div className="field-group">
                <div className="field-label-row">
                  <label htmlFor="resume">Your resume</label>
                  <span>PDF · Up to 10 MB</span>
                </div>
                <label
                  className={`upload-zone${isDragging ? " upload-zone--active" : ""}${resume ? " upload-zone--selected" : ""}`}
                  htmlFor="resume"
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    id="resume"
                    name="resume"
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    disabled={isLoading || isClearing}
                    aria-describedby="resume-help"
                  />
                  <span className="upload-zone__icon">
                    {resume ? <DocumentIcon /> : <UploadIcon />}
                  </span>
                  <span className="upload-zone__text">
                    <strong>
                      {resume ? resume.name : "Drop your resume here"}
                    </strong>
                    <span>
                      {resume
                        ? `${formatFileSize(resume.size)} · PDF document`
                        : "or browse files from your device"}
                    </span>
                  </span>
                  <span className="upload-zone__action">
                    {resume ? "Change" : "Browse"}
                  </span>
                </label>
                <p className="field-hint" id="resume-help" aria-live="polite">
                  {draftMessage}
                </p>
                <p className="field-hint field-hint--secondary">
                  Your PDF is sent to the configured model provider to create
                  the match.
                </p>
              </div>

              <div className="field-group field-group--description">
                <div className="field-label-row">
                  <label htmlFor="job-description">Job description</label>
                  <span>Required</span>
                </div>
                <textarea
                  id="job-description"
                  name="job_description"
                  placeholder="Paste the responsibilities, requirements, and skills for the role..."
                  value={jobDescription}
                  onChange={(event) => {
                    setJobDescription(event.target.value);
                    setResult(null);
                  }}
                  disabled={isLoading || isClearing}
                  rows={7}
                  required
                />
                <p className="field-hint field-hint--right">
                  {jobDescription.length.toLocaleString()} characters
                </p>
              </div>

              {error && (
                <p className="error-message" role="alert">
                  {error}
                </p>
              )}

              <button
                className="submit-button"
                type="submit"
                disabled={
                  !resume ||
                  !jobDescription.trim() ||
                  isLoading ||
                  isClearing
                }
              >
                {isLoading ? (
                  <>
                    <LoadingIcon />
                    <span>Reviewing your match</span>
                  </>
                ) : (
                  <>
                    <span>Analyze match</span>
                    <ArrowIcon />
                  </>
                )}
              </button>
              <p className="submit-note">
                Your score combines semantic similarity and required-skill
                coverage.
              </p>
            </form>
          </div>

          <aside className="guide-card">
            <div className="guide-card__top">
              <span className="guide-card__icon">
                <SparkIcon />
              </span>
              <span className="guide-card__label">A BETTER KIND OF MATCH</span>
            </div>
            <h2>Look beyond the keywords.</h2>
            <p className="guide-card__copy">
              Skills tell part of the story. Context helps you see where your
              experience lines up and where to grow.
            </p>
            <div className="guide-list">
              <div className="guide-list__item">
                <span className="guide-list__number">01</span>
                <div>
                  <strong>Semantic alignment</strong>
                  <span>Compare meaning across role sections</span>
                </div>
              </div>
              <div className="guide-list__item">
                <span className="guide-list__number">02</span>
                <div>
                  <strong>Skill coverage</strong>
                  <span>See required skills that match or are missing</span>
                </div>
              </div>
              <div className="guide-list__item">
                <span className="guide-list__number">03</span>
                <div>
                  <strong>Useful next steps</strong>
                  <span>Get a grounded explanation and suggestions</span>
                </div>
              </div>
            </div>
            <div className="guide-card__foot">
              <span className="guide-card__foot-line" />
              Built to help you make a more informed decision
            </div>
          </aside>
        </section>

        {result && analysis && (
          <section
            className="results"
            ref={resultRef}
            aria-labelledby="results-title"
            aria-live="polite"
          >
            <div className="results-heading">
              <div>
                <p className="section-kicker">YOUR MATCH REPORT</p>
                <h2 id="results-title">A closer look at your fit</h2>
              </div>
              <span className="results-heading__file">
                <DocumentIcon />
                {result.filename ?? "Resume"} · {result.file_type.toUpperCase()}
              </span>
            </div>

            <div className="score-overview">
              <div className="score-card">
                <div className="score-ring-wrap">
                  <div
                    className="score-ring"
                    style={
                      {
                        "--score-angle": `${Math.max(0, Math.min(100, score)) * 3.6}deg`,
                      } as CSSProperties
                    }
                    role="img"
                    aria-label={`Overall match score ${Math.round(score)} percent`}
                  >
                    <div className="score-ring__center">
                      <strong>{Math.round(score)}</strong>
                      <span>out of 100</span>
                    </div>
                  </div>
                </div>
                <div className="score-card__copy">
                  <span className="score-card__label">OVERALL MATCH</span>
                  <h3>{score >= 75 ? "Strong alignment" : score >= 50 ? "Promising fit" : "Room to grow"}</h3>
                  <p>
                    A combined view of semantic alignment and required-skill
                    coverage.
                  </p>
                </div>
              </div>

              <div className="breakdown-card">
                <div className="breakdown-card__heading">
                  <h3>Score breakdown</h3>
                  <span>Equal weighting</span>
                </div>
                <ScoreBar
                  label="Semantic match"
                  value={result.overall_match_score.semantic_similarity_percentage}
                  detail="Meaning across role sections"
                />
                <ScoreBar
                  label="Required skill overlap"
                  value={result.overall_match_score.hard_skill_overlap_percentage}
                  detail="Exact required skills found"
                />
              </div>
            </div>

            <div className="skills-grid">
              <SkillList
                title="Skills that match"
                skills={result.hard_skill_overlap.matched_skills}
                variant="matched"
              />
              <SkillList
                title="Skills to work on"
                skills={result.hard_skill_overlap.missing_skills}
                variant="missing"
              />
            </div>

            <section className="analysis-card" aria-labelledby="analysis-title">
              <div className="analysis-card__header">
                <div className="analysis-card__symbol">
                  <SparkIcon />
                </div>
                <div>
                  <p className="section-kicker">AI-ASSISTED READOUT</p>
                  <h3 id="analysis-title">What this match means</h3>
                </div>
                <span className="provider-tag">AI analysis</span>
              </div>

              <div className="analysis-summary">
                <p>{analysis.overall_assessment}</p>
                <p>{analysis.semantic_similarity_analysis}</p>
              </div>

              <div className="analysis-columns">
                <AnalysisList title="Your strengths" items={analysis.strengths} />
                <AnalysisList title="Skill gaps" items={analysis.skill_gaps} />
                <AnalysisList title="Suggested next steps" items={analysis.suggestions} />
              </div>
              <p className="analysis-disclaimer">
                Use these suggestions as guidance and make sure your resume
                reflects your experience accurately.
              </p>
            </section>
          </section>
        )}

        <footer className="page-footer">
          <span>Resume Match</span>
          <span>Clearer insight for your next career move</span>
        </footer>
      </main>
    </div>
  );
}

function ScoreBar({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail: string;
}) {
  const percentage = Math.max(0, Math.min(100, value));

  return (
    <div className="score-bar">
      <div className="score-bar__top">
        <div>
          <strong>{label}</strong>
          <span>{detail}</span>
        </div>
        <b>{Math.round(percentage)}%</b>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percentage)}
      >
        <span style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

function AnalysisList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="analysis-list">
      <h4>{title}</h4>
      {items.length > 0 ? (
        <ul>
          {items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="analysis-list__empty">No items to show.</p>
      )}
    </div>
  );
}
