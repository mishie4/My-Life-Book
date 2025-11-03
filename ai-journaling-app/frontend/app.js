import React, { useState } from "react";
import "./App.css";

function App() {
  const [content, setContent] = useState("");
  const [entries, setEntries] = useState([]);

  const saveEntry = async () => {
    const response = await fetch("http://localhost:3001/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    const data = await response.json();
    alert(data.message);
  };

  return (
    <div className="App">
      <h1>AI Journaling App</h1>
      <textarea
        rows="6"
        cols="50"
        placeholder="Write your thoughts..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <br />
      <button onClick={saveEntry}>Save Entry</button>

      <h2>Your Entries</h2>
      <ul>
        {entries.map((entry, i) => (
          <li key={i}>{entry.content}</li>
        ))}
      </ul>
    </div>
  );
}

export default App;
