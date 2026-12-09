import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Bot, HelpCircle, Lightbulb, Send, Sparkles } from 'lucide-react';
import { aiService, assignmentsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Label, Select, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { extractErrorMessage, formatLabel } from '@/utils/format';
import type { AiActionType } from '@/types';

const ACTION_BUTTONS: Array<{ type: AiActionType; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { type: 'HINT', label: 'Give me a hint', icon: Lightbulb },
  { type: 'EXPLAIN', label: 'Explain this concept', icon: Sparkles },
  { type: 'SIMPLIFY', label: 'Explain it more simply', icon: Bot },
  { type: 'GUIDING_QUESTION', label: 'Give me a guiding question', icon: HelpCircle },
  { type: 'UNDERSTAND_MISTAKE', label: 'Help me understand my mistake', icon: AlertTriangle },
];

export const AiAssistantPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<AiActionType>('HINT');
  const [message, setMessage] = useState('');
  const [studentAttempt, setStudentAttempt] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const { data: aiStatus } = useQuery({
    queryKey: ['ai-status'],
    queryFn: aiService.getStatus,
  });

  const { data: assignments } = useQuery({
    queryKey: ['student-assignments'],
    queryFn: assignmentsService.listStudentAssignments,
  });

  const { data: conversations } = useQuery({
    queryKey: ['ai-conversations', selectedAssignmentId],
    queryFn: () => aiService.listConversations(selectedAssignmentId || undefined),
  });

  const activeConversation =
    conversations?.find((c) => c.id === selectedConversationId) || conversations?.[0] || null;

  const sendMutation = useMutation({
    mutationFn: () =>
      aiService.requestHint({
        assignmentId: selectedAssignmentId || undefined,
        conversationId: activeConversation?.id || undefined,
        actionType,
        message,
        studentAttempt: studentAttempt.trim() || undefined,
      }),
    onSuccess: (res) => {
      setErrorBanner(null);
      setMessage('');
      setSelectedConversationId(res.conversationId);
      queryClient.invalidateQueries({ queryKey: ['ai-conversations'] });
    },
    onError: (err) => setErrorBanner(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Guided AI Learning Assistant</h1>
        <p className="text-sm text-slate-500 mt-1">
          Build deep understanding with progressive hints and explanations grounded in faculty-approved materials.
        </p>
      </div>

      {aiStatus && !aiStatus.configured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">External AI Provider Not Configured</p>
            <p className="text-xs text-amber-800 mt-1">
              The server currently has <code>AI_PROVIDER=none</code>. Configure <code>AI_PROVIDER</code> (openai, gemini, or anthropic) and <code>AI_API_KEY</code> in the backend environment to activate live guided responses.
            </p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Controls & History */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Assignment Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Link to Assignment (Optional)</Label>
                <Select
                  value={selectedAssignmentId}
                  onChange={(e) => {
                    setSelectedAssignmentId(e.target.value);
                    setSelectedConversationId(null);
                  }}
                >
                  <option value="">General Enrolled Study Materials</option>
                  {assignments?.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.subject.code} — {a.title}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Conversations</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedConversationId(null)}
              >
                New
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {!conversations || conversations.length === 0 ? (
                <p className="text-xs text-slate-500">No conversations yet.</p>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedConversationId(conv.id)}
                    className={`w-full text-left rounded-lg border p-2.5 text-xs transition-colors ${
                      activeConversation?.id === conv.id
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="font-medium truncate">{conv.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {conv.messages.length} message(s)
                    </p>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Chat & Guided Actions */}
        <Card className="lg:col-span-8 flex flex-col">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bot className="h-5 w-5 text-indigo-600" />
              Guided Learning Workspace
            </CardTitle>
            <CardDescription>
              Intella explains concepts and asks guiding questions — it will not write final assignment answers.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between space-y-5">
            {/* Messages */}
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                  Choose a learning mode below and ask a question about your course concepts.
                </div>
              ) : (
                activeConversation.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-4 text-sm ${
                      m.sender === 'STUDENT'
                        ? 'bg-indigo-600 text-white ml-8'
                        : 'bg-slate-100 text-slate-900 mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-semibold opacity-80">
                        {m.sender === 'STUDENT' ? 'You' : 'Intella Assistant'} · {formatLabel(m.actionType)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    {m.sourceUsed && (
                      <p className="text-[11px] text-slate-500 mt-2">
                        Grounded in approved source: <em>{m.sourceUsed}</em>
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            {errorBanner && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                {errorBanner}
              </div>
            )}

            {/* Mode Selector & Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMutation.mutate();
              }}
              className="space-y-3 pt-3 border-t border-slate-100"
            >
              <div className="flex flex-wrap gap-2">
                {ACTION_BUTTONS.map((btn) => {
                  const Icon = btn.icon;
                  const active = actionType === btn.type;
                  return (
                    <button
                      key={btn.type}
                      type="button"
                      onClick={() => setActionType(btn.type)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {btn.label}
                    </button>
                  );
                })}
              </div>

              {actionType === 'UNDERSTAND_MISTAKE' && (
                <div>
                  <Label>Your Current Reasoning / Attempt (Optional)</Label>
                  <Textarea
                    rows={2}
                    value={studentAttempt}
                    onChange={(e) => setStudentAttempt(e.target.value)}
                    placeholder="Paste your current step or reasoning so Intella can help you spot the conceptual gap..."
                  />
                </div>
              )}

              <div className="flex gap-2">
                <Textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask about a concept, formula, or reasoning step..."
                  required
                />
                <Button type="submit" loading={sendMutation.isPending} className="shrink-0 self-end">
                  <Send className="h-4 w-4" /> Send
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
