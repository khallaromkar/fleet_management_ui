import type { AssistantMessage } from "./data/types";

export interface AssistantAnswer {
  text: string;
  matchedTopic: "warning-light" | "tyre" | "battery" | "noise" | "fallback";
  confidenceLabel: string;
}

export const suggestedAssistantQuestions = [
  "What should I do if the amber engine light stays on?",
  "What tyre pressure should I use before a highway trip?",
  "How do I handle a weak battery warning?",
  "What should I check when I hear rear suspension noise?",
] as const;

const sampleAnswers: Array<{
  topic: AssistantAnswer["matchedTopic"];
  keywords: string[];
  text: string;
}> = [
  {
    topic: "warning-light",
    keywords: ["warning", "amber", "engine light", "check engine", "diagnostic", "code"],
    text: "Reduce speed, avoid hard acceleration, and keep an eye on temperature. If the light flashes, engine temperature rises, or you feel power loss, stop safely and call the workshop desk. Share the OBD code and current location with operations.",
  },
  {
    topic: "tyre",
    keywords: ["tyre", "tire", "pressure", "psi", "puncture", "sidewall"],
    text: "Check tyres when they are cold, use 32 PSI for the assigned Bolero front tyres, and inspect sidewalls before highway routes. Report cuts, bulges, repeated pressure loss, or puncture repair needs before accepting the next trip.",
  },
  {
    topic: "battery",
    keywords: ["battery", "voltage", "start", "starter", "electrical", "alternator"],
    text: "Switch off non-essential electrical loads, avoid repeated cranking, and share the battery voltage from the diagnostic panel. If voltage drops near 12.0V or the vehicle struggles to start, request workshop support before a long pickup.",
  },
  {
    topic: "noise",
    keywords: ["noise", "rattle", "suspension", "sound", "knock", "vibration"],
    text: "Slow down on uneven roads, listen for whether the sound changes while braking or turning, and inspect tyres visually at the next safe stop. Log a repair report with location, speed, and photo filenames if the rattle continues.",
  },
];

function normalizeQuestion(question: string): string {
  return question.trim().toLowerCase().replace(/\s+/g, " ");
}

export function askAssistant(question: string): AssistantAnswer {
  const normalizedQuestion = normalizeQuestion(question);
  const matchedAnswer = sampleAnswers.find((answer) => answer.keywords.some((keyword) => normalizedQuestion.includes(keyword)));

  if (matchedAnswer) {
    return {
      text: matchedAnswer.text,
      matchedTopic: matchedAnswer.topic,
      confidenceLabel: "Sample answer matched to vehicle guidance",
    };
  }

  return {
    text: "I can answer sample vehicle questions about warning lights, tyre pressure, battery health, or unusual noises. For anything safety-critical, stop in a safe place and call operations or the workshop desk.",
    matchedTopic: "fallback",
    confidenceLabel: "Typed fallback · no network call",
  };
}

export function getLatestAssistantResponse(messages: AssistantMessage[]): AssistantMessage | undefined {
  return [...messages].reverse().find((message) => message.role === "assistant");
}
