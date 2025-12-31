import { GoogleGenAI, Type } from "@google/genai";
import { NewsArticle, InsightData } from "../types";

// Initialize Gemini Client
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found. Please set the API_KEY environment variable.");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Searches for news articles using Google Search Grounding.
 * Uses JSON mode to ensure rich titles and metadata are extracted correctly by the model.
 */
export const searchNews = async (keyword: string): Promise<NewsArticle[]> => {
  const ai = getClient();
  
  // Using gemini-3-flash-preview for speed and tool capability
  const modelId = "gemini-3-flash-preview";

  const prompt = `
    Search for the latest news articles about "${keyword}" published within the last 24 hours.
    Select the most relevant and high-quality articles (approx 7-10 items).
    Focus on reputable Korean and International news sources.
    
    Output a JSON list of the articles found.
    For each article, ensure you provide:
    1. 'title': The actual full headline of the article (Translate to Korean if it's in English, or keep as is if appropriate). Do NOT use the domain name as the title.
    2. 'url': The direct link found in the search results.
    3. 'source': The name of the news outlet (e.g. 조선일보, BBC, ZDNet).
    4. 'publishedTime': How long ago it was published (e.g. "2시간 전", "24 mins ago").
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "The actual headline of the news article" },
              url: { type: Type.STRING, description: "The URL link to the article" },
              source: { type: Type.STRING, description: "News source name" },
              publishedTime: { type: Type.STRING, description: "When it was published" }
            },
            required: ["title", "url", "source"]
          }
        }
      },
    });

    const jsonText = response.text;
    
    if (!jsonText) {
        return [];
    }

    const articles = JSON.parse(jsonText) as NewsArticle[];
    return articles;

  } catch (error) {
    console.error("News Search Error:", error);
    // Return empty array on error so UI handles it gracefully
    return [];
  }
};

/**
 * Generates insights and chart data from a list of articles.
 */
export const generateInsights = async (keyword: string, articles: NewsArticle[]): Promise<InsightData> => {
  const ai = getClient();
  const modelId = "gemini-3-flash-preview";

  const articleTitles = articles.map(a => `- ${a.title}`).join("\n");

  const prompt = `
    Analyze the following news headlines about "${keyword}":
    
    ${articleTitles}

    Provide an "AI Insight" summary in Korean.
    1. Summarize the overall trend or main topic in 2-3 sentences.
    2. List 3 key takeaways.
    3. Generate data for a chart. Choose the most appropriate visualization type among 'bar', 'pie', or 'radar'.
       - Use 'bar' for comparing quantities (e.g., Frequency of topics, Number of articles per source).
       - Use 'pie' for proportions/distribution (e.g., Sentiment share, Keyword share).
       - Use 'radar' for multi-attribute scoring (e.g., Innovation vs Regulation vs Market vs Ethics, scored 0-100).
    
    Format the output as JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A brief summary of the news trend." },
            keyPoints: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "3 key bullet points." 
            },
            chartTitle: { type: Type.STRING, description: "Title for the chart." },
            chartType: { type: Type.STRING, enum: ["bar", "pie", "radar"], description: "Type of chart to render." },
            chartData: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Label." },
                  value: { type: Type.NUMBER, description: "Value." },
                },
                required: ["name", "value"]
              }
            }
          },
          required: ["summary", "keyPoints", "chartData", "chartTitle", "chartType"],
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No insight generated");
    
    return JSON.parse(jsonText) as InsightData;

  } catch (error) {
    console.error("Insight Generation Error:", error);
    throw error;
  }
};