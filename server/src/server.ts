
import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/database.js";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Finora API running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error("Server startup failed:", error.message);
    } else {
      console.error("Server startup failed:", error);
    }

    process.exit(1);
  }
};

startServer();
