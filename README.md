# SNMP Asset Discovery and Query Web Application

A full-stack web application for SNMP asset discovery and query management built with Go (backend) and React (frontend).

## Features

- **SNMP Credentials Management**: Create and manage SNMP v2c and v3 credentials
- **Asset Discovery**: Discover network devices using SNMP
- **Asset Management**: View and manage discovered assets
- **SNMP Queries**: Execute GET and WALK queries on assets with query history

## Tech Stack

### Backend
- Go 1.22+
- net/http for HTTP server
- gosnmp for SNMP operations
- GORM for ORM
- PostgreSQL database

### Frontend
- React 18
- Vite 5.x
- TailwindCSS 3.4.x
- PostCSS 8.4.x
- TypeScript

## Getting Started

### Prerequisites
- Docker and Docker Compose
- Go 1.22+ (for local development)
- Node.js 20+ (for local development)

### Running with Docker Compose

1. Clone the repository:
```bash
git clone <repository-url>
cd snmp-yeniden
```

2. Start all services:
```bash
docker-compose up -d
```

3. Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8080/api

### Local Development

#### Backend

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
go mod download
```

3. Set environment variables (or use defaults):
```bash
export DB_HOST=localhost
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_NAME=snmp_yeniden
export DB_PORT=5432
export PORT=8080
```

4. Run the server:
```bash
go run main.go
```

#### Frontend

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

## API Endpoints

### Credentials
- `GET /api/credentials` - List all credentials
- `POST /api/credentials` - Create a new credential
- `GET /api/credentials/{id}` - Get a credential by ID
- `PUT /api/credentials/{id}` - Update a credential
- `DELETE /api/credentials/{id}` - Delete a credential

### Discovery
- `POST /api/discovery` - Run SNMP discovery on an IP address

### Assets
- `GET /api/assets` - List all assets
- `GET /api/assets/{id}` - Get an asset by ID
- `DELETE /api/assets/{id}` - Delete an asset

### Queries
- `GET /api/assets/{assetId}/queries` - Get all queries for an asset
- `POST /api/assets/{assetId}/queries` - Execute a new query
- `GET /api/queries/{id}` - Get a query by ID
- `DELETE /api/queries/{id}` - Delete a query

## Usage

1. **Create Credentials**: Go to the Credentials page and create SNMP v2c or v3 credentials
2. **Run Discovery**: Go to the Discovery page, select a credential, enter an IP address, and run discovery
3. **View Assets**: View all discovered assets on the Assets page
4. **Query Assets**: Click on an asset to view details and execute SNMP queries (GET or WALK)
5. **View Query History**: All executed queries are stored and displayed in the asset detail page

## License

MIT

