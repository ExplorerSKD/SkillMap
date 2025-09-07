SkillMap Studio (Firebase-Free, Gemini-Powered)

A local-first Next.js application with a beautiful interface, fully functional without Firebase, powered by Google Gemini API for AI features. This project replicates the original app experience but runs entirely locally, using a mock AuthProvider for authentication.

Features

Full-featured SkillMap interface

Local authentication (mocked, no Firebase)

AI-powered features using Gemini API

Responsive header, footer, and mobile menu

Tailwind CSS + Radix UI components for sleek UI

Toast notifications for user feedback

Project Structure
studio-local/
├─ src/
│  ├─ app/
│  │  ├─ gemini/          # Gemini test page
│  │  ├─ login/           # Login page (local auth)
│  │  ├─ page.tsx         # Main home page
│  │  └─ layout.tsx       # Root layout with AuthProvider
│  ├─ components/         # UI components (header, footer, avatars, etc.)
│  ├─ context/            # Local AuthProvider (useAuth)
│  └─ lib/                # Gemini API helper
├─ package.json
└─ .env.local             # GEMINI_API_KEY=your_api_key_here

Getting Started

Clone the repository

git clone <your-repo-url>
cd studio-local


Install dependencies

npm install


Add Gemini API Key

Create .env.local in the project root:

GEMINI_API_KEY=your_google_gemini_api_key


Replace your_google_gemini_api_key with your actual Gemini API key.

Run the app locally

npm run dev


Open in your browser:

http://localhost:3000


Access the Gemini AI page at /gemini

Use the login page to test local authentication

Notes

This version does not use Firebase. All authentication is local for development purposes.

Gemini API features require a valid API key.

Styling uses Tailwind CSS, Radix UI, and Lucide icons.

Dependencies

Next.js 15

React 18

Tailwind CSS

Radix UI

Lucide Icons

GenKit + Google Gemini API

License

This project is licensed under the MIT License.
