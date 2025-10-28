# Setup & Run (Quick)

## Server
1. cd server
2. npm install
3. create .env with:
MONGO_URI=your_mongo_uri
OPENAI_API_KEY=your_openai_key (optional)
JWT_SECRET=your_jwt_secret (optional)
4. node index.js

## Client
1. cd client
2. npm install
3. create .env with:
REACT_APP_BACKEND_URL=http://localhost:5000
4. npm start

