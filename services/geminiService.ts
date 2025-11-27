import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const enhanceNote = async (note: string, context: string): Promise<string> => {
  // Offline check
  if (!navigator.onLine) {
    console.log("App is offline. Skipping AI generation.");
    return note;
  }

  if (!ai) {
    console.warn("API Key not found. Returning original note.");
    return note;
  }

  try {
    const model = 'gemini-2.5-flash';
    const prompt = `
      Du bist ein hilfreicher Assistent für eine Kalender-App.
      Bitte formuliere die folgende Notiz professioneller, klarer und etwas detaillierter um.
      Halte dich kurz und prägnant.
      
      Kontext des Termins: ${context}
      Originale Notiz: "${note}"
      
      Antworte nur mit dem verbesserten Text, ohne Anführungszeichen.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    return response.text?.trim() || note;
  } catch (error) {
    console.error("Error enhancing note with Gemini:", error);
    return note;
  }
};

export const suggestTitle = async (description: string): Promise<string> => {
    if (!navigator.onLine) return "Neuer Termin";
    if (!ai) return "Neuer Termin";

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Erstelle einen sehr kurzen Titel (max 3-4 Wörter) für einen Kalendereintrag basierend auf dieser Beschreibung: "${description}". Antworte nur mit dem Titel.`,
        });
        return response.text?.trim() || "Neuer Termin";
    } catch (e) {
        return "Neuer Termin";
    }
}