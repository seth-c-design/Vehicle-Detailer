
import { GoogleGenAI } from "@google/genai";
import { AspectRatio } from "../types";

const MODEL_NAME = 'gemini-3-pro-image-preview';

/**
 * Validates that an API key is selected via the AI Studio overlay.
 */
export const checkApiKey = async (): Promise<boolean> => {
  const win = window as any;
  if (win.aistudio) {
    return await win.aistudio.hasSelectedApiKey();
  }
  return false;
};

/**
 * Prompts the user to select an API key.
 */
export const requestApiKey = async (): Promise<void> => {
  const win = window as any;
  if (win.aistudio) {
    await win.aistudio.openSelectKey();
  }
};

/**
 * Performs virtual vehicle detailing with background preservation.
 */
export const generateRealism = async (
  base64Image: string,
  mimeType: string,
  aspectRatio: AspectRatio
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Specialized detailing prompt with focus on background preservation
  const prompt = `
    You are a surgical automotive detailing AI. 
    Your goal is to "clean" only the vehicle's interior floor mats and upholstery while leaving EVERYTHING else in the image EXACTLY as it is.

    CORE CONSTRAINTS:
    1. BACKGROUND PRESERVATION: DO NOT touch the car's windows, the roof liner (ceiling), the pillars, the dashboard, or the environment outside/behind the car. These must remain 100% identical to the source.
    2. SURGICAL CLEANING: Target ONLY the floor mats, seats, and carpet. Remove loose debris, crumbs, dust, and pet hair from these specific surfaces.
    3. TEXTURE: Restore the "fresh" look of cleaned rubber or leather ONLY on the seats and floor mats.
    4. HONESTY: Do not hide permanent wear, scratches, or material damage. Only remove "temporary" dirt/debris.
    5. LIGHTING: Do not change the global lighting or color grade of the image. Only optimize the visibility of the cleaned surfaces.

    The final output must look like the original photo, just with a vacuumed floor and wiped-down seats.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image,
            },
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
          imageSize: "2K",
        },
      },
    });

    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      const candidate = candidates[0];
      if (candidate.content && candidate.content.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    }

    throw new Error("Detailed image could not be generated. Please try again.");
  } catch (error) {
    console.error("ProDetail AI Error:", error);
    throw error;
  }
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
};
