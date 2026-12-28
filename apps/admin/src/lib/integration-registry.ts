import { IntegrationCategory } from "@socialapp/db";

export interface IntegrationDefinition {
  key: string;
  label: string;
  category: IntegrationCategory;
  providerName?: "OpenAI" | "Anthropic" | "Replicate" | "Groq" | "Pexels" | "AzureOpenAI";
}

export const INTEGRATION_REGISTRY: IntegrationDefinition[] = [
  { key: "OPENAI_API_KEY", label: "OpenAI", category: "AI_PROVIDER", providerName: "OpenAI" },
  { key: "ANTHROPIC_API_KEY", label: "Anthropic", category: "AI_PROVIDER", providerName: "Anthropic" },
  { key: "REPLICATE_API_TOKEN", label: "Replicate", category: "AI_PROVIDER", providerName: "Replicate" },
  { key: "GEMINI_API_KEY", label: "Google Gemini", category: "AI_PROVIDER" },
  { key: "HF_API_KEY", label: "Hugging Face", category: "AI_PROVIDER" },
  { key: "GROQ_API_KEY", label: "Groq", category: "AI_PROVIDER", providerName: "Groq" },
  { key: "PEXELS_API_KEY", label: "Pexels", category: "AI_PROVIDER", providerName: "Pexels" },
  { key: "AZURE_OPENAI_API_KEY", label: "Azure OpenAI Key", category: "AI_PROVIDER", providerName: "AzureOpenAI" },
  { key: "AZURE_OPENAI_ENDPOINT", label: "Azure OpenAI Endpoint", category: "AI_PROVIDER" },
  { key: "GCP_VERTEX_AI_PROJECT_ID", label: "Vertex AI Project ID", category: "AI_PROVIDER" },
  { key: "GCP_VERTEX_AI_LOCATION", label: "Vertex AI Location", category: "AI_PROVIDER" },
  { key: "RUNWARE_API_KEY", label: "Runware", category: "AI_PROVIDER" },
  { key: "KIE_API_KEY", label: "Kie", category: "AI_PROVIDER" },
  { key: "STRIPE_SECRET_KEY", label: "Stripe", category: "PAYMENTS" },
  { key: "STRIPE_WEBHOOK_SECRET", label: "Stripe webhook", category: "PAYMENTS" },
  { key: "RAZORPAY_KEY_ID", label: "Razorpay", category: "PAYMENTS" },
  { key: "S3_ACCESS_KEY", label: "S3-compatible storage", category: "STORAGE" },
  { key: "META_CLIENT_ID", label: "Meta", category: "SOCIAL_OAUTH" },
  { key: "GOOGLE_CLIENT_ID", label: "Google Business Profile", category: "SOCIAL_OAUTH" },
  { key: "LINKEDIN_CLIENT_ID", label: "LinkedIn", category: "SOCIAL_OAUTH" },
  { key: "TIKTOK_CLIENT_ID", label: "TikTok", category: "SOCIAL_OAUTH" },
];

export function getIntegrationDefinition(key: string) {
  return INTEGRATION_REGISTRY.find((entry) => entry.key === key);
}
