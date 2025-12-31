<div align="center">

👻 Anonymo Chat 

A sleek, real-time anonymous chat application for the digital void.

<br />

</div>

🌸 About The Project

Anonymo Chat  is a lightweight, immersive chat interface designed for anonymous communication. Built with performance and aesthetics in mind, it features real-time synchronization, persistent identity settings, and a fully responsive "Cyber/Dark" UI that feels right at home in your terminal or browser.

✨ Features

Anonymous Auth: Jump straight in without sign-ups.

Real-time Sync: Powered by Firestore for instant messaging.

Persist State: Your avatar and theme preferences are saved automatically.

Themes: Includes Midnight, Emerald, Sunset, and Cyberpunk presets.

📂 Project Structure

my-app/
├── 📁 src/
│   ├── ⚛️ App.jsx        # Core application logic & UI
│   ├── ⚡ main.jsx       # Entry point
│   └── 🎨 index.css      # Tailwind directives & global styles
├── 🔐 .env               # Firebase configuration keys
├── 📄 index.html         # HTML entry
├── 📦 package.json       # Dependencies
├── 💨 tailwind.config.js # Tailwind configuration
└── ⚡ vite.config.js     # Vite configuration


🚀 Getting Started

Follow these steps to deploy your own instance of the void.

1. Prerequisites

Node.js (v16+)

npm or yarn

2. Installation

Clone the repo and install the dependencies:

# Install dependencies
npm install


3. Firebase Configuration

Go to the Firebase Console.

Create a new project.

Authentication: Enable the Anonymous provider.

Firestore: Create a database in Production mode.

Project Settings: Register a web app and copy the firebaseConfig.

4. Environment Variables

Create a .env file in the root directory and fill in your keys:

VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id


5. Run Locally

npm run dev


🛡️ Firestore Security Rules

To ensure your users' data remains secure while allowing the app to function, add these rules to your Firestore console:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // 🌍 Public Channels
    match /artifacts/{appId}/public/data/{document=**} {
      allow read, write: if request.auth != null;
    }
    
    // 👤 User Settings (Private)
    match /artifacts/{appId}/users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}


<div align="center">

Built with 💜 by *CipherNova*

</div>
