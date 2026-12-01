# adetech-banking

Nigeria's most secure digital banking platform with real-time NIP bank transfers, verified account name lookup, virtual cards, wealth vaults, and interactive mobile onboarding.

## Project Structure
- `AdeTche-banking/` - React + Vite frontend
- `backend/` - Node.js + Express backend with Paystack & Dojah integration

## Local Development

1. Copy `backend/.env.example` to `backend/.env` and set a local `MONGODB_URI` if MongoDB is not using the default local URL.
2. Start the API with `npm run backend`; it listens on port 5000 by default and requires MongoDB.
3. Start the frontend with `npm run frontend`. Its development API URL is configured in `AdeTche-banking/.env.development`.

The production frontend API URL is configured by `AdeTche-banking/.env.production`. Set the Vercel `VITE_API_URL` environment variable to the same Render API URL when configuring Vercel. In Render, configure `MONGODB_URI` with the MongoDB connection string and `CLIENT_URL` with the deployed frontend origin.
