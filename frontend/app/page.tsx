import React from "react";
import { Terminal, Users, Cpu, Code2, ArrowRight, Github } from "lucide-react";

export default function Home() {
  return (
    <div className="relative isolate flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center overflow-hidden px-6 py-12 lg:px-8">
      {/* Dynamic Background Glow Gradients */}
      <div
        className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
        aria-hidden="true"
      >
        <div
          className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-violet-600 to-indigo-700 opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"
          style={{
            clipPath:
              "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)",
          }}
        />
      </div>

      {/* Hero Section Container */}
      <div className="mx-auto max-w-4xl text-center">
        {/* Scaffolding status badge */}
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-violet-400">
          <Terminal className="h-3.5 w-3.5 animate-pulse" />
          Scaffolding Phase Completed
        </div>

        {/* Title */}
        <h1 className="bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-7xl">
          Collaborative Code Editor
        </h1>

        {/* Subtitle */}
        <p className="mt-6 text-lg leading-8 text-slate-400 max-w-2xl mx-auto">
          A high-performance, real-time shared development workspace containerized and ready for integration. Core infrastructures for Next.js, Spring Boot, PostgreSQL, and Redis are fully scaffolded.
        </p>

        {/* Action placeholders */}
        <div className="mt-10 flex items-center justify-center gap-x-6">
          <a
            href="#"
            className="group flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-500/20 transition-all hover:scale-105 hover:from-violet-500 hover:to-indigo-500"
          >
            Enter Workspace
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </a>
          <a
            href="#"
            className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/50 px-5 py-3 text-sm font-semibold text-slate-300 transition-all hover:bg-slate-900 hover:text-white"
          >
            <Github className="h-4 w-4" />
            GitHub Repository
          </a>
        </div>
      </div>

      {/* Infrastructure Core Pillars Mock View (Aesthetics) */}
      <div className="mx-auto mt-20 max-w-5xl sm:mt-24">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {/* Card 1: Frontend */}
          <div className="relative rounded-2xl border border-slate-900 bg-slate-950/40 p-6 backdrop-blur transition-all hover:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
              <Code2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">Next.js 15 App Router</h3>
            <p className="mt-2 text-sm text-slate-400">
              Scaffolded with TypeScript, Tailwind CSS, Zustand, React Query, and environment-driven absolute imports.
            </p>
          </div>

          {/* Card 2: Backend */}
          <div className="relative rounded-2xl border border-slate-900 bg-slate-950/40 p-6 backdrop-blur transition-all hover:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">Spring Boot 3.3 (Java 21)</h3>
            <p className="mt-2 text-sm text-slate-400">
              Clean architecture maven project configured for WebSockets, JPA, security configs, Actuator, and Swagger.
            </p>
          </div>

          {/* Card 3: Cache & Storage */}
          <div className="relative rounded-2xl border border-slate-900 bg-slate-950/40 p-6 backdrop-blur transition-all hover:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">Dockerized Services</h3>
            <p className="mt-2 text-sm text-slate-400">
              PostgreSQL DB and Redis Cache containers structured to deploy and link securely under Docker Compose.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Glow */}
      <div
        className="absolute inset-x-0 top-[calc(100%-13rem)] -z-10 transform-gpu overflow-hidden blur-3xl sm:top-[calc(100%-30rem)]"
        aria-hidden="true"
      >
        <div
          className="relative left-[calc(50%+3rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 bg-gradient-to-tr from-violet-600 to-indigo-700 opacity-15 sm:left-[calc(50%+36rem)] sm:w-[72.1875rem]"
          style={{
            clipPath:
              "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)",
          }}
        />
      </div>
    </div>
  );
}
