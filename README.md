# FitApp

### Track. Connect. Achieve.

A full-stack fitness tracking and social community platform built with the MERN stack. FitApp lets you log workouts, track nutrition with real USDA food data, connect with other athletes, compete in challenges, and switch seamlessly between minimalist Light and Dark editorial themes.

- **Live Demo:** [https://fitapp-two-ruddy.vercel.app](https://fitapp-two-ruddy.vercel.app)
- **Repository:** [https://github.com/aditya2-code/fitapp.git](https://github.com/aditya2-code/fitapp.git)

---

## Features

### Public Editorial Showcase & Guest Access
- Responsive editorial landing page (`/`) with interactive system showcase tabs
- **7-day Guest Pass** (`POST /api/auth/guest`) allowing instant access with just a name—automatically cleaned up by MongoDB TTL indexing (`guestExpiresAt`)

### Workout Tracking
- Dynamic workout logger supporting multiple exercises per session with sets, reps, and weight tracking
- Pre-populated exercise library with **46 seeded exercises** across 8 muscle groups (`Chest`, `Back`, `Legs`, `Shoulders`, `Arms`, `Core`, `Cardio`, `Full Body`) plus support for custom exercises
- Auto-generates a workout activity post on the social feed whenever a session is logged
- Workout history and an **84-day consistency heatmap** on the dashboard

### Nutrition Tracker
- Food search powered by the **USDA FoodData Central API**
- Automatic macro scaling from per-100g USDA nutrient values to user-specified gram portions
- Meal categorization across `Breakfast`, `Lunch`, `Dinner`, and `Snacks`
- Daily totals for Calories, Protein, Carbohydrates, and Fat with visual macro progress bars and date navigation

### User Profiles & Social Feed
- Customizable profile with fitness goals, physical metrics (`weight` in kg, `height` in cm), and activity timeline
- Profile picture uploads via **Multer** and **Cloudinary** (automatically removing the previous image when updated)
- Follow and unfollow athletes, search athletes by name, create status updates, like, comment, and load more posts with pagination

### Challenges & Notifications
- Create, join, and leave fitness challenges across three scoring metrics: `total_workouts`, `total_minutes`, and `challenge_points`
- Automatic deactivation of challenges past their `endDate`
- Workout submission and ranked challenge leaderboards
- Notification center with read/unread filters, mark-read/clear actions, and unread badge polling (with a backend **Socket.io** room/event layer in `server/utils/socketManager.js`)

### Responsive UI & Light/Dark Theme
- Minimalist editorial design styled with Tailwind CSS (`Orbitron` display headings + `Space Grotesk` body typography)
- Persistent **Light / Dark theme toggle** (`ThemeContext` + CSS custom properties)
- Desktop sub-header pill navigation bar paired with a clean slide-out drawer for mobile view (`hidden md:block`)

---

## Tech Stack

### Frontend (`client/`)
| Technology | Purpose |
|---|---|
| React 19 | UI framework |
| React Router v7 | Client-side routing & protected routes |
| Tailwind CSS v3 | Utility-first styling & responsive layout |
| Axios | HTTP client with JWT request/response interceptors |
| React Hot Toast | Toast notifications |

### Backend (`server/`)
| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express v5 | REST API web framework |
| MongoDB & Mongoose v9 | NoSQL database & schema modeling |
| JSON Web Tokens (`jsonwebtoken`) | Stateless authentication |
| `bcryptjs` | Password hashing |
| Socket.io | Server-side room & real-time event emitter layer |
| Multer & Cloudinary | Profile image upload handling & cloud storage |

### External APIs & Hosting
| Service | Purpose |
|---|---|
| USDA FoodData Central API | Food search and macro nutrient lookup |
| Cloudinary | Profile image hosting and resizing |
| Vercel | Frontend deployment |
| Render | Backend deployment |
| MongoDB Atlas | Cloud database hosting |

---

## Project Structure

```text
fitness/
├── client/                                 # React frontend
│   ├── public/
│   │   ├── _redirects                      # SPA routing config
│   │   └── index.html                      # Google Fonts & document template
│   ├── src/
│   │   ├── api/
│   │   │   ├── axiosConfig.js              # Axios instance + auth interceptors
│   │   │   └── index.js                    # Grouped API client methods
│   │   ├── components/
│   │   │   └── common/
│   │   │       ├── EditorialFooter.jsx     # High-contrast footer & author links
│   │   │       ├── Layout.jsx              # Header, desktop pill nav, mobile drawer
│   │   │       ├── ProtectedRoute.jsx      # Auth route guard
│   │   │       ├── Spinner.jsx             # Loading indicator
│   │   │       └── ThemeToggle.jsx         # Light/Dark theme switcher
│   │   ├── context/
│   │   │   ├── AuthContext.js              # Global auth state & user actions
│   │   │   └── ThemeContext.js             # Persistent Light/Dark theme state
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx             # Public showcase & guest quick-start
│   │   │   ├── Auth/
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   └── RegisterPage.jsx
│   │   │   ├── Dashboard/DashboardPage.jsx
│   │   │   ├── Workout/WorkoutPage.jsx
│   │   │   ├── Nutrition/NutritionPage.jsx
│   │   │   ├── Feed/FeedPage.jsx
│   │   │   ├── Challenges/ChallengesPage.jsx
│   │   │   ├── Notifications/NotificationsPage.jsx
│   │   │   └── Profile/ProfilePage.jsx
│   │   ├── App.js
│   │   ├── index.css
│   │   └── index.js
│   └── tailwind.config.js
│
└── server/                                 # Express backend
    ├── config/
    │   ├── cloudinary.js                   # Cloudinary + Multer storage setup
    │   └── db.js                           # MongoDB connection
    ├── controllers/                        # Route business logic
    │   ├── authController.js
    │   ├── challengeController.js
    │   ├── exerciseController.js
    │   ├── notificationController.js
    │   ├── nutritionController.js
    │   ├── postController.js
    │   ├── userController.js
    │   └── workoutController.js
    ├── middleware/
    │   ├── authMiddleware.js               # JWT Bearer verification
    │   └── uploadMiddleware.js             # Image upload middleware
    ├── models/                             # Mongoose schemas
    │   ├── Challenge.js
    │   ├── Exercise.js
    │   ├── FoodLog.js
    │   ├── Notification.js
    │   ├── Post.js
    │   ├── User.js
    │   └── Workout.js
    ├── routes/                             # Express route definitions
    │   ├── auth.js
    │   ├── challenges.js
    │   ├── exercise.js
    │   ├── notifications.js
    │   ├── nutrition.js
    │   ├── posts.js
    │   ├── user.js
    │   └── workout.js
    ├── seed/
    │   └── exercises.js                    # Seeds 46 default exercises
    ├── utils/
    │   ├── generateToken.js                # JWT helper
    │   └── socketManager.js                # Socket.io room & emit helpers
    └── index.js                            # Server entry point
```

---

## Local Setup Guide

### Prerequisites
Make sure you have the following installed/ready before starting:
- **Node.js** (v18 or higher) and **npm**
- **MongoDB** (either a local MongoDB instance or a free [MongoDB Atlas](https://www.mongodb.com/atlas) connection string)
- **USDA FoodData Central API Key** (free from [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide.html) — required for food search)
- **Cloudinary Account** (free from [Cloudinary](https://cloudinary.com/) — required for profile picture uploads)

### 1. Clone the Repository
```bash
git clone https://github.com/aditya2-code/fitapp.git
cd fitapp
```

### 2. Set Up the Backend (`server/`)
```bash
cd server
npm install
```

Create a `.env` file inside `server/` with the following environment variables:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_random_secret_key
JWT_EXPIRE=7d
USDA_API_KEY=your_usda_fooddata_central_api_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### 3. Seed the Exercise Library
From the `server/` directory, run the seed script once to populate the 46 default exercises in MongoDB:
```bash
node seed/exercises.js
```

### 4. Start the Backend Server
From `server/`:
```bash
# Development mode (auto-restarts with nodemon)
npm run dev

# Or standard start
npm start
```
The API server will run at `http://localhost:5000` (health check at `GET http://localhost:5000/`).

### 5. Set Up and Start the Frontend (`client/`)
Open a second terminal from the project root:
```bash
cd client
npm install
```

Check `client/.env.development` (or create it if missing) so the frontend points to your local backend:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

Start the React development server:
```bash
npm start
```
The app will open at `http://localhost:3000`.

To create a production build of the frontend:
```bash
npm run build
```

---

## API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login existing user |
| POST | `/api/auth/guest` | Create a 7-day guest session |
| GET | `/api/auth/me` | Get current authenticated user |

### Users (`/api/users`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/:id` | Get user profile |
| PUT | `/api/users/:id` | Update own profile |
| POST | `/api/users/:id/upload` | Upload profile picture to Cloudinary |
| POST | `/api/users/:id/follow` | Follow a user |
| DELETE | `/api/users/:id/unfollow` | Unfollow a user |
| GET | `/api/users/search?q=` | Search users by name |

### Workouts & Exercises (`/api/workouts`, `/api/exercises`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/workouts` | Log a workout (also creates a feed post) |
| GET | `/api/workouts/user/:userId` | Get user workouts |
| GET | `/api/workouts/heatmap/:userId` | Get workout dates for consistency heatmap |
| GET | `/api/workouts/:id` | Get single workout |
| PUT | `/api/workouts/:id` | Update workout |
| DELETE | `/api/workouts/:id` | Delete workout |
| GET | `/api/exercises` | Get exercises (optional `?muscleGroup=`) |
| GET | `/api/exercises/:id` | Get single exercise |
| POST | `/api/exercises` | Create custom exercise |
| DELETE | `/api/exercises/:id` | Delete custom exercise |

### Nutrition (`/api/nutrition`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/nutrition/search?q=` | Search food items via USDA API |
| POST | `/api/nutrition/log` | Log a food entry |
| GET | `/api/nutrition/log/:userId/:date` | Get daily food log & totals |
| DELETE | `/api/nutrition/log/:entryId` | Delete food entry |
| GET | `/api/nutrition/summary/:userId` | Get date-range nutrition summary |

### Social Posts (`/api/posts`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/posts` | Create a post |
| GET | `/api/posts/feed` | Get paginated activity feed |
| GET | `/api/posts/user/:userId` | Get user posts |
| GET | `/api/posts/:id` | Get single post |
| PUT | `/api/posts/:id/like` | Toggle like on a post |
| POST | `/api/posts/:id/comment` | Add comment |
| DELETE | `/api/posts/:id/comment/:commentId` | Delete comment |
| DELETE | `/api/posts/:id` | Delete post |

### Challenges (`/api/challenges`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/challenges` | Create challenge |
| GET | `/api/challenges` | Get challenges (optional `?status=`) |
| GET | `/api/challenges/:id` | Get single challenge |
| POST | `/api/challenges/:id/join` | Join challenge |
| DELETE | `/api/challenges/:id/leave` | Leave challenge |
| POST | `/api/challenges/:id/submit` | Submit workout to update score |
| GET | `/api/challenges/:id/leaderboard` | Get ranked leaderboard |
| DELETE | `/api/challenges/:id` | Delete challenge |

### Notifications (`/api/notifications`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notifications` | Get all notifications |
| GET | `/api/notifications/unread-count` | Get unread notification count |
| PUT | `/api/notifications/read-all` | Mark all notifications as read |
| PUT | `/api/notifications/:id/read` | Mark single notification as read |
| DELETE | `/api/notifications/:id` | Delete notification |

---

## Author
Built by **Aditya Suman** — [LinkedIn](https://www.linkedin.com/in/aditya-suman-199432321) · [GitHub](https://github.com/aditya2-code/fitapp.git)
