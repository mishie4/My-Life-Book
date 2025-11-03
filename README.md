# WMS — Firebase connection

This project includes a minimal Firebase client setup (Firestore) and some tiny scripts to verify the connection.

Files of interest
- `firebase.js` — initializes the Firebase app and exports `db` (Firestore) as both a named and default export.
- `verify-firebase.js` — reads the `test` collection to verify read access.
- `test-write-delete.js` — writes a temporary document to `test-temp`, reads it back, then deletes it (verifies write/delete permissions).

Quick commands (PowerShell)
```powershell
cd "C:\Users\SamTech\Desktop\WMS"
# Install dependencies (if not already done)
npm install

# Verify read (reads 'test' collection)
npm run verify

# Run write/delete test
npm run test:firebase

# Use Firebase CLI (login)
npm run firebase:login
# or directly: npx firebase login
```

Notes
- The code uses the modular Firebase JS SDK (v9+). `package.json` is set to `"type": "module"` so `import`/`export` works in `.js` files.
- If you want an in-editor DB explorer, consider installing the "Firebase Explorer" or "Firestore Viewer" extensions in VS Code. Tell me and I can install one for you.
