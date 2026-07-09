/**
 * assistant.ts
 *
 * Suggested questions are real-world queries a driver would ask about their
 * vehicle manual. They are designed to produce meaningful RAG retrievals from
 * Jarvis when ingested PDF manuals are available.
 *
 * askAssistant() is removed — all answers now come from Jarvis via
 * src/lib/jarvis.ts streamChat().
 */

import type { AssistantMessage } from "./data/types";

/**
 * Suggested question chips shown in the left panel.
 * Each one is a realistic driver question that benefits from RAG retrieval
 * over a vehicle owner's manual.
 */
export const suggestedAssistantQuestions = [
  "What does the amber engine warning light mean and can I keep driving?",
  "What is the recommended tyre pressure for highway driving?",
  "How do I check and top up the engine coolant level?",
  "What should I do if the battery voltage warning appears on the dashboard?",
  "How often should the engine oil be changed and which grade should I use?",
  "What does OBD code P0420 indicate and is it safe to drive?",
  "How do I reset the service reminder light after maintenance?",
  "What are the brake pad replacement intervals for this vehicle?",
] as const;

/**
 * Returns the most recent assistant-role message from the transcript.
 * Used by the read-aloud feature in DriverAssistantChat.
 */
export function getLatestAssistantResponse(
  messages: AssistantMessage[],
): AssistantMessage | undefined {
  return [...messages].reverse().find((message) => message.role === "assistant");
}
