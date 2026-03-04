import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import express from "express";
import path from "path";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Serve static assets (css, js, etc.) for the static HTML pages
  const rootDir = path.resolve(import.meta.dirname, "..");
  app.use("/css", express.static(path.join(rootDir, "css")));
  app.use("/js", express.static(path.join(rootDir, "js")));
  app.use("/assets", express.static(path.join(rootDir, "assets")));
  app.use("/animation", express.static(path.join(rootDir, "animation")));

  // Serve static HTML pages
  const staticPages = ["index.html", "report.html", "map.html", "dashboard.html", "authority.html", "worker.html", "login.html", "signup.html", "forgot-password.html", "reset-password.html"];

  staticPages.forEach(page => {
    const route = page === "index.html" ? "/" : `/${page.replace(".html", "")}`;
    app.get(route, (_req, res) => {
      res.sendFile(path.join(rootDir, page));
    });
    // Also serve with .html extension for all pages including index.html
    app.get(`/${page}`, (_req, res) => {
      res.sendFile(path.join(rootDir, page));
    });
  });

  // API Routes - prefix all routes with /api

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", message: "Civic-Resolve API is running" });
  });

  // Supabase config endpoint (returns only public anon key, not service role key)
  app.get("/api/config/supabase", async (_req, res) => {
    const { getSupabaseUrl, getSupabaseAnonKey } = await import("../lib/supabase-config");
    res.json({
      url: getSupabaseUrl(),
      anonKey: getSupabaseAnonKey(),
    });
  });

  // OAuth-safe redirect URL for Supabase signInWithOAuth (same origin, allowlisted)
  app.get("/api/config/auth-redirect-url", (req, res) => {
    const protocol = req.headers["x-forwarded-proto"] || req.protocol || "https";
    const host = req.headers["x-forwarded-host"] || req.get("host") || "";
    const base = host ? `${protocol}://${host}` : "";
    res.json({
      redirectUrl: base ? `${base}/dashboard.html` : "",
      allowedPaths: ["dashboard.html", "report.html", "map.html", "authority.html"],
    });
  });

  // Supabase connectivity test (verifies DB + auth config)
  app.get("/api/test/supabase", async (_req, res) => {
    try {
      const { getSupabaseUrl, getSupabaseAnonKey } = await import("../lib/supabase-config");
      const url = getSupabaseUrl();
      const anonKey = getSupabaseAnonKey();
      if (!url || !anonKey) {
        return res.status(503).json({
          ok: false,
          error: "Supabase URL or anon key not configured",
          config: { hasUrl: !!url, hasAnonKey: !!anonKey },
        });
      }
      const { createClient } = await import("@supabase/supabase-js");
      const supabase = createClient(url, anonKey);
      const { data, error } = await supabase.from("issues").select("id").limit(1);
      if (error) {
        return res.status(503).json({
          ok: false,
          error: "Supabase query failed",
          details: error.message,
        });
      }
      res.json({
        ok: true,
        message: "Supabase connected",
        config: { url, anonKeySet: !!anonKey },
      });
    } catch (err: any) {
      res.status(500).json({
        ok: false,
        error: "Supabase test failed",
        details: err?.message || String(err),
      });
    }
  });

  // User routes
  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/users/email/:email", async (req, res) => {
    try {
      const user = await storage.getUserByEmail(req.params.email);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const user = await storage.createUser(req.body);
      res.status(201).json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Issue routes
  app.get("/api/issues", async (req, res) => {
    try {
      const filters: any = {};
      if (req.query.status) filters.status = req.query.status;
      if (req.query.category) filters.category = req.query.category;
      if (req.query.reportedBy) filters.reportedBy = req.query.reportedBy;

      const issues = await storage.getIssues(filters);
      res.json(issues);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/issues/:id", async (req, res) => {
    try {
      const issue = await storage.getIssue(req.params.id);
      if (!issue) {
        return res.status(404).json({ error: "Issue not found" });
      }
      res.json(issue);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/issues", async (req, res) => {
    try {
      const issue = await storage.createIssue(req.body);
      res.status(201).json(issue);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/issues/:id", async (req, res) => {
    try {
      const issue = await storage.updateIssue(req.params.id, req.body);
      if (!issue) {
        return res.status(404).json({ error: "Issue not found" });
      }
      res.json(issue);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/issues/:id", async (req, res) => {
    try {
      const success = await storage.deleteIssue(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Issue not found" });
      }
      res.json({ message: "Issue deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Timeline routes
  app.get("/api/issues/:issueId/timeline", async (req, res) => {
    try {
      const timeline = await storage.getTimelineByIssueId(req.params.issueId);
      res.json(timeline);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/timeline", async (req, res) => {
    try {
      const entry = await storage.createTimelineEntry(req.body);
      res.status(201).json(entry);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Audit log routes
  app.get("/api/audit-logs", async (req, res) => {
    try {
      const filters: any = {};
      if (req.query.issueId) filters.issueId = req.query.issueId;
      if (req.query.userId) filters.userId = req.query.userId;

      const logs = await storage.getAuditLogs(filters);
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/audit-logs", async (req, res) => {
    try {
      const log = await storage.createAuditLog(req.body);
      res.status(201).json(log);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Worker routes
  app.get("/api/workers", async (_req, res) => {
    try {
      const workers = await storage.getWorkers();
      res.json(workers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/workers/:id", async (req, res) => {
    try {
      const worker = await storage.getWorker(req.params.id);
      if (!worker) {
        return res.status(404).json({ error: "Worker not found" });
      }
      res.json(worker);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/workers/authenticate", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password required" });
      }

      const worker = await storage.authenticateWorker(email, password);
      if (!worker) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      res.json(worker);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/workers/:id/assignments", async (req, res) => {
    try {
      const assignments = await storage.getWorkAssignmentsByWorker(req.params.id);
      res.json(assignments);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Work Assignment routes
  app.get("/api/work-assignments", async (req, res) => {
    try {
      if (req.query.workerId) {
        const assignments = await storage.getWorkAssignmentsByWorker(req.query.workerId as string);
        return res.json(assignments);
      }
      if (req.query.issueId) {
        const assignments = await storage.getWorkAssignmentsByIssue(req.query.issueId as string);
        return res.json(assignments);
      }
      res.status(400).json({ error: "workerId or issueId query parameter required" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/work-assignments/:id", async (req, res) => {
    try {
      const assignment = await storage.getWorkAssignment(req.params.id);
      if (!assignment) {
        return res.status(404).json({ error: "Work assignment not found" });
      }
      res.json(assignment);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/work-assignments", async (req, res) => {
    try {
      const assignment = await storage.createWorkAssignment(req.body);
      res.status(201).json(assignment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/work-assignments/:id", async (req, res) => {
    try {
      const assignment = await storage.updateWorkAssignment(req.params.id, req.body);
      if (!assignment) {
        return res.status(404).json({ error: "Work assignment not found" });
      }
      res.json(assignment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  return httpServer;
}
