import { GoogleGenAI } from "@google/genai";
import { MatchResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateMatchCommentary = async (result: MatchResult): Promise<string> => {
  try {
    const prompt = `
      You are an excited fighting game announcer (like in Street Fighter or Tekken).
      The match just ended.
      Winner: ${result.winner === 'PLAYER' ? 'The Challenger (Player)' : 'The Dark AI'}.
      Player HP Left: ${result.playerHealthRemaining}%.
      Match Duration: ${result.durationSeconds} seconds.
      Max Combo: ${result.maxCombo} hits.

      Write a short, high-energy paragraph (2-3 sentences) summarizing the fight in Chinese (Simplified).
      If the player used their Ultimate (implied if the fight was short and brutal), mention "终极奥义".
      If the player lost, mock them slightly but encourage them to try again.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "不可思议的战斗！";
  } catch (error) {
    console.error("Error generating commentary:", error);
    return "尘埃落定... 一场传奇的战斗结束了。";
  }
};