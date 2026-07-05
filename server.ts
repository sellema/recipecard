import dotenv from "dotenv";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Initialize Gemini Client with standard agent telemetries
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// API Endpoint for AI Brand & Logo assist
app.post("/api/gemini/assist-brand", async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const { prompt, logoImgSrc, cuisineType } = req.body;

    const systemInstruction = 
      "You are an elite gourmet restaurant branding consultant and culinary chef designer. " +
      "Your goal is to suggest a complete premium restaurant visual identity. " +
      "You must suggest: nameAr, nameEn, taglineAr (poetic, high-end Arabic), taglineEn, primaryColor, " +
      "secondaryColor, and a textured visual backgroundStyle (one of: 'slate', 'kraft', 'marble', 'grid', 'leather'). " +
      "If a logo image is supplied, analyze its colors (primary, background, accent) and logo shapes/vibe to align the palette " +
      "and names to it. ALWAYS respond with valid stringified JSON.";

    const queryPrompt = `Provide a full branding identity card for a restaurant of culinary type: "${cuisineType || 'General premium restaurant'}". 
Additional user guidance: ${prompt || 'Suggest a modern classic identity with luxurious alignment.'} 
Assign matching deep rich colors and choose an appropriate elegant card layout texture.`;

    const contents: any[] = [];

    // Check if the user supplied an image logo (Base64)
    if (logoImgSrc && logoImgSrc.startsWith("data:")) {
      const match = logoImgSrc.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1];
        const base64Data = match[2];
        contents.push({
          inlineData: {
            mimeType: mimeType,
            data: base64Data,
          },
        });
      }
    }

    contents.push({ text: queryPrompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["nameAr", "nameEn", "taglineAr", "taglineEn", "primaryColor", "secondaryColor", "backgroundStyle"],
          properties: {
            nameAr: { type: Type.STRING, description: "Elegant Arabic branding name of the restaurant branch." },
            nameEn: { type: Type.STRING, description: "Premium, luxury English name matching the branch." },
            taglineAr: { type: Type.STRING, description: "Exquisite Arabic tagline/motto describing the signature dishes." },
            taglineEn: { type: Type.STRING, description: "Sophisticated short English tagline or signature statement." },
            primaryColor: { type: Type.STRING, description: "Primary hex color code (e.g., #F4D000) for highlights." },
            secondaryColor: { type: Type.STRING, description: "Secondary deep theme color (e.g., #0B1E19 or #0F172A) for backgrounds." },
            backgroundStyle: { 
              type: Type.STRING, 
              description: "Themed background card style. One of: 'slate' (granite/slate), 'kraft' (unbleached paper), 'marble' (classic imperial marble), 'grid' (michelin technical grid), 'leather' (luxurious deep warm aged split)." 
            }
          }
        },
      },
    });

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText.trim()));
  } catch (error: any) {
    console.error("Gemini API Error in /api/gemini/assist-brand:", error);
    res.status(500).json({ error: error.message || "Failed to generate brand identity" });
  }
});

// API Endpoint for AI Review of uploaded maintenance cards / logs
app.post("/api/gemini/review-maintenance", async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const { logs } = req.body;

    if (!logs || !Array.isArray(logs) || logs.length === 0) {
      res.json([]);
      return;
    }

    const systemInstruction = 
      "You are an elite mechanical and engineering maintenance supervisor for Volta specialty coffee bars. " +
      "Your job is to thoroughly review the uploaded maintenance logs and cards. " +
      "You must: " +
      "1. Keep the exact original ID, equipmentId, and date of each log item intact. " +
      "2. Rewrite the technician name and details to be extremely clear and professional (e.g., if it says 'باريستا' or is empty, write 'باريستا المقهى المعتمد' or specify 'فني الصيانة المعتمد'). " +
      "3. Rewrite the maintenance 'notes' into beautiful, highly professional, technical, and detailed Arabic. Expand briefly on the technical actions taken (e.g. if notes say 'تنظيف', rewrite as 'إجراء دورة غسيل عكسي عميق لمجموعات التحضير باستخدام مساحيق معتمدة لضمان جودة الاستخلاص ومجرى المياه'). " +
      "4. Ensure the log 'type' is exactly one of these values: 'تنظيف يومي', 'صيانة دورية', 'إصلاح عطل', 'تغيير قطع غيار' based on what is described. " +
      "ALWAYS return a valid JSON array matching the requested schema exactly.";

    const queryPrompt = `Please review, correct, and completely professionalize the following uploaded maintenance logs:
${JSON.stringify(logs, null, 2)}

Provide the updated logs in full matching the schema structure. Make the notes sound extremely expert and suitable for a high-end specialty coffee brand.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [{ text: queryPrompt }],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ["id", "equipmentId", "equipmentName", "type", "technician", "notes", "date"],
            properties: {
              id: { type: Type.STRING, description: "Must preserve the original id from the log item." },
              equipmentId: { type: Type.STRING, description: "Must preserve the original equipmentId." },
              equipmentName: { type: Type.STRING, description: "Cleaned and standardized name of the machine." },
              type: { 
                type: Type.STRING, 
                description: "Must be exactly one of: 'تنظيف يومي' | 'صيانة دورية' | 'إصلاح عطل' | 'تغيير قطع غيار'" 
              },
              technician: { type: Type.STRING, description: "Enriched or standardized technician name in Arabic." },
              notes: { type: Type.STRING, description: "Enriched, highly detailed, and technical Arabic note explaining the operation." },
              date: { type: Type.STRING, description: "Must preserve the original date." }
            }
          }
        },
      },
    });

    const resultText = response.text || "[]";
    res.json(JSON.parse(resultText.trim()));
  } catch (error: any) {
    console.error("Gemini API Error in /api/gemini/review-maintenance:", error);
    res.status(500).json({ error: error.message || "Failed to review maintenance logs" });
  }
});

// API Endpoint for AI Review & Enrichment of uploaded recipes
app.post("/api/gemini/review-recipes", async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const { recipes } = req.body;

    if (!recipes || !Array.isArray(recipes) || recipes.length === 0) {
      res.json([]);
      return;
    }

    const systemInstruction = 
      "You are an elite culinary advisor and world-class barista master trainer. " +
      "Your goal is to thoroughly review, correct, refine, and professionalize the uploaded recipe cards. " +
      "You must: " +
      "1. Keep original IDs, recipeCode, and brandId intact. " +
      "2. Rewrite product names and category to be consistent. " +
      "3. Standardize and enrich the `arabicName` to sound highly appetizing and elegant in Arabic. " +
      "4. Translate, clean, and professionalize all ingredient names (in `ingredients`) to premium Arabic culinary terms. Standardize units like 'ml', 'gm', 'shot' properly. " +
      "5. Rewrite the barista steps (`steps`) into beautifully ordered, extremely clear, professional, and detailed Arabic instructions. Make them read like a elite barista trainer manual. " +
      "6. Make sure that the storage instructions (`storage`) and serving method (`serving`) are beautifully written in expert Arabic, containing precise, clear quality guidelines. " +
      "7. If other attributes like prepTime, cookingTemp, platingStyleAr, or utensilsAr exist, make sure they are refined and written in clean Arabic. " +
      "8. Set or estimate realistic `calories` count as an integer based on the ingredients list if it is 0 or missing. " +
      "ALWAYS return a valid JSON array of objects matching the Recipe schema exactly.";

    const queryPrompt = `Please review, correct, and completely professionalize the following uploaded recipes:
${JSON.stringify(recipes, null, 2)}

Provide the updated recipes list in full matching the schema structure. Ensure everything is optimized, professional, elegant, and perfectly suitable for a premium hospitality standard.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [{ text: queryPrompt }],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ["id", "productName", "arabicName", "recipeCode", "category", "ingredients", "steps", "storage", "serving", "version", "lastUpdated"],
            properties: {
              id: { type: Type.STRING },
              productName: { type: Type.STRING },
              arabicName: { type: Type.STRING },
              recipeCode: { type: Type.STRING },
              category: { type: Type.STRING },
              imageName: { type: Type.STRING },
              imageSrc: { type: Type.STRING },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["name", "qty"],
                  properties: {
                    name: { type: Type.STRING },
                    qty: { type: Type.STRING }
                  }
                }
              },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } },
              storage: { type: Type.ARRAY, items: { type: Type.STRING } },
              serving: { type: Type.ARRAY, items: { type: Type.STRING } },
              version: { type: Type.STRING },
              lastUpdated: { type: Type.STRING },
              videoUrl: { type: Type.STRING },
              fontSizeMode: { type: Type.STRING },
              calories: { type: Type.INTEGER },
              prepTime: { type: Type.STRING },
              cookingTemp: { type: Type.STRING },
              platingStyleAr: { type: Type.STRING },
              platingStyleEn: { type: Type.STRING },
              utensilsAr: { type: Type.STRING },
              utensilsEn: { type: Type.STRING },
              brandId: { type: Type.STRING }
            }
          }
        },
      },
    });

    const resultText = response.text || "[]";
    res.json(JSON.parse(resultText.trim()));
  } catch (error: any) {
    console.error("Gemini API Error in /api/gemini/review-recipes:", error);
    res.status(500).json({ error: error.message || "Failed to review recipes" });
  }
});

// Configure Vite middleware in development, or serve statically in production
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite HMR...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode from static build...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VOLTA] Server is listening at http://localhost:${PORT}`);
  });
}

setupServer();
