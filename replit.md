# NEXUS OS

## Overview

NEXUS OS is a real-time multiplayer sci-fi command-center platform featuring global chat, online user presence, and multiplayer mini-games. Built with a React frontend and Express backend, it uses Socket.IO for real-time communication and PostgreSQL for data persistence.

The platform includes:
- Real-time global chat with typing indicators
- Online user list with presence tracking
- Multiplayer games: Tic Tac Toe, Rock Paper Scissors, Pixel Wall, and Battleship
- User profiles with XP, badges, ranks, and game statistics
- Sci-fi themed UI with 3D animated background

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom sci-fi theme (Orbitron, Rajdhani, Inter fonts)
- **3D Graphics**: React Three Fiber with Drei for animated starfield background
- **Animations**: Framer Motion for UI transitions
- **Real-time**: Socket.IO client for WebSocket communication

### Backend Architecture
- **Runtime**: Node.js with Express
- **Real-time**: Socket.IO server for WebSocket handling
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Storage Pattern**: Abstract storage interface (`IStorage`) with in-memory implementation, designed for easy database migration
- **Build System**: Vite for development, esbuild for production server bundling

### Data Flow
1. Client connects via Socket.IO on page load
2. User receives auto-generated username (adjective_noun_number format)
3. Socket events handle chat messages, typing indicators, user presence, and game state
4. Game matchmaking creates rooms and synchronizes state between players

### Key Design Patterns
- **Component Composition**: UI built from composable shadcn/ui primitives
- **Event-Driven Architecture**: Socket.IO events drive all real-time features
- **Separation of Concerns**: Clear split between client (`client/`), server (`server/`), and shared types (`shared/`)

### Directory Structure
```
client/src/
├── components/
│   ├── background/    # 3D starfield scene
│   ├── games/         # Game components (TicTacToe, RPS, PixelWall, Battleship)
│   ├── layout/        # App shell and navigation
│   └── ui/            # shadcn/ui components
├── hooks/             # Custom React hooks
├── lib/               # Utilities (socket client, query client)
└── pages/             # Route components

server/
├── index.ts           # Express app setup
├── routes.ts          # API routes and Socket.IO handlers
├── storage.ts         # Data persistence layer
├── static.ts          # Static file serving
└── vite.ts            # Vite dev server integration

shared/
└── schema.ts          # Drizzle schema and shared TypeScript types
```

## External Dependencies

### Database
- **PostgreSQL**: Primary database (configured via `DATABASE_URL` environment variable)
- **Drizzle ORM**: Type-safe database queries with automatic schema migrations (`npm run db:push`)

### Real-time Communication
- **Socket.IO**: WebSocket library for bidirectional real-time events between client and server

### Third-Party Services
- **DiceBear API**: Avatar generation (`https://api.dicebear.com/7.x/bottts/svg?seed={username}`)

### Development Tools
- **Vite**: Development server with HMR
- **Replit Plugins**: Dev banner, cartographer, and runtime error overlay for Replit environment