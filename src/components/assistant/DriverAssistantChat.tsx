"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Bot, CarFront, Mic, MicOff, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import {
  ActionButton,
  ConfirmationBanner,
  EmptyState,
  FeedbackToast,
  FormField,
  ResponsiveGrid,
  StatCard,
  StatusBadge,
  TextArea,
} from "@/components/ui/primitives";
import { askAssistant, getLatestAssistantResponse, suggestedAssistantQuestions } from "@/lib/assistant";
import { createAssistantMessage, getRepositoryRecoveryReason, subscribeToDemoState } from "@/lib/data/repository";
import type { AssistantMessage, LetzRydDemoState } from "@/lib/data/types";
import { formatDateTime } from "@/lib/format";

type ReadAloudStatus = "idle" | "speaking" | "unsupported";
type VoiceSupportStatus = "checking" | "supported" | "unsupported";

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorLike {
  error?: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

interface DriverAssistantChatProps {
  initialState: LetzRydDemoState;
  activeDriverId: string;
}

function getAssistantMessages(state: LetzRydDemoState): AssistantMessage[] {
  return [...state.assistantMessages].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

function buildSpeechStatusLabel(voiceStatus: VoiceSupportStatus, synthesisSupported: boolean): string {
  if (voiceStatus === "checking") return "Checking browser voice support";
  if (voiceStatus === "supported" && synthesisSupported) return "Speech input and read-aloud supported";
  if (voiceStatus === "supported") return "Speech input supported · read-aloud unavailable";
  if (synthesisSupported) return "Typed chat ready · read-aloud supported";
  return "Typed chat ready · voice unsupported";
}

function MessageBubble({ message }: { message: AssistantMessage }) {
  const isAssistant = message.role === "assistant";

  return (
    <article className={`flex gap-3 ${isAssistant ? "" : "justify-end"}`}>
      {isAssistant ? (
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-service-assistant/10 text-service-assistant ring-1 ring-service-assistant/20" aria-hidden="true">
          <Bot className="size-5" />
        </span>
      ) : null}
      <div className={`max-w-[84%] rounded-card border p-4 shadow-sm ${isAssistant ? "border-service-assistant/20 bg-service-assistant/5 text-ink-800" : "border-brand-100 bg-brand-600 text-white"}`}>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={isAssistant ? "info" : "brand"}>{isAssistant ? "Sample assistant" : "Driver"}</StatusBadge>
          <span className={`text-xs font-bold ${isAssistant ? "text-ink-500" : "text-white/80"}`}>{formatDateTime(message.createdAt)}</span>
          {message.spoken ? <StatusBadge tone="success">Read aloud</StatusBadge> : null}
        </div>
        <p className={`mt-3 text-sm font-semibold leading-6 ${isAssistant ? "text-ink-700" : "text-white"}`}>{message.text}</p>
        <p className={`mt-2 text-xs font-bold uppercase tracking-[0.14em] ${isAssistant ? "text-service-assistant" : "text-white/70"}`}>{message.source.replace("-", " ")}</p>
      </div>
    </article>
  );
}

export function DriverAssistantChat({ initialState, activeDriverId }: DriverAssistantChatProps) {
  const [state, setState] = useState(initialState);
  const [question, setQuestion] = useState("");
  const [recognizedText, setRecognizedText] = useState("");
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceSupportStatus>("checking");
  const [synthesisSupported, setSynthesisSupported] = useState(false);
  const [readStatus, setReadStatus] = useState<ReadAloudStatus>("idle");
  const [recoveryReason] = useState(() => getRepositoryRecoveryReason());
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToDemoState(setState);
    return unsubscribe;
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const speechWindow = window as SpeechWindow;
      const RecognitionConstructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      setSynthesisSupported("speechSynthesis" in window && typeof window.SpeechSynthesisUtterance !== "undefined");

      if (!RecognitionConstructor) {
        setVoiceStatus("unsupported");
        return;
      }

      const recognition = new RecognitionConstructor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-IN";
      recognition.onresult = (event) => {
        let transcript = "";
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          transcript += event.results[index][0]?.transcript ?? "";
        }
        setRecognizedText(transcript.trim());
        setQuestion(transcript.trim());
      };
      recognition.onerror = (event) => {
        setConfirmation(`Voice input stopped: ${event.error ?? "browser speech recognition error"}. Typed chat is still available.`);
        setIsListening(false);
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      setVoiceStatus("supported");
    }, 0);

    return () => {
      window.clearTimeout(timer);
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const activeDriver = useMemo(() => state.drivers.find((driver) => driver.id === activeDriverId), [activeDriverId, state.drivers]);
  const assignedVehicle = useMemo(() => activeDriver?.assignedVehicleId ? state.vehicles.find((vehicle) => vehicle.id === activeDriver.assignedVehicleId) : undefined, [activeDriver, state.vehicles]);
  const diagnostic = useMemo(() => assignedVehicle ? state.diagnosticReadings.find((reading) => reading.vehicleId === assignedVehicle.id) : undefined, [assignedVehicle, state.diagnosticReadings]);
  const messages = useMemo(() => getAssistantMessages(state), [state]);
  const latestAssistantResponse = useMemo(() => getLatestAssistantResponse(messages), [messages]);
  const driverQuestionCount = messages.filter((message) => message.role === "driver").length;
  const sampleAnswerCount = messages.filter((message) => message.role === "assistant").length;
  const voiceLabel = buildSpeechStatusLabel(voiceStatus, synthesisSupported);

  async function submitQuestion(nextQuestion: string, source: "typed" | "speech") {
    const trimmedQuestion = nextQuestion.trim();
    if (!trimmedQuestion) {
      setConfirmation("Type or dictate a vehicle question before sending it to the sample assistant.");
      return;
    }

    setIsSubmitting(true);
    setConfirmation(null);

    try {
      await createAssistantMessage({
        role: "driver",
        text: trimmedQuestion,
        source,
      });

      const answer = askAssistant(trimmedQuestion);
      await createAssistantMessage({
        role: "assistant",
        text: answer.text,
        source: "sample-response",
      });

      setQuestion("");
      setRecognizedText("");
      setConfirmation(`${answer.confidenceLabel}: ${answer.matchedTopic.replace("-", " ")}.`);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion(question, recognizedText && question.trim() === recognizedText.trim() ? "speech" : "typed");
  }

  function toggleListening() {
    if (voiceStatus !== "supported" || !recognitionRef.current) {
      setConfirmation("Speech recognition is not supported in this browser. Typed chat remains fully available.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    setConfirmation(null);
    setRecognizedText("");
    recognitionRef.current.start();
    setIsListening(true);
  }

  function readLatestResponse() {
    if (!latestAssistantResponse) {
      setConfirmation("Ask a question first, then the latest sample answer can be read aloud.");
      return;
    }

    if (!synthesisSupported) {
      setReadStatus("unsupported");
      setConfirmation("Speech synthesis is not supported in this browser. The written sample answer remains available.");
      return;
    }

    if (readStatus === "speaking") {
      window.speechSynthesis.cancel();
      setReadStatus("idle");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(latestAssistantResponse.text);
    utterance.lang = "en-IN";
    utterance.onend = () => setReadStatus("idle");
    utterance.onerror = () => {
      setReadStatus("idle");
      setConfirmation("Read-aloud stopped unexpectedly; the text answer is still available.");
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setReadStatus("speaking");
  }

  return (
    <div className="space-y-6">
      {recoveryReason ? <ConfirmationBanner title="Workspace data recovered" description={recoveryReason} tone="warning" /> : null}
      {confirmation ? <FeedbackToast message={confirmation.startsWith("Type") || confirmation.includes("unsupported") || confirmation.includes("stopped") ? "Assistant notice" : "Sample answer ready"} detail={confirmation} tone={confirmation.startsWith("Type") || confirmation.includes("unsupported") || confirmation.includes("stopped") ? "warning" : "success"} /> : null}

      <ResponsiveGrid columns={4}>
        <StatCard label="Active driver" value={activeDriver?.name.split(" ")[0] ?? "Unknown"} tone="info" icon={CarFront} trend="Driver scoped" helper="Assistant context stays in the driver workspace." />
        <StatCard label="Assigned vehicle" value={assignedVehicle?.registrationNumber ?? "Unassigned"} tone="brand" icon={CarFront} trend={assignedVehicle?.model ?? "Vehicle needed"} />
        <StatCard label="OBD codes" value={String(diagnostic?.diagnosticCodes.length ?? 0)} tone={(diagnostic?.diagnosticCodes.length ?? 0) ? "warning" : "success"} icon={AlertTriangle} trend="Diagnostic scan" />
        <StatCard label="Sample answers" value={String(sampleAnswerCount)} tone="info" icon={Sparkles} trend={`${driverQuestionCount} question(s)`} />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[0.72fr_1.28fr]">
        <div className="space-y-6">
          <PageSection
            title="Voice support status"
            description="Speech recognition and read-aloud are progressively enabled with browser feature detection. Typed chat is always the baseline path."
            requirements={["REQ-driver-assistant-001", "ADR-005"]}
            actions={<StatusBadge tone={voiceStatus === "supported" ? "success" : voiceStatus === "checking" ? "info" : "warning"}>{voiceLabel}</StatusBadge>}
          >
            <div className="space-y-3">
              <ConfirmationBanner
                title={voiceStatus === "supported" ? "Microphone controls available" : "Typed fallback available"}
                description={voiceStatus === "supported" ? "Tap Start voice input, review the recognized editable text, then send the sample question." : "This browser does not expose speech recognition here, so the assistant keeps the typed composer active."}
                tone={voiceStatus === "supported" ? "success" : "warning"}
              />
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <ActionButton type="button" variant={isListening ? "danger" : "secondary"} onClick={toggleListening} aria-pressed={isListening}>
                  {isListening ? <MicOff className="size-4" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
                  {isListening ? "Stop listening" : "Start voice input"}
                </ActionButton>
                <ActionButton type="button" variant="secondary" onClick={readLatestResponse} aria-pressed={readStatus === "speaking"}>
                  {readStatus === "speaking" ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
                  {readStatus === "speaking" ? "Cancel read aloud" : "Read latest answer"}
                </ActionButton>
              </div>
              <div className="rounded-control border border-service-assistant/20 bg-service-assistant/5 p-4 text-sm leading-6 text-ink-700">
                <p className="font-bold text-ink-950">Read-aloud indicator: {readStatus === "speaking" ? "speaking" : readStatus === "unsupported" ? "not supported" : "idle"}</p>
                <p className="mt-1">Recognized text is editable before submit: {recognizedText ? <span className="font-bold text-service-assistant">“{recognizedText}”</span> : "nothing captured yet."}</p>
              </div>
            </div>
          </PageSection>

          <PageSection
            title="Suggested questions"
            description="Chips are deterministic prompts for the sample lookup; no AI or network call is made."
            requirements={["REQ-driver-assistant-001", "REQ-vehicles-001"]}
          >
            <div className="flex flex-wrap gap-2">
              {suggestedAssistantQuestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="rounded-full border border-service-assistant/20 bg-white px-3 py-2 text-left text-xs font-bold text-service-assistant shadow-sm transition hover:bg-service-assistant/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  onClick={() => setQuestion(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </PageSection>
        </div>

        <PageSection
          title="Vehicle assistant chat"
          description="Ask typed or spoken sample questions and receive deterministic vehicle guidance from the local lookup table."
          requirements={["REQ-driver-assistant-001", "REQ-experience-001"]}
          actions={<StatusBadge tone="info">No real AI/network calls</StatusBadge>}
        >
          <div className="flex max-h-[36rem] flex-col gap-4 overflow-y-auto rounded-card border border-ink-100 bg-ink-50/70 p-4" aria-live="polite" aria-label="Driver assistant transcript">
            {messages.length ? messages.map((message) => <MessageBubble key={message.id} message={message} />) : <EmptyState title="Ask the vehicle assistant" description="Use a suggested question, type your own, or dictate if this browser supports speech recognition." icon={Bot} />}
            {isSubmitting ? (
              <div className="flex items-center gap-3 rounded-control border border-service-assistant/20 bg-white p-4 text-sm font-bold text-service-assistant">
                <Sparkles className="size-5 animate-pulse" aria-hidden="true" />
                Looking up a local sample answer…
              </div>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="sticky bottom-20 mt-4 grid gap-3 rounded-card border border-service-assistant/20 bg-white p-4 shadow-card lg:static" aria-label="Ask driver vehicle assistant">
            <FormField label="Editable question" htmlFor="assistant-question" required hint="Recognized speech appears here too, so drivers can correct it before sending.">
              <TextArea id="assistant-question" name="question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about warning lights, tyre pressure, battery health, or vehicle noise" />
            </FormField>
            <div className="flex flex-wrap gap-3">
              <ActionButton type="submit" disabled={isSubmitting}>
                <Send className="size-4" aria-hidden="true" />
                {isSubmitting ? "Sending" : "Send question"}
              </ActionButton>
              <ActionButton type="button" variant="secondary" onClick={() => setQuestion(recognizedText)} disabled={!recognizedText}>
                <Mic className="size-4" aria-hidden="true" />
                Use recognized text
              </ActionButton>
            </div>
          </form>
        </PageSection>
      </div>
    </div>
  );
}
