
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { ExtractionResult, TranslationResult } from "../types";

// Note: API key is automatically injected via process.env.API_KEY
const getAIClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export async function extractTextFromImage(base64Image: string): Promise<ExtractionResult> {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
          },
        },
        {
          text: `Act as an expert paleographer and historian. 
          1. Extract the exact text from this manuscript. 
          2. Identify the script or language used.
          3. Provide a brief historical context or meaning.
          4. Output the result as a JSON object with properties: "originalText", "detectedScript", "confidence" (0-1), and "historicalContext".`
        }
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          originalText: { type: Type.STRING },
          detectedScript: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          historicalContext: { type: Type.STRING },
        },
        required: ["originalText", "detectedScript", "confidence"],
      },
    },
  });

  try {
    return JSON.parse(response.text || '{}') as ExtractionResult;
  } catch (e) {
    throw new Error("Failed to parse extraction results.");
  }
}

export async function translateText(text: string, targetLanguage: string): Promise<TranslationResult> {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Translate this ancient/historical text into modern ${targetLanguage}. 
    Preserve cultural context, nuance, and historical significance. 
    Original Text: "${text}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translatedText: { type: Type.STRING },
          targetLanguage: { type: Type.STRING },
        },
        required: ["translatedText", "targetLanguage"],
      },
    },
  });

  try {
    return JSON.parse(response.text || '{}') as TranslationResult;
  } catch (e) {
    throw new Error("Failed to translate text.");
  }
}

export async function generateSpeech(text: string): Promise<Uint8Array> {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Read this text clearly and professionally: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio data received.");
  return decode(base64Audio);
}

// Helper: Implement Base64 decoding manually as per instructions
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper: Implement Audio Data decoding as per instructions
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
