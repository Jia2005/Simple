import type { AppLanguage } from "@/i18n";
import { apiRequest } from "./api";

export interface AiApiAction {
  label: string;
  route: string;
  subtitle?: string | null;
}

export interface AiApiReply {
  text: string;
  actions: AiApiAction[];
}

export async function sendAiMessage(message: string, language: AppLanguage = "en") {
  return apiRequest<AiApiReply>("/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message, language }),
  });
}
