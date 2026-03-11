# FishkeepersClub AI Aquarist Toolkit

This is an advanced, AI-powered assistant for aquarium hobbyists, built with Next.js, Genkit, and Firebase.

## Features

- **AI Fish Identification**: Upload a photo to identify species using Gemini 2.0 Flash.
- **Fish Health Analysis**: Get visual health assessments and care recommendations.
- **Care Profiles**: Detailed info on temperament, diet, and tank requirements.
- **Compatibility Checker**: See if different species can live together peacefully.
- **Tank Calculator**: Calculate volume and stocking levels.
- **AI Chat**: Ask follow-up questions to an expert AI aquarist.

## Local Setup

If you have downloaded this project, follow these steps to run it locally:

### 1. Prerequisites
- Node.js (v18 or higher)
- A Firebase project
- A Gemini API Key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory and add your Gemini API key:
```env
GEMINI_API_KEY=your_actual_api_key_here
```

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## Tech Stack
- **Framework**: Next.js 15 (App Router)
- **AI**: Google Genkit with Gemini 2.0 Flash
- **Database/Auth**: Firebase Firestore & Firebase Authentication
- **UI**: Tailwind CSS, ShadCN UI, Lucide Icons
