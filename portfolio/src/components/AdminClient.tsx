"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { ProjectItem } from "@/lib/types";

interface AdminClientProps {
  initialAuthenticated: boolean;
  configured: boolean;
  initialProjects: ProjectItem[];
}

export default function AdminClient({
  initialAuthenticated,
  configured,
  initialProjects,
}: AdminClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);

  // Auth state
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Add project form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Full-Stack");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [stack, setStack] = useState("Python, Django, React");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [coverAspect, setCoverAspect] = useState<
    "landscape" | "square" | "portrait"
  >("landscape");
  const [coverCaption, setCoverCaption] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>("");
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Inline delete confirmation state
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const refreshProjects = async () => {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { projects: ProjectItem[] };
      setProjects(data.projects);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error || "Sign in failed.");
        setAuthLoading(false);
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await refreshProjects();
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
  };

  const onCoverFileChange = (file: File | null) => {
    setCoverFile(file);
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    if (file) {
      setCoverPreview(URL.createObjectURL(file));
    } else {
      setCoverPreview("");
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMessage(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("category", category);
      formData.append("year", year);
      formData.append("stack", stack);
      formData.append("summary", summary);
      formData.append("description", description);
      formData.append("note", note);
      formData.append("liveUrl", liveUrl);
      formData.append("repoUrl", repoUrl);
      formData.append("coverAspect", coverAspect);
      formData.append("coverCaption", coverCaption);
      formData.append("coverUrl", coverUrl);
      if (coverFile) formData.append("coverFile", coverFile);
      galleryFiles.forEach((f) => formData.append("galleryFiles", f));

      const res = await fetch("/api/projects", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        project?: ProjectItem;
        error?: string;
      };

      if (res.status === 401) {
        setAuthenticated(false);
        setFormMessage({
          type: "error",
          text: "Your session expired. Please sign in again.",
        });
        setSubmitting(false);
        return;
      }

      if (!res.ok || !data.project) {
        setFormMessage({
          type: "error",
          text: data.error || "Could not create project.",
        });
        setSubmitting(false);
        return;
      }

      await refreshProjects();
      setTitle("");
      setSummary("");
      setDescription("");
      setNote("");
      setLiveUrl("");
      setRepoUrl("");
      setCoverCaption("");
      setCoverUrl("");
      onCoverFileChange(null);
      setGalleryFiles([]);
      if (coverInputRef.current) coverInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";

      setFormMessage({
        type: "success",
        text: `Published "${data.project.title}" to the live portfolio archive.`,
      });
    } catch {
      setFormMessage({
        type: "error",
        text: "Network error while saving project.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setDeletingId(id);
    setFormMessage(null);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setFormMessage({
          type: "error",
          text: data.error || "Failed to delete project.",
        });
        setDeletingId(null);
        return;
      }
      setPendingDeleteId(null);
      await refreshProjects();
      setFormMessage({
        type: "success",
        text: "Project deleted from the archive.",
      });
    } catch {
      setFormMessage({
        type: "error",
        text: "Network error while deleting project.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      {/* Top Bar */}
      <header className="border-b border-[var(--hairline)] bg-[var(--paper)]">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-5">
            <Link
              href="/archive"
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink)] transition-opacity duration-150 hover:opacity-65"
            >
              <ArrowLeft size={15} strokeWidth={1.75} />
              Archive
            </Link>
            <Link
              href="/projects"
              className="hidden text-xs font-medium text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink)] sm:inline"
            >
              Projects Reel
            </Link>
            <Link
              href="/about"
              className="hidden text-xs font-medium text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink)] sm:inline"
            >
              About
            </Link>
            <Link
              href="/"
              className="hidden text-xs font-medium text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink)] sm:inline"
            >
              3D Globe
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <span className="tabular text-xs text-[var(--ink-muted)]">
              {String(projects.length).padStart(2, "0")} Projects
            </span>
            {authenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
              >
                <LogOut size={13} strokeWidth={1.75} />
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16">
        {!authenticated ? (
          <div className="mx-auto max-w-md pt-8 sm:pt-14">
            <div className="flex items-center gap-2 text-xs font-medium tracking-[0.12em] text-[var(--ink-muted)] uppercase">
              <Lock size={13} strokeWidth={1.75} />
              Restricted Area
            </div>
            <h1 className="font-display mt-3 text-[clamp(2.4rem,6vw,3.8rem)] leading-[0.96] tracking-[-0.02em] text-[var(--ink)]">
              Admin Console
            </h1>
            <p className="mt-3 text-sm leading-[1.6] text-[var(--ink-muted)]">
              Sign in with your administrator password to add new projects or
              delete entries from the live archive.
            </p>

            {!configured && (
              <p className="mt-5 border-l-2 border-[#b91c1c] bg-[var(--paper-soft)] px-4 py-3 text-xs leading-[1.6] text-[#b91c1c]">
                Set <code className="font-mono">ADMIN_PASSWORD</code> in{" "}
                <code className="font-mono">.env.local</code> and restart the
                server to enable admin access.
              </p>
            )}

            <form
              onSubmit={handleLogin}
              className="mt-8 space-y-5 border-t border-[var(--hairline)] pt-7"
            >
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                >
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter admin password"
                  className="mt-2 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs font-medium text-[#b91c1c]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading || !configured}
                className="ticket-btn w-full disabled:cursor-not-allowed disabled:opacity-60"
              >
                {authLoading ? "Verifying..." : "Sign in to Manage Archive"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-12">
            <div className="border-b border-[var(--hairline)] pb-6">
              <p className="text-xs font-medium tracking-[0.14em] text-[var(--ink-muted)] uppercase">
                Archive Management
              </p>
              <h1 className="font-display mt-2 text-[clamp(2.4rem,5vw,4rem)] leading-[0.96] tracking-[-0.02em] text-[var(--ink)]">
                Add &amp; Remove Projects
              </h1>
              <p className="mt-2 max-w-[60ch] text-sm text-[var(--ink-muted)]">
                Changes save directly to the server archive and update the 3D
                globe, spatial contact sheet, and featured case studies right
                away.
              </p>
            </div>

            {formMessage && (
              <div
                role="status"
                className={`flex items-center justify-between border-l-2 px-4 py-3 text-sm ${
                  formMessage.type === "success"
                    ? "border-[var(--accent)] bg-[var(--paper-soft)] text-[var(--ink)]"
                    : "border-[#b91c1c] bg-[var(--paper-soft)] text-[#b91c1c]"
                }`}
              >
                <span>{formMessage.text}</span>
                <button
                  type="button"
                  onClick={() => setFormMessage(null)}
                  aria-label="Dismiss message"
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              {/* Left: Add Project Form */}
              <section className="lg:col-span-7" aria-labelledby="add-heading">
                <h2
                  id="add-heading"
                  className="flex items-center gap-2 border-b border-[var(--hairline)] pb-3 text-sm font-semibold tracking-[0.04em] uppercase"
                >
                  <Plus size={15} strokeWidth={2} />
                  Add New Project
                </h2>

                <form onSubmit={handleCreateProject} className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="p-title"
                        className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                      >
                        Title *
                      </label>
                      <input
                        id="p-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. TrackFlow Analytics"
                        className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p-year"
                        className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                      >
                        Year *
                      </label>
                      <input
                        id="p-year"
                        type="text"
                        required
                        pattern="\d{4}"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="tabular mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="p-category"
                        className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                      >
                        Category *
                      </label>
                      <select
                        id="p-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                      >
                        <option value="Full-Stack">Full-Stack</option>
                        <option value="Frontend">Frontend</option>
                        <option value="Backend">Backend</option>
                        <option value="Mobile">Mobile</option>
                        <option value="Experiment">Experiment</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="p-stack"
                        className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                      >
                        Tech Stack (comma separated) *
                      </label>
                      <input
                        id="p-stack"
                        type="text"
                        required
                        value={stack}
                        onChange={(e) => setStack(e.target.value)}
                        placeholder="Python, Django, React, MySQL"
                        className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="p-summary"
                      className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                    >
                      Short Summary *
                    </label>
                    <textarea
                      id="p-summary"
                      required
                      rows={3}
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="Concise description shown on project plates and the archive index."
                      className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="p-desc"
                      className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                    >
                      Extended Description (optional)
                    </label>
                    <textarea
                      id="p-desc"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Additional context displayed inside the case study drawer."
                      className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="p-note"
                      className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                    >
                      Engineering Note (optional)
                    </label>
                    <textarea
                      id="p-note"
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="One practical lesson or architectural decision from building this."
                      className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                    />
                  </div>

                  {/* Cover Image Upload */}
                  <div className="border-y border-[var(--hairline)] py-5">
                    <p className="text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                      Cover Screenshot *
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-[var(--ink)]/30 bg-[var(--paper-soft)] px-4 py-6 text-center transition-colors duration-150 hover:border-[var(--accent)]">
                        <ImagePlus
                          size={20}
                          strokeWidth={1.6}
                          className="text-[var(--ink-muted)]"
                        />
                        <span className="text-xs font-medium text-[var(--ink)]">
                          {coverFile
                            ? coverFile.name
                            : "Upload PNG, JPEG, or WebP"}
                        </span>
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          Max 6 MB
                        </span>
                        <input
                          ref={coverInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="sr-only"
                          onChange={(e) =>
                            onCoverFileChange(e.target.files?.[0] ?? null)
                          }
                        />
                      </label>

                      <div className="flex flex-col justify-between gap-3">
                        <div>
                          <label
                            htmlFor="p-cover-url"
                            className="block text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase"
                          >
                            Or image URL
                          </label>
                          <input
                            id="p-cover-url"
                            type="text"
                            value={coverUrl}
                            onChange={(e) => setCoverUrl(e.target.value)}
                            placeholder="https://... or /images/..."
                            className="mt-1 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3 py-2 text-xs text-[var(--ink)]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor="p-aspect"
                              className="block text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase"
                            >
                              Aspect
                            </label>
                            <select
                              id="p-aspect"
                              value={coverAspect}
                              onChange={(e) =>
                                setCoverAspect(
                                  e.target.value as
                                    | "landscape"
                                    | "square"
                                    | "portrait"
                                )
                              }
                              className="mt-1 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-2.5 py-2 text-xs text-[var(--ink)]"
                            >
                              <option value="landscape">Landscape</option>
                              <option value="square">Square</option>
                              <option value="portrait">Portrait</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor="p-caption"
                              className="block text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase"
                            >
                              Caption
                            </label>
                            <input
                              id="p-caption"
                              type="text"
                              value={coverCaption}
                              onChange={(e) => setCoverCaption(e.target.value)}
                              placeholder="Main screen"
                              className="mt-1 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-2.5 py-2 text-xs text-[var(--ink)]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {coverPreview && (
                      <div className="mt-4 flex items-start gap-3">
                        <img
                          src={coverPreview}
                          alt="Selected cover preview"
                          className="h-20 w-32 border border-[var(--hairline)] object-cover object-top"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onCoverFileChange(null);
                            if (coverInputRef.current)
                              coverInputRef.current.value = "";
                          }}
                          className="text-xs text-[#b91c1c] underline underline-offset-4"
                        >
                          Remove file
                        </button>
                      </div>
                    )}

                    <div className="mt-4">
                      <label
                        htmlFor="p-gallery"
                        className="block text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase"
                      >
                        Extra Gallery Screenshots (optional)
                      </label>
                      <input
                        id="p-gallery"
                        ref={galleryInputRef}
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) =>
                          setGalleryFiles(Array.from(e.target.files ?? []))
                        }
                        className="mt-1.5 block w-full text-xs text-[var(--ink-muted)] file:mr-3 file:border file:border-[var(--hairline)] file:bg-[var(--paper-soft)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="p-live"
                        className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                      >
                        Live URL (optional)
                      </label>
                      <input
                        id="p-live"
                        type="url"
                        value={liveUrl}
                        onChange={(e) => setLiveUrl(e.target.value)}
                        placeholder="https://example.com"
                        className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p-repo"
                        className="block text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
                      >
                        GitHub URL (optional)
                      </label>
                      <input
                        id="p-repo"
                        type="url"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        placeholder="https://github.com/IRehanKhanI/"
                        className="mt-1.5 w-full border border-[var(--hairline)] bg-[var(--paper-soft)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="ticket-btn disabled:opacity-60"
                    >
                      <Plus size={15} strokeWidth={2} />
                      <span>
                        {submitting ? "Publishing..." : "Publish Project"}
                      </span>
                    </button>
                  </div>
                </form>
              </section>

              {/* Right: Existing Projects & Delete */}
              <section
                className="lg:col-span-5"
                aria-labelledby="existing-heading"
              >
                <h2
                  id="existing-heading"
                  className="tabular border-b border-[var(--hairline)] pb-3 text-sm font-semibold tracking-[0.04em] uppercase"
                >
                  Published Projects ({projects.length})
                </h2>

                {projects.length === 0 ? (
                  <p className="mt-6 text-sm text-[var(--ink-muted)]">
                    No projects yet. Add one using the form on the left.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--hairline)] border-b border-[var(--hairline)]">
                    {projects.map((project) => {
                      const confirming = pendingDeleteId === project.id;
                      const isDeleting = deletingId === project.id;
                      return (
                        <li
                          key={project.id}
                          className="flex items-start gap-4 py-5"
                        >
                          <img
                            src={project.coverImage}
                            alt=""
                            className="h-16 w-24 shrink-0 border border-[var(--hairline)] bg-[var(--paper-muted)] object-cover object-top"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="truncate text-[15px] font-medium text-[var(--ink)]">
                                {project.title}
                              </h3>
                              <span className="tabular shrink-0 text-xs text-[var(--ink-muted)]">
                                {project.year}
                              </span>
                            </div>
                            <p className="tabular mt-0.5 text-xs text-[var(--ink-muted)]">
                              {project.number} · {project.category} ·{" "}
                              {project.screenshots.length} screens
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              {!confirming ? (
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(project.id)}
                                  className="inline-flex items-center gap-1.5 border border-[#b91c1c]/35 px-2.5 py-1 text-xs font-medium text-[#b91c1c] transition-colors duration-150 hover:bg-[#b91c1c] hover:text-white"
                                >
                                  <Trash2 size={12} strokeWidth={1.75} />
                                  Delete
                                </button>
                              ) : (
                                <>
                                  <span className="text-xs text-[#b91c1c]">
                                    Remove permanently?
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() =>
                                      handleDeleteProject(project.id)
                                    }
                                    className="bg-[#b91c1c] px-2.5 py-1 text-xs font-medium text-white disabled:opacity-60"
                                  >
                                    {isDeleting ? "Removing..." : "Confirm"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(null)}
                                    className="border border-[var(--hairline)] px-2.5 py-1 text-xs text-[var(--ink)]"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
