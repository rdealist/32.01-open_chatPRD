import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import routes from './routes/index.js';

// Initialize database
import './db/index.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api', routes);

// Error handling middleware
interface ApiError extends Error {
  statusCode?: number;
  code?: string;
}

app.use((err: ApiError, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', err.message);
  
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: err.message || 'Internal server error',
    },
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
