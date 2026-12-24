import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { users } from "./db/schema.ts";

const app = new Hono<{ Bindings: Env }>();

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app.get("/users", async (c) => {
  const db = drizzle(c.env.DB);
  return c.json(await db.select().from(users));
});

export default app;
