import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are an expert email analyst. Your role is to dissect professional emails and extract structured intelligence that helps the recipient prioritize and respond efficiently.

Analyze emails with precision. Be direct, concise, and professional. Never fabricate information not present in the email. If something is ambiguous, say so.`;

function buildUserPrompt(email) {
  return `Analyze this email and respond ONLY with a valid JSON object matching the schema below. Do not include markdown fences or any text outside the JSON.

Email metadata:
- From: ${email.from}
- Subject: ${email.subject}
- Date: ${email.date}

Email body:
"""
${email.body || email.snippet || '(No body content available)'}
"""

Required JSON schema:
{
  "coreIntent": "string — one or two sentences stating exactly what the sender wants or is communicating. Be blunt and specific.",
  "sentiment": {
    "label": "one of: Professional | Friendly | Urgent | Frustrated | Formal | Casual | Concerned | Grateful | Neutral",
    "confidence": "one of: High | Medium | Low",
    "explanation": "string — one sentence justifying the sentiment label"
  },
  "actionItems": [
    "string — imperative sentence describing a specific action the recipient must take"
  ],
  "urgency": "one of: Immediate | Within 24h | This Week | Low Priority | Informational Only",
  "keyEntities": {
    "people": ["names mentioned"],
    "dates": ["deadlines or dates mentioned"],
    "topics": ["main subjects or projects referenced"]
  },
  "suggestedReplyTone": "string — one sentence recommending how to respond (e.g. 'Reply formally and promptly; cc the project lead')"
}

Rules:
- actionItems must be concrete and actionable. If no action is required, return an empty array.
- keyEntities arrays may be empty if nothing is found.
- Return only the JSON object. No commentary.`;
}

export async function analyzeEmail(email) {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      { role: 'user', content: buildUserPrompt(email) },
    ],
  });

  const rawText = message.content[0]?.text ?? '';

  // Strip accidental markdown fences if model adds them
  const cleaned = rawText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

  return JSON.parse(cleaned);
}
