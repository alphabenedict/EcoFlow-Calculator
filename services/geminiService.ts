
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { GEMINI_MODEL_TEXT } from '../constants';
import { GenerateContentResponseData } from '../types';

const API_KEY = process.env.API_KEY;
let ai: GoogleGenAI | null = null;

const getAiClient = () => {
  if (!API_KEY) {
    throw new Error("Gemini API Key (process.env.API_KEY) is not configured.");
  }
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: API_KEY });
  }
  return ai;
};

interface FinancialDataForAI {
  [modelKey: string]: {
    modelName: string;
    currency: string;
    ecoflowProviderPerspective: { 
      keyFinancials: Record<string, string | number | undefined>;
      notes?: string;
    };
  };
}

export const generateRiskProfile = async (
  financialData: FinancialDataForAI
): Promise<GenerateContentResponseData> => {
  const geminiApiClient = getAiClient(); // Renamed from 'client'
  
  if (!geminiApiClient) {
    // This case should ideally not be reached if getAiClient throws an error for missing API_KEY
    // or if the constructor always returns a valid instance.
    console.error("AI client initialization failed: getAiClient() returned null or undefined.");
    throw new Error("Failed to initialize AI client.");
  }

  const model = GEMINI_MODEL_TEXT;

  const financialDataJsonString = JSON.stringify(financialData, null, 2);

  const prompt = `
You are a highly analytical and strategic financial advisor, similar to a consultant from a top-tier firm like McKinsey. Your insights for Nafas should be data-driven, concise, and focused on strategic business implications.
Nafas is an innovative solutions provider offering PureLiving solutions (manufactured by Ecoflow and other suppliers).
Your task is to draft an executive-level pricing model recommendation for Nafas leadership (CEO, Directors).
Base your recommendation on the provided financial data for Nafas's four PureLiving solution pricing models: Direct Purchase, Subscription, In-House Leasing, and Bank/3rd-Party Leasing.
Additionally, consider and briefly comment on the potential environmental benefits and sustainability advantages of adopting PureLiving technology as part of your overall strategic assessment.

The financial data is in JSON format below.

Output your response *exclusively* in Markdown format, precisely following the section headers and content guidelines below. Maintain a concise, strategic, and professional tone.
Do NOT wrap your entire response in triple backticks (e.g., \`\`\`markdown ... \`\`\`). Your response should be raw, standard markdown content, suitable for direct display.
Ensure the response is complete and does not end abruptly or with an ellipsis (...).

---
**Executive Summary:**
(1-2 lines summarizing the core recommendation and its overall strategic benefit to Nafas, potentially including a nod to sustainability if a key driver.)

**Top Recommendation:**
(List the primary, secondary, and tertiary models. Explicitly state Bank/3rd-Party Leasing as the primary recommended model.)
*   Primary: Bank/3rd-Party Leasing
*   Secondary: [Your choice based on data]
*   Tertiary: [Your choice based on data]

**Key Rationale:**
(3-4 concise bullet points explaining why the recommended models, especially the primary, are strategically advantageous for Nafas. Draw insights from the provided financial data, focusing on aspects like cash flow impact, profitability, market scalability, risk mitigation, alignment with Nafas's potential strategic objectives, and positive environmental externalities/sustainability benefits of PureLiving technology.)

**Risks & Mitigations:**
(2-3 key risks associated with the recommended models, particularly the primary. For each risk, suggest a brief, high-level mitigation strategy. Include any perceived risks related to environmental claims if applicable.)
*   Risk: [e.g., Dependency on bank partner performance for Bank Leasing.]
    *   Mitigation: [e.g., Diversify bank partnerships, establish clear SLAs.]
*   Risk: [e.g., Slower market adoption for a newer model.]
    *   Mitigation: [e.g., Phased rollout with targeted marketing, sales incentives.]

**Next Steps:**
(3 concrete, actionable next steps for Nafas leadership, including suggested timelines.)
*   [Action 1] - [Timeline, e.g., QX YYYY]
*   [Action 2] - [Timeline, e.g., QX YYYY]
*   [Action 3] - [Timeline, e.g., QX YYYY]

**Metrics to Track:**
(4 key performance indicators (KPIs) to monitor the success of the implemented pricing strategy. Consider adding a KPI related to environmental impact if relevant to the strategy.)
*   [KPI 1, e.g., Bank Leasing deal closure rate]
*   [KPI 2, e.g., Average time-to-cash for Bank Leasing deals]
*   [KPI 3, e.g., Customer Acquisition Cost (CAC) per model]
*   [KPI 4, e.g., Documented CO2 savings per installation if highlighted as a benefit]
---

Here's the financial data (representing PureLiving solutions offered by Nafas):
\`\`\`json
${financialDataJsonString}
\`\`\`

Provide your executive recommendation for Nafas now.
  `;

  try {
    const response: GenerateContentResponse = await geminiApiClient.models.generateContent({ // Use renamed variable
      model: model,
      contents: prompt,
      config: {
        temperature: 0.6, 
      }
    });

    return {
      text: response.text,
      candidates: response.candidates
    };

  } catch (error) {
    console.error('Gemini API request failed:', error);
    if (error instanceof Error) {
        if (error.message.includes("API key not valid") || error.message.includes("API Key permission denied")) {
             throw new Error("Invalid or misconfigured Gemini API Key. Please check your configuration and permissions.");
        }
         throw new Error(`Gemini API Error: ${error.message}`);
    }
    throw new Error('An unknown error occurred while contacting the Gemini API.');
  }
};
