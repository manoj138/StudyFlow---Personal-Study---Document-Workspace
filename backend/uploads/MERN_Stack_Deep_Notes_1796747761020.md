# MERN Stack Deep Notes

## Introduction to MERN

### What is MERN

English
MERN is a full-stack JavaScript combination: MongoDB (database), Express (backend web framework), React (frontend UI library) and Node.js (JavaScript runtime). One language is used from the browser to the server.

Marathi
MERN म्हणजे चार तंत्रज्ञानांचा संच. डेटा MongoDB मध्ये साठतो, Express आणि Node.js सर्व्हर चालवतात आणि React स्क्रीनवर UI दाखवते. सगळीकडे JavaScript वापरली जाते.

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Database | MongoDB | Store data as documents |
| Backend framework | Express | Routing, middleware, APIs |
| Frontend | React | Component-based user interface |
| Runtime | Node.js | Run JavaScript on the server |

### Three Tier Architecture

User → React App → HTTP Request → Express API → Mongoose → MongoDB → JSON Response → UI Update

- Presentation tier: React runs in the browser
- Application tier: Express and Node.js hold the business logic
- Data tier: MongoDB persists the data

> Note: React never connects to MongoDB directly. Database credentials must stay on the server.

### Project Used in These Notes

All examples build one Task Manager app with users, login and tasks.

#### Backend Folders

- `server/src/config` for database and environment setup
- `server/src/models` for Mongoose schemas
- `server/src/controllers` for request handling logic
- `server/src/routes` for URL definitions
- `server/src/middleware` for auth, validation and errors
- `server/src/utils` for helper functions
- `server/src/app.js` for the Express app
- `server/src/server.js` for startup

#### Frontend Folders

- `client/src/api` for the HTTP client
- `client/src/components` for reusable UI
- `client/src/pages` for route screens
- `client/src/context` for global state
- `client/src/hooks` for custom hooks

### Setup Commands

```bash
# Backend
mkdir -p mern-app/server && cd mern-app/server
npm init -y
npm pkg set type=module
npm install express mongoose cors helmet cookie-parser jsonwebtoken bcrypt zod express-rate-limit

# Frontend
cd ..
npm create vite@latest client -- --template react
cd client
npm install
npm install axios react-router
```

## JavaScript Foundations

### Variables and Scope

| Keyword | Scope | Reassign | Hoisting Behaviour |
| --- | --- | --- | --- |
| `var` | Function | Yes | Initialised as `undefined` |
| `let` | Block | Yes | Temporal dead zone |
| `const` | Block | No | Temporal dead zone |

### Closures

English
A closure is a function that remembers variables from the scope where it was created, even after the outer function has finished.

Marathi
Closure म्हणजे आतील function ला बाहेरील function चे variables लक्षात राहतात, बाहेरील function संपल्यानंतरही.

```javascript
function createCounter() {
  let count = 0;
  return () => ++count;
}

const next = createCounter();
console.log(next()); // 1
console.log(next()); // 2
```

### ES6 Features Used Daily

```javascript
const user = { name: 'Asha', role: 'admin', city: 'Nashik' };

// Destructuring and rest
const { name, ...details } = user;

// Spread creates a shallow copy
const updated = { ...user, city: 'Mumbai' };

// Optional chaining and nullish coalescing
const pin = user.address?.pin ?? 'Not available';

// Array methods
const nums = [1, 2, 3, 4];
const doubled = nums.map((n) => n * 2);
const evens = nums.filter((n) => n % 2 === 0);
const total = nums.reduce((sum, n) => sum + n, 0);
```

### Promises and Async Await

English
A Promise represents a future value. It is `pending`, then either `fulfilled` or `rejected`. `async` and `await` let you write asynchronous code in a readable, top-to-bottom style.

Marathi
Promise म्हणजे भविष्यात मिळणाऱ्या उत्तराचे वचन. `await` वापरल्याने उत्तर येईपर्यंत तो function थांबतो, पण बाकीचा program चालू राहतो.

```javascript
async function loadDashboard(userId) {
  try {
    // Independent calls run in parallel
    const [user, tasks] = await Promise.all([getUser(userId), getTasks(userId)]);
    return { user, tasks };
  } catch (error) {
    console.error('Dashboard failed:', error.message);
    throw error;
  }
}
```

| Method | Resolves When | Rejects When |
| --- | --- | --- |
| `Promise.all` | All fulfil | Any one rejects |
| `Promise.allSettled` | All settle | Never |
| `Promise.race` | First settles with success | First settles with failure |
| `Promise.any` | First fulfils | All reject |

## Node.js

### What is Node.js

English
Node.js is a JavaScript runtime built on the V8 engine. It uses an event-driven, non-blocking I/O model, so one main thread can handle many connections.

Marathi
Node.js मुळे JavaScript browser च्या बाहेर चालते. ते एका request साठी थांबून राहत नाही. डेटाबेसचे काम चालू असताना ते दुसऱ्या requests हाताळते.

### Event Loop

Call Stack → Async Operation → libuv or OS → Callback Queue → Event Loop → Call Stack

#### Main Phases

1. Timers: `setTimeout` and `setInterval`
2. Pending callbacks: some deferred system operations
3. Poll: incoming I/O events
4. Check: `setImmediate`
5. Close callbacks: for example socket `close`

#### Execution Order Example

```javascript
import { readFile } from 'node:fs';

readFile(new URL(import.meta.url), () => {
  setTimeout(() => console.log('5 timeout'), 0);
  setImmediate(() => console.log('4 immediate'));
  Promise.resolve().then(() => console.log('3 promise'));
  process.nextTick(() => console.log('2 nextTick'));
  console.log('1 sync');
});
```

> Note: Interview tip. Synchronous code runs first, then `process.nextTick`, then Promise callbacks, then the loop moves on. Top-level ES module code can order `nextTick` and Promises differently.

### Blocking vs Non Blocking

```javascript
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

// Blocking: no other request is served during the read
const a = readFileSync('data.txt', 'utf8');

// Non-blocking: the event loop stays free
const b = await readFile('data.txt', 'utf8');
```

> Note: Heavy CPU work blocks the event loop. Move it to `worker_threads` or a background job queue.

### Modules

| Feature | CommonJS | ES Modules |
| --- | --- | --- |
| Import | `require()` | `import` |
| Export | `module.exports` | `export` |
| Loading | Synchronous | Static analysis, async linking |
| Enable | Default for `.js` without a type | `"type": "module"` in `package.json` |

### Streams

English
Streams process data in small chunks instead of loading everything into memory. The types are Readable, Writable, Duplex and Transform.

Marathi
मोठी file एकदम memory मध्ये न घेता तुकड्या-तुकड्यांनी वाचणे म्हणजे stream.

```javascript
import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';

await pipeline(
  createReadStream('app.log'),
  createGzip(),
  createWriteStream('app.log.gz')
);
```

### npm and package.json

| Item | Meaning |
| --- | --- |
| `dependencies` | Needed in production |
| `devDependencies` | Needed only during development |
| `package-lock.json` | Locks exact versions, commit it |
| `^1.2.3` | Allows newer minor and patch versions |
| `~1.2.3` | Allows newer patch versions only |
| `npm ci` | Clean install from the lock file |

## MongoDB

### Core Concepts

English
MongoDB is a NoSQL document database. Data is stored as BSON documents inside collections. Documents in one collection can have different fields.

Marathi
MongoDB मध्ये डेटा table च्या rows ऐवजी JSON सारख्या documents मध्ये साठतो.

| SQL | MongoDB |
| --- | --- |
| Database | Database |
| Table | Collection |
| Row | Document |
| Column | Field |
| Primary key | `_id` |
| Join | `$lookup` or `populate()` |

> Note: A single BSON document has a maximum size of 16 MB.

### CRUD Operations

```javascript
// Create
db.tasks.insertOne({ title: 'Learn MERN', done: false, priority: 2 });
db.tasks.insertMany([{ title: 'Learn React' }, { title: 'Learn Node' }]);

// Read
db.tasks.find({ done: false }, { title: 1, _id: 0 }).sort({ priority: -1 }).limit(5);
db.tasks.findOne({ title: 'Learn MERN' });

// Update
db.tasks.updateOne({ title: 'Learn MERN' }, { $set: { done: true } });
db.tasks.updateMany({ done: false }, { $inc: { priority: 1 } });

// Delete
db.tasks.deleteOne({ title: 'Learn Node' });
db.tasks.deleteMany({ done: true });
```

### Query Operators

| Operator | Use Case |
| --- | --- |
| `$eq`, `$ne` | Equal, not equal |
| `$gt`, `$gte`, `$lt`, `$lte` | Range comparison |
| `$in`, `$nin` | Match against a list |
| `$and`, `$or`, `$not` | Logical conditions |
| `$exists` | Field presence |
| `$regex` | Pattern matching |
| `$elemMatch` | One array element meets all conditions |

### Update Operators

| Operator | Use Case |
| --- | --- |
| `$set` | Change a field |
| `$unset` | Remove a field |
| `$inc` | Increase or decrease a number |
| `$push` | Add to an array |
| `$addToSet` | Add to an array without duplicates |
| `$pull` | Remove matching array items |

### Data Modeling

#### Embedding vs Referencing

| Factor | Embed | Reference |
| --- | --- | --- |
| Relationship | One-to-few | One-to-many or many-to-many |
| Read pattern | Data read together | Data read separately |
| Growth | Bounded | Unbounded |
| Updates | Rarely duplicated | Shared by many documents |

```javascript
// Embedded
const userDoc = { name: 'Asha', addresses: [{ city: 'Pune', pin: '411001' }] };

// Referenced
const taskDoc = { title: 'Write notes', owner: ObjectId('665f1c2a9b1e8a0012345678') };
```

> Note: Design the schema around how the application queries data.

### Indexes

English
An index is a sorted data structure that lets MongoDB find documents without scanning the whole collection. Indexes speed up reads but add cost to writes and storage.

Marathi
Index हे पुस्तकाच्या अनुक्रमणिकेसारखे असते. संपूर्ण पुस्तक न चाळता थेट योग्य पान सापडते.

```javascript
db.users.createIndex({ email: 1 }, { unique: true });
db.tasks.createIndex({ owner: 1, done: 1, createdAt: -1 });
db.sessions.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 });

db.tasks.find({ owner: userId }).explain('executionStats');
```

| Index Type | Use Case |
| --- | --- |
| Single field | Filter or sort on one field |
| Compound | Filter and sort on several fields |
| Multikey | Array fields |
| Text | Basic keyword search |
| TTL | Auto-delete expiring data |
| Geospatial | Location queries |

> Note: Follow the ESR guideline for compound indexes: Equality, then Sort, then Range. In `explain()`, `COLLSCAN` means a full scan and `IXSCAN` means an index was used.

### Aggregation Pipeline

Documents → $match → $group → $sort → $project → Result

```javascript
db.tasks.aggregate([
  { $match: { done: true } },
  { $group: { _id: '$owner', completed: { $sum: 1 } } },
  { $sort: { completed: -1 } },
  { $limit: 5 },
  { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
  { $unwind: '$user' },
  { $project: { _id: 0, name: '$user.name', completed: 1 } }
]);
```

| Stage | Purpose |
| --- | --- |
| `$match` | Filter documents |
| `$group` | Aggregate by a key |
| `$project` | Shape output fields |
| `$sort` | Order results |
| `$lookup` | Join another collection |
| `$unwind` | Flatten an array |
| `$facet` | Run several pipelines together |

### Transactions and ACID

English
Single-document writes are atomic. Use a multi-document transaction when several documents must succeed or fail together.

Marathi
एकापेक्षा जास्त बदल एकत्र यशस्वी झाले पाहिजेत, नाहीतर सगळे रद्द झाले पाहिजेत, तेव्हा transaction वापरतात.

```javascript
import mongoose from 'mongoose';

async function transfer(fromId, toId, amount) {
  await mongoose.connection.transaction(async (session) => {
    const debit = await Account.updateOne(
      { _id: fromId, balance: { $gte: amount } },
      { $inc: { balance: -amount } },
      { session }
    );
    if (debit.modifiedCount !== 1) throw new Error('Insufficient balance');

    await Account.updateOne({ _id: toId }, { $inc: { balance: amount } }, { session });
  });
}
```

> Note: Transactions need a replica set or sharded cluster. MongoDB Atlas clusters already support them.

### Replication and Sharding

| Concept | Meaning | Goal |
| --- | --- | --- |
| Replication | Copies of data on several servers | High availability |
| Sharding | Data split across servers by a shard key | Horizontal scaling |

## Mongoose

### What is Mongoose

English
Mongoose is an ODM (Object Data Modeling) library. It adds schemas, validation, middleware and a clean query API on top of MongoDB.

Marathi
Mongoose मुळे डेटाला ठरावीक रचना आणि नियम देता येतात.

### Database Connection

File: `server/src/config/db.js`

```javascript
import mongoose from 'mongoose';

export async function connectDB(uri) {
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}
```

### User Model

File: `server/src/models/User.js`

```javascript
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    tokenVersion: { type: Number, default: 0 }
  },
  { timestamps: true }
);

// Hash only when the password changes
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

export default mongoose.model('User', userSchema);
```

> Note: `unique: true` creates a unique index. It is not a validator. A duplicate insert throws error code `11000`.

### Task Model

File: `server/src/models/Task.js`

```javascript
import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    done: { type: Boolean, default: false },
    priority: { type: Number, min: 1, max: 3, default: 2 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

taskSchema.index({ owner: 1, createdAt: -1 });

export default mongoose.model('Task', taskSchema);
```

### Query Methods

```javascript
await Task.create({ title: 'Read', owner: userId });
await Task.find({ owner: userId }).sort('-createdAt').lean();
await Task.findOne({ _id: taskId, owner: userId });
await Task.findOneAndUpdate(
  { _id: taskId, owner: userId },
  { done: true },
  { returnDocument: 'after', runValidators: true }
);
await Task.findOneAndDelete({ _id: taskId, owner: userId });
await Task.countDocuments({ owner: userId, done: false });
```

### Populate and Lean

```javascript
const tasks = await Task.find().populate('owner', 'name email').lean();
```

- `populate()` replaces a referenced id with the actual document using extra queries
- `lean()` returns plain objects, which is faster and lighter for read-only work
- Lean results have no `save()` method and no document methods

### Middleware Types

| Type | Example Hook | Use Case |
| --- | --- | --- |
| Document | `pre('save')` | Hash passwords |
| Query | `pre(/^find/)` | Hide soft-deleted records |
| Aggregate | `pre('aggregate')` | Add a common filter |

> Note: `findOneAndUpdate` does not trigger `save` hooks.

## Express.js

### What is Express

English
Express is a minimal web framework for Node.js. It provides routing and a middleware pipeline for building APIs.

Marathi
Express हा Node.js वर API सोप्या पद्धतीने बनवण्यासाठीचा framework आहे.

### Request Lifecycle

Request → Global Middleware → Router → Auth Middleware → Validation → Controller → DB → Response

### Middleware

English
Middleware is a function with access to `req`, `res` and `next`. It can modify the request, end the response, or pass control forward.

Marathi
Middleware म्हणजे request आणि response यांच्या मधील तपासणी नाके. प्रत्येक नाका request तपासतो आणि पुढे पाठवतो किंवा थांबवतो.

```javascript
export function logger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
}
```

| Type | Example |
| --- | --- |
| Application | `app.use(logger)` |
| Router | `router.use(requireAuth)` |
| Built-in | `express.json()` |
| Third-party | `helmet()`, `cors()` |
| Error handling | Function with four arguments |

> Note: Order matters. If a middleware neither responds nor calls `next()`, the request hangs.

### Request Data

| Property | Source | Example |
| --- | --- | --- |
| `req.params` | URL path | `/tasks/:id` |
| `req.query` | Query string | `?page=2` |
| `req.body` | Request body | JSON payload |
| `req.headers` | HTTP headers | `Authorization` |
| `req.cookies` | Cookies, needs `cookie-parser` | Refresh token |

### App Setup

File: `server/src/app.js`

```javascript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
```

### Server Startup

File: `server/src/server.js`

```javascript
import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';

await connectDB(process.env.MONGO_URI);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => console.log(`API running on port ${PORT}`));

process.on('SIGTERM', () => {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
});
```

### Environment Variables

File: `server/.env`

```bash
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/taskmanager
CLIENT_URL=http://localhost:5173
ACCESS_TOKEN_SECRET=replace_with_long_random_value
REFRESH_TOKEN_SECRET=replace_with_another_long_random_value
NODE_ENV=development
```

```bash
# Run with automatic restart and env loading
node --watch --env-file=.env src/server.js
```

> Note: Never commit `.env` to Git. Add it to `.gitignore`.

### Error Handling

File: `server/src/utils/AppError.js`

```javascript
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
```

File: `server/src/middleware/error.js`

```javascript
import { AppError } from '../utils/AppError.js';

export function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;

  if (err.name === 'ValidationError') status = 400;
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id';
  }
  if (err.code === 11000) {
    status = 409;
    message = 'Duplicate value';
  }
  if (status >= 500) {
    console.error(err);
    message = 'Internal server error';
  }

  res.status(status).json({ success: false, message });
}
```

> Note: Express 5 automatically forwards errors from rejected `async` handlers to the error handler. Express 4 needs `try/catch` with `next(error)` or a wrapper.

### Validation

File: `server/src/middleware/validate.js`

```javascript
import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(new AppError(400, result.error.issues[0].message));
  }
  req.body = result.data;
  next();
};

export const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  password: z.string().min(8).max(72)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const taskSchema = z.object({
  title: z.string().trim().min(1).max(120),
  done: z.boolean().optional(),
  priority: z.number().int().min(1).max(3).optional()
});
```

> Note: Client-side validation improves user experience. Server-side validation provides security.

## REST API Design

### REST Principles

English
REST models your data as resources identified by URLs and acted on with HTTP methods. Each request is stateless and carries everything needed to process it.

Marathi
URL मध्ये वस्तूचे नाव असते आणि HTTP method सांगते की त्या वस्तूचे काय करायचे.

| Method | Endpoint | Action | Idempotent |
| --- | --- | --- | --- |
| GET | `/api/tasks` | List tasks | Yes |
| GET | `/api/tasks/:id` | Read one task | Yes |
| POST | `/api/tasks` | Create a task | No |
| PUT | `/api/tasks/:id` | Replace a task | Yes |
| PATCH | `/api/tasks/:id` | Partial update | Not guaranteed |
| DELETE | `/api/tasks/:id` | Delete a task | Yes |

### Status Codes

| Code | Meaning | When to Use |
| --- | --- | --- |
| 200 | OK | Successful read or update |
| 201 | Created | New resource created |
| 204 | No Content | Successful delete |
| 400 | Bad Request | Invalid input |
| 401 | Unauthorized | Not authenticated |
| 403 | Forbidden | Authenticated but not allowed |
| 404 | Not Found | Resource missing |
| 409 | Conflict | Duplicate data |
| 429 | Too Many Requests | Rate limit hit |
| 500 | Server Error | Unexpected failure |

### Task Controller

File: `server/src/controllers/taskController.js`

```javascript
import Task from '../models/Task.js';
import { AppError } from '../utils/AppError.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listTasks(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  const filter = { owner: req.user.id };
  if (typeof req.query.search === 'string') {
    filter.title = { $regex: escapeRegex(req.query.search), $options: 'i' };
  }

  const [items, total] = await Promise.all([
    Task.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    Task.countDocuments(filter)
  ]);

  res.json({ items, page, pages: Math.ceil(total / limit), total });
}

export async function createTask(req, res) {
  const task = await Task.create({ ...req.body, owner: req.user.id });
  res.status(201).json(task);
}

export async function updateTask(req, res) {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    req.body,
    { returnDocument: 'after', runValidators: true }
  );
  if (!task) throw new AppError(404, 'Task not found');
  res.json(task);
}

export async function deleteTask(req, res) {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
  if (!task) throw new AppError(404, 'Task not found');
  res.status(204).end();
}
```

> Note: Always filter by `owner`. Checking only the task id lets one user access another user's data. This flaw is called IDOR.

### Task Routes

File: `server/src/routes/taskRoutes.js`

```javascript
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate, taskSchema } from '../middleware/validate.js';
import { listTasks, createTask, updateTask, deleteTask } from '../controllers/taskController.js';

const router = Router();
router.use(requireAuth);

router.route('/').get(listTasks).post(validate(taskSchema), createTask);
router.route('/:id').patch(validate(taskSchema.partial()), updateTask).delete(deleteTask);

export default router;
```

### Pagination Strategies

| Strategy | How It Works | Best For |
| --- | --- | --- |
| Offset | `skip` and `limit` | Small data, page numbers |
| Cursor | Query items after the last seen key | Large data, infinite scroll |

## Authentication and Authorization

### Difference

English
Authentication verifies who you are. Authorization decides what you are allowed to do.

Marathi
Authentication म्हणजे तुम्ही कोण आहात हे तपासणे. Authorization म्हणजे तुम्हाला कोणते काम करण्याची परवानगी आहे हे ठरवणे.

### Password Hashing

- Never store plain text passwords
- Hashing is one-way, encryption is reversible
- `bcrypt` adds a salt automatically
- `bcrypt` only uses the first 72 bytes of a password

### JWT Structure

Header → Payload → Signature

| Part | Content |
| --- | --- |
| Header | Algorithm and token type |
| Payload | Claims such as user id and expiry |
| Signature | Proves the token was not changed |

> Note: A JWT payload is only encoded, not encrypted. Never put passwords or secrets in it.

### Access and Refresh Tokens

Login → Access Token and Refresh Cookie → API Calls → Access Expires → Refresh Endpoint → New Access Token

| Token | Lifetime | Storage |
| --- | --- | --- |
| Access | Short, such as 15 minutes | JavaScript memory |
| Refresh | Longer, such as 7 days | `httpOnly` cookie |

### Auth Controller

File: `server/src/controllers/authController.js`

```javascript
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const isProd = process.env.NODE_ENV === 'production';
const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  path: '/api/auth'
};

const signAccess = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: '15m'
  });

function sendSession(res, user, status = 200) {
  const refresh = jwt.sign(
    { id: user.id, version: user.tokenVersion },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: '7d' }
  );
  res.cookie('refreshToken', refresh, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.status(status).json({
    accessToken: signAccess(user),
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
}

export async function register(req, res) {
  const user = await User.create(req.body);
  sendSession(res, user, 201);
}

export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new AppError(401, 'Invalid email or password');
  }
  sendSession(res, user);
}

export async function refresh(req, res) {
  let payload;
  try {
    payload = jwt.verify(req.cookies.refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    throw new AppError(401, 'Please log in again');
  }

  const user = await User.findById(payload.id);
  if (!user || user.tokenVersion !== payload.version) {
    throw new AppError(401, 'Session revoked');
  }
  sendSession(res, user);
}

export async function logout(req, res) {
  try {
    const { id } = jwt.verify(req.cookies.refreshToken, process.env.REFRESH_TOKEN_SECRET);
    await User.updateOne({ _id: id }, { $inc: { tokenVersion: 1 } });
  } catch {
    // The token is already invalid, so only the cookie needs clearing
  }
  res.clearCookie('refreshToken', cookieOptions);
  res.status(204).end();
}
```

### Auth Middleware

File: `server/src/middleware/auth.js`

```javascript
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new AppError(401, 'Login required'));

  try {
    req.user = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(new AppError(403, 'Access denied'));
  next();
};
```

### Auth Routes

File: `server/src/routes/authRoutes.js`

```javascript
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { register, login, refresh, logout } from '../controllers/authController.js';
import { validate, registerSchema, loginSchema } from '../middleware/validate.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post('/register', limiter, validate(registerSchema), register);
router.post('/login', limiter, validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout', logout);

export default router;
```

### Sessions vs JWT

| Feature | Server Session | JWT |
| --- | --- | --- |
| State | Stored on server | Stored in the token |
| Revocation | Easy | Needs extra logic |
| Scaling | Needs a shared store | Easy to verify anywhere |

## React

### What is React

English
React is a library for building user interfaces from reusable components. When state changes, React re-renders and updates only the necessary parts of the real DOM.

Marathi
React मध्ये संपूर्ण page लहान components मध्ये विभागतात. डेटा बदलला की फक्त आवश्यक भाग update होतो.

### Rendering Process

State Change → Render → Reconciliation → Commit → Browser Paint

### JSX and Components

```jsx
export default function TaskItem({ task, onToggle, onDelete }) {
  return (
    <li>
      <input type="checkbox" checked={task.done} onChange={() => onToggle(task)} />
      <span className={task.done ? 'done' : ''}>{task.title}</span>
      <button onClick={() => onDelete(task._id)}>Delete</button>
    </li>
  );
}
```

#### JSX Rules

- Return one parent element or a fragment `<>...</>`
- Use `className` and `htmlFor`
- Put JavaScript expressions inside `{}`
- Component names start with a capital letter

### Props vs State

| Feature | Props | State |
| --- | --- | --- |
| Owner | Parent component | The component itself |
| Mutable by receiver | No | Yes, through the setter |
| Purpose | Pass data down | Remember changing data |

### Keys

```jsx
{tasks.map((task) => (
  <TaskItem key={task._id} task={task} onToggle={toggle} onDelete={remove} />
))}
```

> Note: Use stable unique ids as keys. Index keys cause bugs when a list is reordered or filtered.

### Hooks

#### Rules of Hooks

- Call hooks only at the top level
- Call hooks only from components or custom hooks
- Custom hook names start with `use`

| Hook | Use Case |
| --- | --- |
| `useState` | Local state |
| `useEffect` | Sync with external systems |
| `useRef` | DOM access or values that do not re-render |
| `useContext` | Read shared data |
| `useReducer` | Complex state transitions |
| `useMemo` | Cache a calculated value |
| `useCallback` | Cache a function reference |

#### useState

```jsx
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);

  const addTwo = () => {
    setCount((c) => c + 1);
    setCount((c) => c + 1);
  };

  return <button onClick={addTwo}>Count: {count}</button>;
}
```

> Note: Never mutate state directly. Create a new object or array. Use the updater form when the new value depends on the old one.

#### useEffect

```jsx
import { useEffect, useState } from 'react';

function Clock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id); // cleanup
  }, []);

  return <p>{time.toLocaleTimeString()}</p>;
}
```

| Dependency Array | Effect Runs |
| --- | --- |
| Not provided | After every render |
| `[]` | After mount |
| `[a, b]` | After mount and when `a` or `b` changes |

> Note: In development, `StrictMode` runs an extra setup and cleanup cycle to expose missing cleanup.

#### useRef

```jsx
import { useEffect, useRef } from 'react';

function SearchBox() {
  const inputRef = useRef(null);
  useEffect(() => inputRef.current.focus(), []);
  return <input ref={inputRef} placeholder="Search" />;
}
```

#### useReducer

```javascript
function taskReducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return action.tasks;
    case 'added':
      return [action.task, ...state];
    case 'updated':
      return state.map((t) => (t._id === action.task._id ? action.task : t));
    case 'removed':
      return state.filter((t) => t._id !== action.id);
    default:
      return state;
  }
}
```

#### Custom Hook

File: `client/src/hooks/useDebounce.js`

```javascript
import { useEffect, useState } from 'react';

export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
```

### Performance

- `React.memo` skips re-rendering when props are unchanged
- `useMemo` and `useCallback` keep values and functions stable
- `lazy` and `Suspense` split code by route
- Virtualise very long lists
- Keep state close to where it is used

```jsx
import { lazy, Suspense } from 'react';

const Reports = lazy(() => import('./pages/Reports.jsx'));

export default function ReportsRoute() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Reports />
    </Suspense>
  );
}
```

> Note: Measure with React DevTools Profiler before optimising. The React Compiler, when enabled, handles much of this memoisation automatically.

## Connecting React and Express

### CORS

English
The browser blocks a page from reading responses from a different origin unless the server allows it. An origin is the protocol, host and port together.

Marathi
React `5173` port वर आणि API `5000` port वर असेल तर browser त्यांना वेगळे मानतो. म्हणून सर्व्हरने CORS द्वारे परवानगी द्यावी लागते.

### API Client

File: `client/src/api/client.js`

```javascript
import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const api = axios.create({ baseURL, withCredentials: true });

let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export function refreshSession() {
  refreshPromise ??= axios
    .post(`${baseURL}/auth/refresh`, null, { withCredentials: true })
    .then(({ data }) => {
      setAccessToken(data.accessToken);
      return data;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.startsWith('/auth/');

    if (error.response?.status === 401 && !isAuthCall && !original._retry) {
      original._retry = true;
      await refreshSession();
      return api(original);
    }
    return Promise.reject(error);
  }
);

export default api;
```

> Note: Variables prefixed with `VITE_` are bundled into browser code. Never put secrets in them.

### Auth Context

File: `client/src/context/AuthContext.jsx`

```jsx
import { createContext, useContext, useEffect, useState } from 'react';
import api, { refreshSession, setAccessToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshSession()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    setAccessToken(data.accessToken);
    setUser(data.user);
  }

  async function logout() {
    await api.post('/auth/logout');
    setAccessToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

### Routing and Protected Routes

File: `client/src/App.jsx`

```jsx
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Tasks from './pages/Tasks.jsx';

function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Tasks />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
```

> Note: Protected routes in React only control what is shown. Real protection must happen in the API.

### Login Form

File: `client/src/pages/Login.jsx`

```jsx
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="email" type="email" value={form.email} onChange={handleChange} required />
      <input name="password" type="password" value={form.password} onChange={handleChange} required />
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait' : 'Log in'}</button>
    </form>
  );
}
```

### Tasks Page

File: `client/src/pages/Tasks.jsx`

```jsx
import { useEffect, useState } from 'react';
import api from '../api/client.js';
import TaskItem from '../components/TaskItem.jsx';
import { useDebounce } from '../hooks/useDebounce.js';

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const query = useDebounce(search);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/tasks', { params: { search: query }, signal: controller.signal })
      .then(({ data }) => {
        setTasks(data.items);
        setError('');
      })
      .catch((err) => {
        if (err.code !== 'ERR_CANCELED') setError('Could not load tasks');
      });
    return () => controller.abort();
  }, [query]);

  async function addTask(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const { data } = await api.post('/tasks', { title });
    setTasks((list) => [data, ...list]);
    setTitle('');
  }

  async function toggle(task) {
    const { data } = await api.patch(`/tasks/${task._id}`, { done: !task.done });
    setTasks((list) => list.map((t) => (t._id === data._id ? data : t)));
  }

  async function remove(id) {
    await api.delete(`/tasks/${id}`);
    setTasks((list) => list.filter((t) => t._id !== id));
  }

  return (
    <main>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" />
      <form onSubmit={addTask}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New task" />
        <button>Add</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {tasks.map((task) => (
          <TaskItem key={task._id} task={task} onToggle={toggle} onDelete={remove} />
        ))}
      </ul>
    </main>
  );
}
```

> Note: A production app should also handle errors in the add, toggle and delete actions, and show loading and empty states.

## State Management

### Choosing a Tool

| Tool | Use Case |
| --- | --- |
| `useState` | State used by one component |
| Lifting state up | Siblings share data |
| Context API | Theme, auth, language |
| Redux Toolkit | Large, complex client state |
| Zustand | Lightweight global store |
| TanStack Query | Server data caching and refetching |

### Redux Toolkit Example

Event → Dispatch Action → Reducer → Store → UI Update

```javascript
import { configureStore, createSlice } from '@reduxjs/toolkit';

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    addItem: (state, action) => {
      state.items.push(action.payload); // Immer keeps this immutable
    },
    removeItem: (state, action) => {
      state.items = state.items.filter((i) => i.id !== action.payload);
    }
  }
});

export const { addItem, removeItem } = cartSlice.actions;
export const store = configureStore({ reducer: { cart: cartSlice.reducer } });
```

## Advanced Topics

### File Uploads

Form Data → Multer → Validation → Cloud Storage → Save URL in MongoDB

```javascript
import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, ['image/png', 'image/jpeg'].includes(file.mimetype));
  }
});

router.post('/avatar', requireAuth, upload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'PNG or JPEG required' });
  res.json({ size: req.file.size });
});
```

> Note: The client can fake the MIME type. Verify file contents for sensitive applications.

### Real Time with Socket.IO

```javascript
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import app from './app.js';

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: process.env.CLIENT_URL } });

io.on('connection', (socket) => {
  socket.on('room:join', (roomId) => socket.join(roomId));
  socket.on('message:send', ({ roomId, text }) => {
    io.to(roomId).emit('message:new', { text, at: Date.now() });
  });
});

httpServer.listen(5000);
```

> Note: Authenticate socket connections and check room permissions before using this in production.

### Caching

Request → Cache Check → Hit returns data, Miss queries DB → Store in Cache → Response

- Use Redis for frequently read, rarely changed data
- Set an expiry time on every cached key
- Clear or update the cache after writes

### Scaling Node.js

- Run multiple instances behind a load balancer
- Use the `cluster` module or a process manager such as PM2
- Keep servers stateless
- Move slow work such as email to a job queue

## Security

### Common Threats

| Threat | Meaning | Defence |
| --- | --- | --- |
| NoSQL injection | Operators sent inside input | Schema validation, `sanitizeFilter` |
| XSS | Malicious script runs in the page | Escaping, CSP, avoid raw HTML |
| CSRF | Forged request using cookies | `sameSite` cookies, CSRF tokens |
| Brute force | Repeated login guesses | Rate limiting |
| IDOR | Accessing others' records | Ownership checks |
| Data leak | Sensitive fields returned | `select: false`, explicit responses |

### NoSQL Injection Example

```javascript
// Attacker sends: { "email": { "$ne": null } }

// Unsafe
await User.findOne({ email: req.body.email });

// Safe: reject anything that is not a string
if (typeof req.body.email !== 'string') throw new AppError(400, 'Invalid email');
await User.findOne({ email: req.body.email });
```

### Security Checklist

1. Validate every input on the server
2. Hash passwords with `bcrypt` or `argon2`
3. Use HTTPS in production
4. Keep secrets in environment variables
5. Restrict CORS to known origins
6. Add `helmet` and rate limits
7. Run `npm audit` and update dependencies

> Note: React escapes text by default, but `dangerouslySetInnerHTML` removes that protection. Sanitise HTML before using it.

## Testing

### Testing Levels

| Level | Scope | Tools |
| --- | --- | --- |
| Unit | One function or component | Vitest, Jest |
| Integration | API with database | Supertest |
| Component | UI behaviour | React Testing Library |
| End to end | Full user journey | Playwright, Cypress |

### API Test Example

```javascript
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('API', () => {
  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('blocks anonymous access to tasks', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });
});
```

## Deployment

### Deployment Flow

Code → Git Push → CI Tests → Build → Deploy → Monitor

| Part | Common Options |
| --- | --- |
| Frontend | Vercel, Netlify |
| Backend | Render, Railway, AWS |
| Database | MongoDB Atlas |

> Note: If frontend and backend are on unrelated domains, cookies need `sameSite: 'none'`, `secure: true` and CSRF protection. Some browsers block third-party cookies, so serving both from one site is more reliable.

### Serving React from Express

Add this to `app.js` after the API routes and before the `notFound` handler.

```javascript
import path from 'node:path';

const dist = path.resolve(import.meta.dirname, '../../client/dist');
app.use(express.static(dist));

app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'));
});
```

For this setup, build the client with `VITE_API_URL=/api`.

### Docker

File: `Dockerfile` at the project root

```dockerfile
FROM node:24-alpine AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
ENV VITE_API_URL=/api
RUN npm run build

FROM node:24-alpine
WORKDIR /app/server
ENV NODE_ENV=production
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY --from=client /app/client/dist /app/client/dist
USER node
CMD ["node", "src/server.js"]
```

> Note: Add a `.dockerignore` file that excludes `node_modules` and `.env`.

### Production Checklist

- Set `NODE_ENV=production`
- Use structured logging and error monitoring
- Back up the database and test restoring it
- Add health checks
- Create indexes for frequent queries

## Interview Preparation

### Node and Express

#### Is Node.js single threaded

JavaScript runs on one main thread. libuv uses the operating system and a thread pool for some I/O and CPU tasks.

#### What is the difference between app.use and app.get

`app.use` matches any method and a path prefix. `app.get` matches only GET requests on the given path pattern.

#### Why separate app.js and server.js

Tests can import the app without opening a network port or connecting at startup.

### MongoDB

#### When would you choose SQL over MongoDB

Choose SQL when data is highly relational, needs many joins and has strict constraints.

#### What is an ObjectId

A 12 byte identifier made of a timestamp, a random value and a counter.

#### What is a covered query

A query answered entirely from an index without reading the documents.

### React

#### What is the Virtual DOM

An in-memory description of the UI. React compares the new and previous versions and applies the needed changes to the real DOM.

#### Controlled vs uncontrolled components

In a controlled component React state holds the input value. In an uncontrolled component the DOM holds it and you read it with a ref.

#### What is prop drilling

Passing props through layers that do not use them. Context, composition or a store can solve it.

### Authentication

#### Why not store tokens in localStorage

Any script running on the page can read it, so an XSS flaw can steal the token.

#### 401 vs 403

401 means the user is not authenticated. 403 means the user is authenticated but lacks permission.

> Note: Interview tip. Explain one project end to end: the problem, the schema design, the auth flow, one hard bug and what you would improve.

## Quick Revision

### Complete Request Flow

Button Click → Axios → CORS Check → Express Middleware → JWT Verify → Validation → Controller → Mongoose → MongoDB → JSON → setState → Re-render

Marathi
वापरकर्ता button दाबतो, React API ला request पाठवते, Express तपासणी करते, MongoDB मधून डेटा येतो आणि स्क्रीन update होते.

### Practice Roadmap

1. Revise JavaScript and async programming
2. Build a REST API with Express
3. Add MongoDB and Mongoose
4. Build the React frontend
5. Add authentication and authorization
6. Write tests
7. Deploy the project

### Project Ideas

| Level | Project | Skills Practised |
| --- | --- | --- |
| Beginner | Todo app | CRUD, hooks |
| Intermediate | Blog platform | Auth, roles, pagination |
| Advanced | E-commerce store | Transactions, payments, uploads |
| Advanced | Chat application | Socket.IO, real-time state |
