import Anthropic from "@anthropic-ai/sdk";

function getClient() {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "your-api-key-here") {
    throw new Error("ANTHROPIC_API_KEY is not configured");
  }
  return new Anthropic({ apiKey: key });
}

export interface SuggestInput {
  symptoms: string;
  reason?: string;
  patientAge?: number;
  patientGender?: string;
  language?: "ar" | "en";
}

export interface SuggestOutput {
  diagnosisNotes: string;
  prescription: string;
}

export async function suggestMedicalRecord(input: SuggestInput): Promise<SuggestOutput> {
  const client = getClient();

  const langInstruction =
    input.language === "ar"
      ? "Respond in Arabic."
      : "Respond in English or French depending on the language of the symptoms.";

  const patientContext = [
    input.patientAge ? `Age: ${input.patientAge}` : null,
    input.patientGender ? `Gender: ${input.patientGender}` : null,
    input.reason ? `Reason for visit: ${input.reason}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `You are a clinical assistant helping a licensed doctor fill in a medical record.

Patient context:
${patientContext || "Not provided"}

Reported symptoms:
${input.symptoms}

Based on the symptoms above, provide:
1. A concise clinical diagnosis note (2–4 sentences covering likely diagnosis and relevant observations)
2. A treatment and prescription recommendation (medications with dosage and duration, or non-pharmacological advice if appropriate)

${langInstruction}

Respond ONLY with a valid JSON object in this exact format, no extra text:
{
  "diagnosisNotes": "...",
  "prescription": "..."
}

Important: These are AI-generated suggestions. The doctor must review, verify, and adjust before saving.`;

  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 512,
    messages: [{ role: "user", content: prompt }],
  });

  const text = (message.content[0] as any).text as string;

  // Extract JSON robustly — strip any markdown code fences if present
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("AI returned an unexpected format");

  const parsed = JSON.parse(jsonMatch[0]) as SuggestOutput;
  if (!parsed.diagnosisNotes || !parsed.prescription) {
    throw new Error("AI response is missing required fields");
  }

  return parsed;
}
