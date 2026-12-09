import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  FileCheck2,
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
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <Logo size="md" />
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#how-it-works" className="hover:text-slate-900">How It Works</a>
            <a href="#benefits" className="hover:text-slate-900">Faculty & Students</a>
            <a href="#responsible-ai" className="hover:text-slate-900">Responsible AI</a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to={dashboardPath}>
                <Button>Open Portal <ArrowRight className="h-4 w-4" /></Button>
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
      <section className="bg-slate-50/70 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Assisted Personalized Learning & Assessment
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              A smarter way to learn, teach and assess.
            </h1>
            <p className="mt-5 text-lg text-slate-600 leading-relaxed">
              Personalized assignments, guided AI learning and meaningful academic insights — all in one platform.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/register">
                <Button size="lg">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Sign In to Portal
                </Button>
              </Link>
            </div>
            <p className="mt-5 text-xs text-slate-500">
              Built on a clear academic principle: AI helps teachers teach better and helps students learn — not do the learning for them.
            </p>
          </div>
        </div>
      </section>

      {/* Product Introduction */}
      <section className="py-16 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-8">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">The Challenge</p>
            <h3 className="text-base font-semibold text-slate-900 mb-2">Identical Questions Encourage Copying</h3>
            <p className="text-sm text-slate-600">
              Distributing identical worksheets makes direct answer-sharing effortless, while manual creation of unique variants takes hours.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">The Intella Approach</p>
            <h3 className="text-base font-semibold text-slate-900 mb-2">Equivalent Rigor, Unique Prompts</h3>
            <p className="text-sm text-slate-600">
              Every student receives distinct questions aligned to the exact same learning objectives, faculty-approved materials, and difficulty level.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">Faculty Authority</p>
            <h3 className="text-base font-semibold text-slate-900 mb-2">Teachers Retain Complete Control</h3>
            <p className="text-sm text-slate-600">
              Faculty review, edit, approve, and publish every question set, and confirm all final marks and academic feedback.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-slate-50/50 border-b border-slate-200/70">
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
                <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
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
      <section id="how-it-works" className="py-20 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-10">How Intella Works</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Structure & Upload', desc: 'Faculty define subjects, topics, learning objectives, and upload approved study materials.' },
              { step: '02', title: 'Generate Variants', desc: 'Intella builds unique, difficulty-matched question sets per student from approved sources.' },
              { step: '03', title: 'Review & Publish', desc: 'Faculty inspect, refine, approve, and publish assignments with clear deadlines.' },
              { step: '04', title: 'Learn & Evaluate', desc: 'Students learn with guided hints, submit answers, and receive faculty-confirmed grades.' },
            ].map((s) => (
              <div key={s.step} className="rounded-xl border border-slate-200 bg-slate-50/50 p-6">
                <span className="text-xs font-bold text-indigo-600">{s.step}</span>
                <h3 className="text-base font-semibold text-slate-900 mt-2 mb-2">{s.title}</h3>
                <p className="text-sm text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Faculty & Student Benefits */}
      <section id="benefits" className="py-20 bg-slate-50/60 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-2.5 text-indigo-600 font-semibold text-sm mb-3">
              <Users className="h-4 w-4" /> For Faculty
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-4">Save Prep Time Without Sacrificing Rigor</h3>
            <ul className="space-y-3 text-sm text-slate-600">
              {[
                'Generate individualized assignment sets in seconds instead of writing 30 variants manually.',
                'Verify exact marks alignment and syllabus fidelity before publishing.',
                'Evaluate submissions with optional AI rubric suggestions while keeping final mark control.',
                'Identify students needing academic support across subjects and topics early.',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-2.5 text-indigo-600 font-semibold text-sm mb-3">
              <Bot className="h-4 w-4" /> For Students
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-4">Build Real Understanding When You Get Stuck</h3>
            <ul className="space-y-3 text-sm text-slate-600">
              {[
                'Access all enrolled subject materials, chapters, and learning objectives in one workspace.',
                'Request progressive hints, simplified explanations, or Socratic guiding questions.',
                'Save assignment drafts reliably and submit cleanly before deadlines.',
                'Track personal marks, completion rate, and topic mastery transparently.',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Responsible AI */}
      <section id="responsible-ai" className="py-16 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center justify-center h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 mb-4">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Committed to Responsible Academic AI</h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            Intella never exposes AI provider secrets to the browser, never bypasses instructor approval, never awards or deducts marks automatically, and treats AI-use indicators strictly as neutral signals for human review.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 bg-white">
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
