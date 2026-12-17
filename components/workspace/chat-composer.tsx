"use client";

import { useState } from "react";
import { Database, RefreshCw, Send } from "lucide-react";
import {
  INTERACTION_TYPES,
  type InteractionType,
} from "@/types/interaction";
import { INTERACTION_TYPE_LABELS } from "@/lib/utils/format";

export type ComposerMode = "ask" | "log";

export function ChatComposer({
  dealId,
  defaultContactName,
  sendingChat,
  savingInteraction,
  onSendChat,
  onLogInteraction,
}: {
  dealId: string;
  defaultContactName: string;
  sendingChat: boolean;
  savingInteraction: boolean;
  onSendChat: (message: string) => Promise<boolean>;
  onLogInteraction: (payload: {
    dealId: string;
    contactName: string;
    interactionType: InteractionType;
    interactionDate: string;
    meetingNotes: string;
    objections: string;
    competitors: string;
    pricingRequirements: string;
    commitments: string;
    nextAction: string;
  }) => Promise<{ retained: boolean }>;
}) {
  const [mode, setMode] = useState<ComposerMode>("ask");
  const [question, setQuestion] = useState("");

  // Interaction retain state
  const [contactName, setContactName] = useState(defaultContactName);
  const [interactionType, setInteractionType] =
    useState<InteractionType>("pricing_call");
  const [interactionDate, setInteractionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [meetingNotes, setMeetingNotes] = useState("");
  const [objections, setObjections] = useState("");
  const [pricingRequirements, setPricingRequirements] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [commitments, setCommitments] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [showStructured, setShowStructured] = useState(false);

  async function submitQuestion() {
    const trimmed = question.trim();
    if (!trimmed || sendingChat || !dealId) return;
    const ok = await onSendChat(trimmed);
    if (ok) {
      setQuestion("");
    }
  }

  async function handleAskSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitQuestion();
  }

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dealId || meetingNotes.trim().length < 10 || savingInteraction) return;
    const res = await onLogInteraction({
      dealId,
      contactName: contactName.trim() || defaultContactName || "Prospect Contact",
      interactionType,
      interactionDate,
      meetingNotes,
      objections,
      competitors,
      pricingRequirements,
      commitments,
      nextAction,
    });
    // Preserve notes if Hindsight retain failed so user never loses unsaved interaction data
    if (res.retained) {
      setMeetingNotes("");
      setObjections("");
      setPricingRequirements("");
      setCompetitors("");
      setCommitments("");
      setNextAction("");
    }
  }

  return (
    <div className="border-t border-[#DDE0D7] bg-[#EAECE5]/50 p-3.5 space-y-3">
      {/* Mode Switcher: Ask Question vs Log & Retain Interaction */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Composer action mode"
          className="inline-flex border border-[#DDE0D7] bg-white p-0.5 rounded-xs"
        >
          <button
            type="button"
            onClick={() => setMode("ask")}
            aria-pressed={mode === "ask"}
            className={`px-3 py-1 text-xs font-medium rounded-xs transition-colors ${
              mode === "ask"
                ? "bg-[#171916] text-[#F7F7F2]"
                : "text-[#595F56] hover:text-[#171916]"
            }`}
          >
            Ask Assistant (Recall + Reflect)
          </button>
          <button
            type="button"
            onClick={() => setMode("log")}
            aria-pressed={mode === "log"}
            className={`px-3 py-1 text-xs font-medium rounded-xs transition-colors ${
              mode === "log"
                ? "bg-[#C7F36B] text-[#171916] font-semibold"
                : "text-[#595F56] hover:text-[#171916]"
            }`}
          >
            Log Interaction (Save + Retain)
          </button>
        </div>

        <span className="font-mono text-[10px] text-[#595F56]">
          {mode === "ask"
            ? "Questions query memory without writing deal facts"
            : "Logs to database and retains into Hindsight bank"}
        </span>
      </div>

      {mode === "ask" ? (
        <form onSubmit={handleAskSubmit} className="flex flex-col sm:flex-row gap-2">
          <label htmlFor="sales-chat-input" className="visually-hidden">
            Ask DealPulse about this deal
          </label>
          <textarea
            id="sales-chat-input"
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void submitQuestion();
              }
            }}
            placeholder="Ask about past objections, pricing caps, competitors, or prep for the next meeting… (Enter to send)"
            className="flex-1 border border-[#DDE0D7] bg-white px-3 py-2 text-xs sm:text-sm rounded-xs resize-y min-h-[56px]"
          />
          <button
            type="submit"
            disabled={sendingChat || !dealId || question.trim().length < 2}
            className="inline-flex items-center justify-center gap-1.5 border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold text-[#171916] rounded-xs hover:bg-[#b8e858] disabled:opacity-55 sm:self-end min-h-[42px] whitespace-nowrap"
          >
            {sendingChat ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{sendingChat ? "Thinking…" : "Ask DealPulse"}</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleLogSubmit} className="space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label htmlFor="chat-log-contact" className="block text-[11px] font-medium mb-0.5">
                Contact *
              </label>
              <input
                id="chat-log-contact"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs min-h-[36px]"
              />
            </div>
            <div>
              <label htmlFor="chat-log-type" className="block text-[11px] font-medium mb-0.5">
                Type *
              </label>
              <select
                id="chat-log-type"
                value={interactionType}
                onChange={(e) => setInteractionType(e.target.value as InteractionType)}
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs min-h-[36px]"
              >
                {INTERACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {INTERACTION_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="chat-log-date" className="block text-[11px] font-medium mb-0.5">
                Date *
              </label>
              <input
                id="chat-log-date"
                type="date"
                required
                value={interactionDate}
                onChange={(e) => setInteractionDate(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs min-h-[36px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="chat-log-notes" className="block text-[11px] font-medium mb-0.5">
              Interaction Notes * (min 10 characters)
            </label>
            <textarea
              id="chat-log-notes"
              required
              rows={2}
              value={meetingNotes}
              onChange={(e) => setMeetingNotes(e.target.value)}
              placeholder="e.g. Prospect rejected the annual package because it exceeds their $165k approved budget and requested a SOC 2 Type II report."
              className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowStructured((v) => !v)}
              className="font-mono text-[11px] underline text-[#595F56]"
            >
              {showStructured
                ? "Hide structured fields"
                : "+ Add structured fields (objections, pricing, competitors, commitments)"}
            </button>
          </div>

          {showStructured && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                aria-label="Objections"
                value={objections}
                onChange={(e) => setObjections(e.target.value)}
                placeholder="Objections raised…"
                className="border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs"
              />
              <input
                aria-label="Pricing and budget constraints"
                value={pricingRequirements}
                onChange={(e) => setPricingRequirements(e.target.value)}
                placeholder="Pricing / budget caps…"
                className="border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs"
              />
              <input
                aria-label="Competitors mentioned"
                value={competitors}
                onChange={(e) => setCompetitors(e.target.value)}
                placeholder="Competitors mentioned…"
                className="border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs"
              />
              <input
                aria-label="Commitments made"
                value={commitments}
                onChange={(e) => setCommitments(e.target.value)}
                placeholder="Commitments / promises…"
                className="border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs"
              />
              <input
                aria-label="Next action"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="Next action…"
                className="sm:col-span-2 border border-[#DDE0D7] bg-white px-2.5 py-1.5 rounded-xs"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingInteraction || meetingNotes.trim().length < 10}
              className="inline-flex items-center gap-1.5 border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold text-[#171916] rounded-xs hover:bg-[#b8e858] disabled:opacity-55"
            >
              {savingInteraction ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {savingInteraction ? "Saving & Retaining…" : "Log & Retain in Hindsight"}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
