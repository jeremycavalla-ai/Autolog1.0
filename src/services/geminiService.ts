import { GoogleGenAI, Type } from "@google/genai";
import { MaintenanceTask } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getMaintenanceSchedule(make: string, model: string, year: number): Promise<MaintenanceTask[]> {
  const prompt = `Génère un carnet d'entretien type pour un véhicule ${make} ${model} de ${year}. 
  Inclus impérativement les tâches courantes comme la vidange, le filtre à air, les bougies, la courroie de distribution, le REMPLACEMENT DES PNEUS et le CHANGEMENT DE LA BATTERIE.
  Donne les intervalles en kilomètres et en mois.
  Réponds uniquement en JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              intervalKm: { type: Type.NUMBER },
              intervalMonths: { type: Type.NUMBER },
            },
            required: ["id", "title", "intervalKm", "intervalMonths"],
          },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Error fetching schedule:", error);
    // Fallback basic schedule
    return [
      { id: "oil", title: "Vidange & Filtre à huile", description: "Entretien standard", intervalKm: 15000, intervalMonths: 12 },
      { id: "air", title: "Filtre à air", description: "Remplacement", intervalKm: 30000, intervalMonths: 24 },
      { id: "tires", title: "Remplacement des Pneus", description: "Vérification et remplacement", intervalKm: 40000, intervalMonths: 48 },
      { id: "battery", title: "Changement de la Batterie", description: "Vérification et remplacement", intervalKm: 0, intervalMonths: 48 },
      { id: "brake", title: "Liquide de frein", description: "Purge et remplacement", intervalKm: 60000, intervalMonths: 24 },
    ];
  }
}
