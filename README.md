# 2048 Game - Next.js Implementation

A modern, responsive implementation of the popular 2048 puzzle game built with Next.js 15, TypeScript, Tailwind CSS, and Framer Motion.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd 2048-app/my-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

## 🎮 Gameplay Instructions

### Objective
Combine tiles with the same number to reach the **2048** tile and win the game!

### How to Play

1. **Movement Controls**
   - **Arrow Keys**: ↑ ↓ ← → 
   - **WASD Keys**: W (up), A (left), S (down), D (right)
   - **Touch/Swipe**: Drag on the board in any direction
   - **Mouse**: Click and drag on the board

2. **Game Rules**
   - Tiles slide in the chosen direction until they hit a wall or another tile
   - When two tiles with the same number touch, they merge into one
   - Each merge increases your score by the value of the merged tile
   - After each move, a new tile (2 or 4) appears randomly on the board
   - The game ends when the board is full and no moves are possible

3. **Winning & Losing**
   - **Win**: Create a tile with the number 2048
   - **Lose**: No more moves available (board is full)

### Game Features

- **Configurable Board Size**: Choose from 3×3, 4×4, 5×5, 6×6, or 8×8
- **Score Tracking**: Real-time score display based on merged tiles
- **Visual Feedback**: Smooth animations for tile movement and merging
- **Audio Effects**: Optional sound effects for tile spawning and merging
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## 🏗️ Technical Implementation

### Architecture Overview

The application follows modern React patterns with a clean separation of concerns:

```
my-app/
├── app/
│   ├── components/          # React components
│   │   ├── Game2048.tsx    # Main game component
│   │   ├── BackgroundMusic.tsx # Audio controls
│   │   └── BackgroundFX.tsx    # Visual effects
│   ├── lib/
│   │   └── game2048.ts     # Pure game logic
│   ├── layout.tsx          # App layout & metadata
│   ├── page.tsx            # Landing page
│   └── globals.css         # Global styles
├── public/
│   └── icons/              # App icons
└── package.json
```

### Core Technologies

- **Next.js 15**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Framer Motion**: Smooth animations and transitions
- **Web Audio API**: Dynamic sound generation

### Game Logic (`app/lib/game2048.ts`)

The game logic is implemented using functional programming principles:

#### Key Functions

- `createEmptyBoard(size)`: Creates an empty game board
- `addRandomTile(board)`: Adds a random 2 or 4 tile to empty positions
- `move(board, direction)`: Handles tile movement and merging
- `canMove(board)`: Checks if any moves are possible
- `step(state, direction)`: Executes a complete game move

#### Data Structures

```typescript
interface GameState {
  board: Board;           // 2D array representing the game grid
  score: number;          // Current score
  won: boolean;           // Win condition
  over: boolean;          // Game over condition
  lastSpawn?: Position;   // Last spawned tile position
  lastMerged?: Position[]; // Last merged tile positions
}

interface MoveResult {
  board: Board;           // Updated board after move
  scoreGained: number;    // Points earned from merges
  moved: boolean;         // Whether any tiles moved
  mergedPositions?: Position[]; // Positions where merges occurred
}
```

### Performance Optimizations

1. **Input Throttling**: Prevents rapid-fire moves during animations
2. **Reduced Motion Support**: Respects user's motion preferences
3. **Efficient Animations**: Uses CSS transforms and opacity for smooth performance
4. **Memoized Components**: Prevents unnecessary re-renders
5. **Web Audio Optimization**: Lightweight sound generation without external files

### Animation System

The game uses Framer Motion for smooth, performant animations:

- **Tile Movement**: Layout animations for natural sliding
- **Merge Effects**: Ghost tiles that animate to merge targets
- **Spawn Animation**: Scale-in effect for new tiles
- **Button Interactions**: Subtle hover and tap feedback

### Responsive Design

- **Mobile-First**: Touch-friendly controls and sizing
- **Flexible Layout**: Adapts to different screen sizes
- **Gesture Support**: Native swipe/drag interactions
- **Accessibility**: Keyboard navigation and screen reader support

## 🎨 Customization

### Styling
The game uses Tailwind CSS with a custom color scheme:
- **Primary**: Sky blue to fuchsia gradient
- **Tiles**: Progressive color scale from light blue to purple
- **UI Elements**: Consistent shadow and border radius

### Audio
Background music and sound effects are generated using Web Audio API:
- **Ambient Music**: Pentatonic scale arpeggios
- **Spawn Sound**: High-frequency sine wave
- **Merge Sound**: Lower-frequency triangle wave

### Board Sizes
Easily add new board sizes by modifying the size options in `Game2048.tsx`:

```typescript
{[3,4,5,6,8].map(v => <option key={v} value={v}>{v} x {v}</option>)}
```

## 🚀 Deployment

### Vercel (Recommended)
1. Push code to GitHub
2. Connect repository to Vercel
3. Deploy automatically

### Other Platforms
The app can be deployed to any platform that supports Next.js:
- Netlify
- AWS Amplify
- Railway
- DigitalOcean App Platform

## 🧪 Development

### Code Quality
- **TypeScript**: Full type safety
- **ESLint**: Code linting and formatting
- **Functional Programming**: Pure functions and immutable data
- **Component Architecture**: Reusable, composable components

### Testing Considerations
While no tests are included in this implementation, the architecture supports:
- Unit tests for game logic functions
- Component tests for UI interactions
- Integration tests for game flow
- E2E tests for complete user journeys

## 📱 Browser Support

- **Modern Browsers**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Mobile**: iOS Safari 14+, Chrome Mobile 90+
- **Features**: Web Audio API, CSS Grid, ES2020+

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request


---

**Enjoy playing 2048!** 🎮
