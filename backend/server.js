// server.js (robust version with detailed logging + fallback saving)
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: "./.env" });

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// quick sanity logs
console.log("🔎 Starting backend...");
console.log("✅ SUPABASE_URL:", SUPABASE_URL);
console.log("✅ SUPABASE_KEY exists:", !!SUPABASE_KEY);
console.log("🤖 GEMINI_API_KEY exists:", !!GEMINI_API_KEY);

// initialize supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Helper: call Gemini REST endpoint (fallback-safe)
async function generateStoryWithGemini(userText, tone = "reflective") {
  if (!GEMINI_API_KEY) {
    throw new Error("No GEMINI_API_KEY in .env");
  }

  // Endpoint used previously in this project; works with API key param
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=" +
    encodeURIComponent(GEMINI_API_KEY);

  // Prompt: keep concise and instruct story under ~120-180 words
  const prompt = `Turn the following short journal note into a short, emotional story (approx 100-160 words) in a ${tone} tone:\n\n${userText}`;

  const body = {
    // the structure follows earlier examples used in this conversation
    prompt: {
      // some endpoints expect "messages" or "instances"; this shape has been used earlier
      // server will attempt to read candidate text at data.candidates[0].content.parts[0].text
      messages: [{ role: "user", content: prompt }],
    },
    // safety / length can be controlled here if needed:
    // maxOutputTokens: 300
  };

  try {
    console.log("🌐 Calling Gemini...");
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // no credentials; key is in URL
    });

    const json = await resp.json();
    console.log("🌐 Gemini raw response:", JSON.stringify(json).slice(0, 1200)); // truncate long logs

    // Try common paths where text may be:
    // - json.candidates[0].content.parts[0].text
    // - json.candidates[0].content[0].text
    // - json.output?.[0]?.content?.[0]?.text
    let story = null;

    // search for possible nested fields
    if (json?.candidates?.[0]?.content?.[0]?.parts?.[0]?.text) {
      story = json.candidates[0].content[0].parts[0].text;
    } else if (json?.candidates?.[0]?.content?.[0]?.text) {
      story = json.candidates[0].content[0].text;
    } else if (json?.candidates?.[0]?.text) {
      story = json.candidates[0].text;
    } else if (json?.output?.[0]?.content?.[0]?.text) {
      story = json.output[0].content[0].text;
    } else if (json?.response?.text) {
      story = json.response.text;
    }

    if (!story) {
      // try other heuristics: flatten object looking for long string
      const flat = JSON.stringify(json);
      const maybe = flat.match(/"text"\s*:\s*"([^"]{60,})"/);
      if (maybe && maybe[1]) story = maybe[1];
    }

    if (!story) {
      console.warn("⚠️ Could not parse story text from Gemini response.");
      throw new Error("No story text found in Gemini response");
    }

    return story;
  } catch (err) {
    // bubble up the original error to be handled by caller
    console.error("🔥 Gemini call error:", err && (err.message || err));
    throw err;
  }
}

// Health route
app.get("/", (req, res) => {
  res.send("Backend healthy ✅");
});

// Main route: create journal entry (generate story then save, but fallback on failure)
app.post("/api/journal", async (req, res) => {
  const start = Date.now();
  try {
    const { user_id = "demo_user", content, tone = "reflective" } = req.body;

    console.log("📩 Received request body:", { user_id, content: content?.slice(0, 200), tone });

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, error: "Content is required" });
    }

    let story = null;
    try {
      story = await generateStoryWithGemini(content, tone);
      console.log("✅ Gemini generated story (len):", story.length);
    } catch (gErr) {
      console.warn("⚠️ Gemini generation failed, will save original entry without story. Error:", gErr.message || gErr);
      story = null; // keep null to indicate fallback
    }

    // Prepare insert object; include 'story' only if we have it (but leaving column allows null)
    const insertObj = { user_id, content, tone, story };

    console.log("💾 Inserting into Supabase:", { ...insertObj, content: content.slice(0, 120) });

    const { data, error } = await supabase.from("entries").insert([insertObj]).select();

    if (error) {
      console.error("❌ Supabase insert Error:", error);
      return res.status(500).json({ success: false, error: "Supabase insert failed", details: error });
    }

    const elapsed = Date.now() - start;
    console.log(`✅ Inserted entry id(s): ${JSON.stringify(data?.map(d => d.id))} (took ${elapsed}ms)`);

    // Return story if present, else return inserted row
    return res.json({
      success: true,
      story,
      data,
    });
  } catch (err) {
    console.error("🔥 /api/journal unexpected error:", err);
    return res.status(500).json({ success: false, error: err.message || String(err) });
  }
});

// Fetch entries (for frontend listing)
app.get("/api/journal", async (req, res) => {
  try {
    const { data, error } = await supabase.from("entries").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error("❌ GET /api/journal error:", err);
    res.status(500).json({ error: err.message || "Failed to fetch entries" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server listening on http://localhost:${PORT}`);
});
