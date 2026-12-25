import type { SiteProfile } from "./types";

export const SITE_PROFILE: SiteProfile = {
  name: "Rehan Khan",
  role: "Software, IoT, and 3D builder",
  email: "rehanmodkhn@gmail.com",
  githubUrl: "https://github.com/IRehanKhanI/",
  linkedinUrl: "https://www.linkedin.com/in/irehankhani/",
  tagline: "I build 3D spaces, ESP32 hardware, web apps, and working bench notes.",
  bio: "I like building things that solve an annoying real problem first and look clean second. Sometimes that means a full-stack web or mobile app, sometimes an ESP32 strapped to a sensor on a breadboard, and sometimes a late-night write-up so I remember why a transistor driver finally hit 15 meters.",
  focusAreas: [
    {
      discipline: "3D",
      title: "3D and spatial interfaces",
      detail: "Browser-based room layout editors, interactive Three.js scenes, and Blender studies.",
    },
    {
      discipline: "IoT",
      title: "IoT hardware",
      detail: "ESP32 firmware, HC-SR04 ultrasonic depth sensing, 940nm IR driver stages, and MQTT telemetry streams.",
    },
    {
      discipline: "Web",
      title: "Web and mobile apps",
      detail: "React, Next.js, Django REST, React Native, Flutter, SQLite, MySQL, and Firebase.",
    },
    {
      discipline: "Notes",
      title: "Field notes",
      detail: "Hardware bench write-ups, RAG pipelines from scratch, FAISS vector retrieval, and local LLM experiments.",
    },
  ],
};
