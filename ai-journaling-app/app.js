// --- Supabase setup ---
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_KEY = "YOUR_SUPABASE_ANON_KEY";
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- Call Gemini API ---
async function callGemini(prompt) {
  // Replace with your Gemini API call
  const response = await fetch("/api/gemini", { 
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });
  const data = await response.json();
  return data.text;
}

// --- Get style options ---
async function getStyleOptions() {
  const text = document.getElementById("journalInput").value;
  if (!text) return alert("Please write your journal entry first!");

  const styleOptionsDiv = document.getElementById("styleOptions");
  styleOptionsDiv.innerHTML = "";

  const styles = ["poetic", "casual", "diary", "funny"];
  styles.forEach(style => {
    const btn = document.createElement("button");
    btn.className = "style-button";
    btn.textContent = style.charAt(0).toUpperCase() + style.slice(1);
    btn.onclick = () => generateStory(style);
    styleOptionsDiv.appendChild(btn);
  });
}

// --- Generate story ---
async function generateStory(style) {
  const text = document.getElementById("journalInput").value;
  let stylePrompt = "";

  switch (style) {
    case "poetic":
      stylePrompt = "Rewrite my journal in poetic Urdu, as if from a reflective poet.";
      break;
    case "casual":
      stylePrompt = "Rewrite this entry in a simple friendly tone, like a text to a friend.";
      break;
    case "diary":
      stylePrompt = "Make this sound like a page from my diary, honest and simple.";
      break;
    case "funny":
      stylePrompt = "Turn this journal into a funny story with witty comments.";
      break;
  }

  const finalPrompt = `
    You are my journaling assistant.
    Rewrite the following journal entry in first-person, emotional style. ${stylePrompt}
    Entry: ${text}
  `;

  const story = await callGemini(finalPrompt);
  document.getElementById("output").textContent = story;

  // Save to Supabase
  await supabase.from("journal_entries").insert([{
    entry: text,
    style: style,
    story: story,
    created_at: new Date().toISOString()
  }]);

  loadHistory(); // refresh history
}

// --- Load journal history ---
async function loadHistory() {
  const { data } = await supabase
    .from("journal_entries")
    .select("*")
    .order("created_at", { ascending: false });

  const historyDiv = document.getElementById("history");
  historyDiv.innerHTML = "";

  data.forEach(item => {
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
      <strong>${new Date(item.created_at).toLocaleString()}</strong><br>
      <em>Style: ${item.style}</em><br>
      ${item.story.substring(0, 100)}...
      <button class="btn-small" onclick="editEntry(${item.id})">Edit</button>
    `;
    historyDiv.appendChild(div);
  });
}

// --- Edit a journal entry ---
async function editEntry(id) {
  const { data } = await supabase.from("journal_entries").select("*").eq("id", id);
  if (!data.length) return alert("Entry not found");

  const entry = data[0];
  const newText = prompt("Edit your original entry:", entry.entry);
  if (!newText) return;

  await supabase.from("journal_entries").update({ entry: newText }).eq("id", id);
  alert("Entry updated. You can regenerate the story now.");
  loadHistory();
}

// --- Generate monthly chapter ---
async function generateMonthlyChapter() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0,0,0,0);
  const monthEnd = new Date(monthStart);
  monthEnd.setMonth(monthEnd.getMonth() + 1);

  const { data } = await supabase
    .from("journal_entries")
    .select("*")
    .gte("created_at", monthStart.toISOString())
    .lt("created_at", monthEnd.toISOString())
    .order("created_at", { ascending: true });

  if (!data.length) return alert("No entries for this month");

  const allStories = data.map(d => d.story).join("\n\n");

  const prompt = `
    Combine the following stories into a single cohesive monthly chapter in first-person style:
    ${allStories}
  `;
  const chapter = await callGemini(prompt);
  document.getElementById("output").textContent = chapter;
}

// --- Generate yearly book ---
async function generateYearlyBook() {
  const yearStart = new Date();
  yearStart.setMonth(0,1);
  yearStart.setHours(0,0,0,0);
  const yearEnd = new Date(yearStart);
  yearEnd.setFullYear(yearEnd.getFullYear() + 1);

  const { data } = await supabase
    .from("journal_entries")
    .select("*")
    .gte("created_at", yearStart.toISOString())
    .lt("created_at", yearEnd.toISOString())
    .order("created_at", { ascending: true });

  if (!data.length) return alert("No entries for this year");

  const allStories = data.map(d => d.story).join("\n\n");

  const prompt = `
    Combine the following monthly chapters into a yearly book in first-person style:
    ${allStories}
  `;
  const book = await callGemini(prompt);
  document.getElementById("output").textContent = book;
}

// --- Initial load ---
loadHistory();
async function sendMessage() {
  const input = document.getElementById("chatInput").value.trim();
  if (!input) return;

  const historyDiv = document.getElementById("chatHistory");

  // Display user's message
  const userMsg = document.createElement("div");
  userMsg.textContent = `You: ${input}`;
  userMsg.style.marginBottom = "5px";
  userMsg.style.fontWeight = "bold";
  historyDiv.appendChild(userMsg);

  // Clear input
  document.getElementById("chatInput").value = "";

  // Call Gemini API
  const response = await callGemini(input); // Use your existing Gemini call function

  // Display bot's response
  const botMsg = document.createElement("div");
  botMsg.textContent = `Bot: ${response}`;
  botMsg.style.marginBottom = "5px";
  botMsg.style.color = "blue";
  historyDiv.appendChild(botMsg);

  // Scroll to bottom
  historyDiv.scrollTop = historyDiv.scrollHeight;

  // Optional: Save chat to Supabase
  await saveChatToSupabase(input, response);
}

// Example function to save chat (optional)
async function saveChatToSupabase(userMsg, botMsg) {
  try {
    await supabase.from("chat_history").insert([{ message: userMsg, response: botMsg, created_at: new Date() }]);
  } catch (err) {
    console.error("Failed to save chat:", err);
  }
}
// Copy the content of the output div
function copyOutput() {
  const output = document.getElementById("output").textContent;
  if (!output) return alert("Nothing to copy!");
  
  navigator.clipboard.writeText(output)
    .then(() => alert("Copied to clipboard!"))
    .catch(err => console.error("Copy failed:", err));
}

// Share the book content via a shareable link
async function shareOutput() {
  const output = document.getElementById("output").textContent;
  if (!output) return alert("Nothing to share!");

  // Save the book content to Supabase and get a unique ID
  const { data, error } = await supabase
    .from("yearly_books")
    .insert([{ content: output, created_at: new Date() }])
    .select()
    .single();

  if (error) {
    console.error("Failed to save book:", error);
    return alert("Failed to generate shareable link");
  }

  // Create a shareable link
  const bookId = data.id;
  const shareableLink = `${window.location.origin}/shared-book.html?id=${bookId}`;

  // Show the link to the user
  prompt("Shareable Link:", shareableLink);
}
