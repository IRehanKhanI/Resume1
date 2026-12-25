"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { LogOut, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import type { Discipline, ProjectRecord } from "@/lib/types";

interface DevAdminClientProps {
  initialAuthenticated: boolean;
  configured: boolean;
  initialProjects: ProjectRecord[];
}

const DISCIPLINES: Discipline[] = ["3D", "IoT", "Web", "Notes"];

export default function DevAdminClient({
  initialAuthenticated,
  configured,
  initialProjects,
}: DevAdminClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Create form fields
  const [title, setTitle] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [role, setRole] = useState("Full-stack builder");
  const [kind, setKind] = useState<"project" | "note">("project");
  const [selectedDisciplines, setSelectedDisciplines] = useState<Discipline[]>([
    "Web",
  ]);
  const [summary, setSummary] = useState("");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [stackText, setStackText] = useState("React, TypeScript");
  const [architectureText, setArchitectureText] = useState("");
  const [fieldNotesText, setFieldNotesText] = useState("");
  const [wiringDiagram, setWiringDiagram] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [featured, setFeatured] = useState(false);
  const [isPlaceholder, setIsPlaceholder] = useState(false);
  const [useInGlobe, setUseInGlobe] = useState(false);
  const [plateTone, setPlateTone] = useState<"light" | "dark">("light");
  const [coverUrl, setCoverUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);

  // Inline edit state (PATCH /api/projects/[slug])
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editYear, setEditYear] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editFeatured, setEditFeatured] = useState(false);
  const [editStack, setEditStack] = useState("");

  const toggleDiscipline = (d: Discipline) => {
    setSelectedDisciplines((prev) =>
      prev.includes(d)
        ? prev.length > 1
          ? prev.filter((item) => item !== d)
          : prev
        : [...prev, d]
    );
  };

  const refreshProjects = async () => {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { projects: ProjectRecord[] };
      setProjects(data.projects);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error || "Sign in failed.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await refreshProjects();
    } catch {
      setAuthError("Could not reach the local dev server.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);

    try {
      const fd = new FormData();
      fd.set("title", title);
      fd.set("year", year);
      fd.set("role", role);
      fd.set("kind", kind);
      fd.set("disciplines", selectedDisciplines.join(","));
      fd.set("summary", summary);
      fd.set("problem", problem || summary);
      fd.set("solution", solution || summary);
      fd.set("stack", stackText);
      fd.set("architecture", architectureText);
      fd.set("fieldNotes", fieldNotesText);
      if (wiringDiagram.trim()) fd.set("wiringDiagram", wiringDiagram);
      if (liveUrl.trim()) fd.set("liveUrl", liveUrl.trim());
      if (repoUrl.trim()) fd.set("repoUrl", repoUrl.trim());
      fd.set("featured", String(featured));
      fd.set("isPlaceholder", String(isPlaceholder));
      fd.set("useInGlobe", String(useInGlobe));
      fd.set("plateTone", plateTone);
      if (coverFile) {
        fd.set("coverFile", coverFile);
      } else if (coverUrl.trim()) {
        fd.set("coverUrl", coverUrl.trim());
      }

      const res = await fetch("/api/projects", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        project?: ProjectRecord;
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(data.error || "Could not create entry.");
        return;
      }

      setStatusMessage(`Saved data/projects/${data.project?.slug}.json`);
      setTitle("");
      setSummary("");
      setProblem("");
      setSolution("");
      setArchitectureText("");
      setFieldNotesText("");
      setWiringDiagram("");
      setLiveUrl("");
      setRepoUrl("");
      setCoverUrl("");
      setCoverFile(null);
      await refreshProjects();
    } catch {
      setErrorMessage("Request failed while creating entry.");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (p: ProjectRecord) => {
    setEditingSlug(p.slug);
    setEditTitle(p.title);
    setEditSummary(p.summary);
    setEditYear(p.year);
    setEditRole(p.role);
    setEditFeatured(p.featured);
    setEditStack(p.stack.join(", "));
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const handleSaveEdit = async (slug: string) => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/projects/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          summary: editSummary,
          year: editYear,
          role: editRole,
          featured: editFeatured,
          stack: editStack
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || "Could not update entry.");
        return;
      }
      setEditingSlug(null);
      setStatusMessage(`Updated data/projects/${slug}.json`);
      await refreshProjects();
    } catch {
      setErrorMessage("Could not save changes.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (slug: string) => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/projects/${slug}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || "Delete failed.");
        return;
      }
      setStatusMessage(`Deleted ${slug}.json`);
      await refreshProjects();
    } catch {
      setErrorMessage("Could not delete entry.");
    } finally {
      setBusy(false);
    }
  };

  if (!authenticated) {
    return (
      <main className="mx-auto flex min-h-[100svh] max-w-[520px] flex-col justify-center px-6 py-16">
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.5rem)] leading-[1.02] text-[var(--ink)]">
          Local dev admin
        </h1>
        <p className="mt-3 text-base leading-[1.6] text-[var(--ink-muted)]">
          This route only runs in local development. Production builds return
          HTTP 404.
        </p>

        {!configured && (
          <p className="mt-5 rounded-[6px] border border-[var(--danger)] p-4 text-sm text-[var(--danger)]">
            Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET (32+ characters) in
            .env.local, then restart the dev server.
          </p>
        )}

        <form onSubmit={handleLogin} className="mt-8 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
            >
              Admin password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={!configured || busy}
              className="field-input"
              required
            />
          </div>

          {authError && (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {authError}
            </p>
          )}

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={!configured || busy}
              className="btn-primary"
            >
              Sign in
            </button>
            <Link href="/" className="text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
              Back to portfolio
            </Link>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[100svh] max-w-[1280px] px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-6">
        <div>
          <h1 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] text-[var(--ink)]">
            Project files
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Edits write directly to data/projects/&lt;slug&gt;.json in local dev.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/archive" className="btn-quiet">
            View archive
          </Link>
          <button type="button" onClick={handleLogout} className="btn-quiet">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {(statusMessage || errorMessage) && (
        <div
          aria-live="polite"
          className={`mt-6 rounded-[6px] border px-4 py-3 text-sm ${
            errorMessage
              ? "border-[var(--danger)] text-[var(--danger)]"
              : "border-[var(--olive-ink)] text-[var(--olive-ink)]"
          }`}
        >
          {errorMessage || statusMessage}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* Create form */}
        <section aria-labelledby="new-entry-heading">
          <h2
            id="new-entry-heading"
            className="text-base font-semibold text-[var(--ink)]"
          >
            Add project or note
          </h2>

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div>
              <label htmlFor="p-title" className="mb-1 block text-sm font-medium">
                Title
              </label>
              <input
                id="p-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="field-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-year" className="mb-1 block text-sm font-medium">
                  Year
                </label>
                <input
                  id="p-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  pattern="\d{4}"
                  required
                  className="field-input tabular"
                />
              </div>
              <div>
                <label htmlFor="p-kind" className="mb-1 block text-sm font-medium">
                  Type
                </label>
                <select
                  id="p-kind"
                  value={kind}
                  onChange={(e) =>
                    setKind(e.target.value as "project" | "note")
                  }
                  className="field-input"
                >
                  <option value="project">Project</option>
                  <option value="note">Field note</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-role" className="mb-1 block text-sm font-medium">
                  Role
                </label>
                <input
                  id="p-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="p-tone" className="mb-1 block text-sm font-medium">
                  Plate tone
                </label>
                <select
                  id="p-tone"
                  value={plateTone}
                  onChange={(e) =>
                    setPlateTone(e.target.value as "light" | "dark")
                  }
                  className="field-input"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
            </div>

            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Disciplines</legend>
              <div className="flex flex-wrap gap-2">
                {DISCIPLINES.map((d) => {
                  const active = selectedDisciplines.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDiscipline(d)}
                      className={`min-h-[38px] rounded-[6px] border px-3 text-sm font-medium ${
                        active
                          ? "border-[var(--olive-ink)] bg-[var(--olive-ink)] text-[var(--accent-lime)]"
                          : "border-[var(--hairline-strong)] text-[var(--olive-ink)]"
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="p-summary" className="mb-1 block text-sm font-medium">
                Summary
              </label>
              <textarea
                id="p-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                required
                className="field-textarea"
              />
            </div>

            <div>
              <label htmlFor="p-stack" className="mb-1 block text-sm font-medium">
                Stack (comma separated)
              </label>
              <input
                id="p-stack"
                value={stackText}
                onChange={(e) => setStackText(e.target.value)}
                required
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="p-problem" className="mb-1 block text-sm font-medium">
                Problem
              </label>
              <textarea
                id="p-problem"
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                className="field-textarea"
              />
            </div>

            <div>
              <label htmlFor="p-solution" className="mb-1 block text-sm font-medium">
                Solution
              </label>
              <textarea
                id="p-solution"
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                className="field-textarea"
              />
            </div>

            <div>
              <label htmlFor="p-arch" className="mb-1 block text-sm font-medium">
                Architecture lines (one per line)
              </label>
              <textarea
                id="p-arch"
                value={architectureText}
                onChange={(e) => setArchitectureText(e.target.value)}
                className="field-textarea"
              />
            </div>

            <div>
              <label htmlFor="p-notes" className="mb-1 block text-sm font-medium">
                Field notes (one per line)
              </label>
              <textarea
                id="p-notes"
                value={fieldNotesText}
                onChange={(e) => setFieldNotesText(e.target.value)}
                className="field-textarea"
              />
            </div>

            <div>
              <label htmlFor="p-wire" className="mb-1 block text-sm font-medium">
                Wiring schematic (optional)
              </label>
              <textarea
                id="p-wire"
                value={wiringDiagram}
                onChange={(e) => setWiringDiagram(e.target.value)}
                className="field-textarea font-schematic text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p-live" className="mb-1 block text-sm font-medium">
                  Live URL (optional)
                </label>
                <input
                  id="p-live"
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="p-repo" className="mb-1 block text-sm font-medium">
                  Repo URL (optional)
                </label>
                <input
                  id="p-repo"
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="field-input"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--hairline)] pt-4">
              <div>
                <label htmlFor="p-file" className="mb-1 block text-sm font-medium">
                  Upload cover image (PNG, JPEG, WebP, GIF)
                </label>
                <input
                  id="p-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-sm text-[var(--ink-muted)]"
                />
              </div>
              <div>
                <label htmlFor="p-cover-url" className="mb-1 block text-sm font-medium">
                  Or existing image path / URL
                </label>
                <input
                  id="p-cover-url"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="/images/..."
                  className="field-input"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPlaceholder}
                  onChange={(e) => setIsPlaceholder(e.target.checked)}
                />
                <span>Placeholder image</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={useInGlobe}
                  onChange={(e) => setUseInGlobe(e.target.checked)}
                />
                <span>Show on hero globe</span>
              </label>
            </div>

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {coverFile ? (
                <Upload className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Save project file</span>
            </button>
          </form>
        </section>

        {/* Existing list with inline PATCH editing */}
        <section aria-labelledby="existing-entries-heading">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="existing-entries-heading"
              className="text-base font-semibold text-[var(--ink)]"
            >
              Existing records
            </h2>
            <span className="tabular text-sm text-[var(--ink-muted)]">
              {projects.length} files
            </span>
          </div>

          <ul className="mt-5 divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
            {projects.map((p) => {
              const isEditing = editingSlug === p.slug;
              return (
                <li key={p.slug} className="py-4">
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit title"
                        className="field-input"
                      />
                      <textarea
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        aria-label="Edit summary"
                        className="field-textarea"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          value={editYear}
                          onChange={(e) => setEditYear(e.target.value)}
                          aria-label="Edit year"
                          className="field-input tabular"
                        />
                        <input
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          aria-label="Edit role"
                          className="field-input"
                        />
                      </div>
                      <input
                        value={editStack}
                        onChange={(e) => setEditStack(e.target.value)}
                        aria-label="Edit stack"
                        className="field-input"
                      />
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={editFeatured}
                          onChange={(e) => setEditFeatured(e.target.checked)}
                        />
                        <span>Featured</span>
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSaveEdit(p.slug)}
                          className="btn-primary min-h-[38px] px-4"
                        >
                          Save changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSlug(null)}
                          className="btn-quiet min-h-[38px]"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium text-[var(--ink)]">
                          {p.title}
                        </p>
                        <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                          {p.slug}.json ({p.disciplines.join(", ")}, {p.year})
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          aria-label={`Edit ${p.title}`}
                          className="btn-quiet min-h-[36px] w-[36px] p-0"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(p.slug)}
                          aria-label={`Delete ${p.title}`}
                          className="btn-quiet min-h-[36px] w-[36px] p-0 text-[var(--danger)] hover:border-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}
