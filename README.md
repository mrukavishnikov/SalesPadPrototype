# SalesPad Lead Capture Prototype

Simple prototype demonstrating lead capture and AI-powered email reply workflow.

## Quick Start

```bash
npm install
npm run dev
```

Server runs on `http://localhost:3000`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/lead` | Create a new lead |
| GET | `/lead/:id` | Get lead with messages, jobs, events |
| POST | `/send` | Queue outbound message |
| POST | `/reply` | Simulate prospect reply |
| POST | `/ai/reply` | Generate and queue AI response |
| GET | `/health` | Health check |

## Example Flow

```bash
# 1. Create a lead
curl -X POST http://localhost:3000/lead \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com"}'

# 2. Send outbound message
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{"leadId": "<LEAD_ID>", "body": "Hi John, interested in our product?"}'

# 3. Simulate prospect reply
curl -X POST http://localhost:3000/reply \
  -H "Content-Type: application/json" \
  -d '{"leadId": "<LEAD_ID>", "body": "Yes, tell me more!"}'

# 4. Generate AI reply
curl -X POST http://localhost:3000/ai/reply \
  -H "Content-Type: application/json" \
  -d '{"leadId": "<LEAD_ID>"}'

# 5. View lead with full history
curl http://localhost:3000/lead/<LEAD_ID>
```

## Project Structure

```
src/
├── api/
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Error handling
│   └── routes/          # Endpoint definitions
├── models/              # Data types (Lead, Message, Job, Event)
├── services/            # Business logic (Lead, Message, AI)
├── storage/             # In-memory data store
├── queue/               # Job processor with retry
├── events/              # Event logging
├── config/              # Environment config
└── utils/               # ID generator (uuid v4 currently, may switch to enything else in the future)
```

## Key Features

- **Lead Status Flow**: NEW → CONTACTED → REPLIED → ENGAGED
- **Job Queue**: Retry with exponential backoff (3 attempts)
- **Event Logging**: All actions tracked as events
- **Mock AI**: Template-based responses for testing, production ready AI integration pending

## Production Improvements

| Area | Current | Production                         |
|------|---------|------------------------------------|
| Database | In-memory Map | PostgreSQL + Prisma                |
| Queue | setInterval loop | BullMQ + Redis                     |
| Email | Mock delay | SendGrid + webhooks                |
| SMS | Mock delay | Twilio + webhooks                  |
| AI | Template responses | LangChain + LangGraph |
| Events | Console logs | Sentry, Segment, Google Analytics  |
| Auth | None | JWT + API keys                     |
| Validation | Manual | Zod schemas                        |

## Environment Variables

```env
PORT=3000
AI_MOCK_MODE=true
OPENAI_API_KEY=your-key-here
```
