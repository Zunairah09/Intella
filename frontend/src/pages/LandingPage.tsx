import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const dashboardPath = user?.role === 'FACULTY' ? '/faculty' : '/student';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <Logo size="md" />
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-slate-900 transition-colors">
              Faculty & Students
            </a>
            <a href="#responsible-ai" className="hover:text-slate-900 transition-colors">
              Responsible AI
            </a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to={dashboardPath}>
                <Button>
                  Open Portal <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost">Log In</Button>
                </Link>
                <Link to="/register">
                  <Button>Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-50/70 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Assisted Personalized Learning & Assessment
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                A smarter way to learn, teach and assess.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Personalized assignments, guided AI learning and meaningful academic insights — all in one platform.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/register">
                  <Button size="lg" className="px-7">
                    Get Started <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg" className="px-6">
                    Sign In to Portal
                  </Button>
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200/80 grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <p className="text-xs font-semibold text-slate-900">Unique Variants</p>
                  <p className="text-xs text-slate-500 mt-0.5">Equal rigor per student</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Guided Hints</p>
                  <p className="text-xs text-slate-500 mt-0.5">Never gives full answers</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Faculty Control</p>
                  <p className="text-xs text-slate-500 mt-0.5">Approve & grade all work</p>
                </div>
              </div>
            </div>

            {/* Hero Showcase Image */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl shadow-slate-200/60">
                <div className="overflow-hidden rounded-xl bg-slate-100 aspect-[16/10]">
                  <img
                    src="/images/hero-intella.jpg"
                    alt="INTELLA modern academic analytics workspace"
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Floating Precision Card */}
                <div className="mt-3 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-6 sm:right-6 rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur-md p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Layers className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Same Learning Objective · Distinct Student Questions
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Grounded strictly in faculty-approved PDFs and lecture notes
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shrink-0 self-start sm:self-center">
                    <CheckCircle2 className="h-3 w-3" /> Faculty Verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Philosophy Strip */}
      <section className="py-14 border-b border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">The Challenge</p>
            <h3 className="text-base font-semibold text-slate-900 mb-2">Identical Questions Encourage Copying</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Distributing identical worksheets makes direct answer-sharing effortless, while manually authoring unique variants takes hours.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">The Intella Approach</p>
            <h3 className="text-base font-semibold text-slate-900 mb-2">Equivalent Rigor, Unique Prompts</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every student receives distinct questions aligned to the exact same learning objectives, approved materials, and difficulty level.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">Faculty Authority</p>
            <h3 className="text-base font-semibold text-slate-900 mb-2">Teachers Retain Complete Control</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Faculty review, edit, approve, and publish every question set, and confirm all final marks and academic feedback.
            </p>
          </div>
        </div>
      </section>

      {/* Visual Split Showcase: Faculty & Student Portals */}
      <section id="benefits" className="py-20 bg-slate-50/60 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Faculty Row */}
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-md">
                <div className="overflow-hidden rounded-xl aspect-[16/10] bg-slate-100">
                  <img
                    src="/images/faculty-workflow.jpg"
                    alt="Faculty reviewing personalized assignments on tablet and laptop"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Users className="h-3.5 w-3.5" /> Faculty Portal
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Save Prep Time Without Sacrificing Academic Rigor
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Manage subjects, curriculum chapters, approved PDFs, personalized question approval, and final mark evaluations from one calm workspace.
              </p>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  'Generate individualized assignment variants per student in seconds.',
                  'Inspect, edit, regenerate, and approve every question before publishing.',
                  'Review submissions with optional rubric suggestions while keeping final mark control.',
                  'Spot students needing academic support across subjects and topics early.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Student Row */}
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700">
                <GraduationCap className="h-3.5 w-3.5" /> Student Portal
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Build Real Understanding When You Get Stuck
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Access curated course materials, complete personalized assignments with reliable draft saving, and use guided hints to master core ideas.
              </p>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  'Browse enrolled subjects, chapters, learning objectives, and approved materials.',
                  'Ask for progressive hints, simpler explanations, or Socratic guiding questions.',
                  'Save drafts safely and submit cleanly before deadlines.',
                  'Track personal marks, completion rate, and topic mastery transparently.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-md">
                <div className="overflow-hidden rounded-xl aspect-[16/10] bg-slate-100">
                  <img
                    src="/images/student-learning.jpg"
                    alt="University student studying with notebook and laptop in bright modern library"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Everything Needed for Authentic Assessment</h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">
              Purpose-built workflows connecting curriculum structure, approved study materials, personalized assignments, and real-time analytics.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: BookOpen,
                title: 'Syllabus & Approved Materials',
                desc: 'Organize Subjects → Chapters → Topics → Learning Objectives and ground every question in faculty-approved PDFs and notes.',
              },
              {
                icon: Sparkles,
                title: 'Personalized Question Sets',
                desc: 'Generate conceptual, scenario, problem-solving, and application questions tailored per student at calibrated difficulty.',
              },
              {
                icon: FileCheck2,
                title: 'Faculty Review & Approval Gate',
                desc: 'Preview every student’s version, regenerate or edit individual items, and publish only after explicit approval.',
              },
              {
                icon: Bot,
                title: 'Guided AI Learning Assistant',
                desc: 'Students ask for progressive hints, simpler explanations, and guiding questions—never full assignment answers.',
              },
              {
                icon: BarChart3,
                title: 'Real-Time Progress & Analytics',
                desc: 'Track completion rates, subject/topic mastery, overdue work, and students who may benefit from early support.',
              },
              {
                icon: ShieldCheck,
                title: 'Supporting AI-Use Indicators',
                desc: 'Non-accusatory review signals assist faculty inspection without automated mark deductions or false certainty.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-200 hover:shadow-md transition-all"
                >
                  <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mb-1.5">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How Intella Works */}
      <section id="how-it-works" className="py-20 bg-slate-50/50 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">How Intella Works</h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              A clear, four-stage workflow designed around faculty control and student comprehension.
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Structure & Upload', desc: 'Faculty define subjects, topics, learning objectives, and upload approved study materials.' },
              { step: '02', title: 'Generate Variants', desc: 'Intella builds unique, difficulty-matched question sets per student from approved sources.' },
              { step: '03', title: 'Review & Publish', desc: 'Faculty inspect, refine, approve, and publish assignments with clear deadlines.' },
              { step: '04', title: 'Learn & Evaluate', desc: 'Students learn with guided hints, submit answers, and receive faculty-confirmed grades.' },
            ].map((s) => (
              <div key={s.step} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-xs font-bold text-indigo-600">
                  {s.step}
                </span>
                <h3 className="text-base font-semibold text-slate-900 mt-3 mb-2">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Responsible AI Contrast Section */}
      <section id="responsible-ai" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-slate-900 text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-200">
                <Lock className="h-3.5 w-3.5" /> Responsible Academic AI
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                “AI helps teachers teach better and helps students learn — not do the learning for them.”
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Intella processes all AI requests server-side, never exposes provider keys, never bypasses instructor approval, never auto-deducts marks, and treats AI-use flags strictly as neutral signals for human review.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
              <Link to="/register">
                <Button size="lg" className="w-full sm:w-auto">
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg" className="w-full sm:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 bg-slate-50/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" showTagline />
          <div className="flex items-center gap-6 text-xs text-slate-500">
            <Link to="/login" className="hover:text-slate-900">Log In</Link>
            <Link to="/register" className="hover:text-slate-900">Create Account</Link>
            <span>© {new Date().getFullYear()} INTELLA Educational Platform</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
