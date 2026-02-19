import { type User, type InsertUser, type Issue, type InsertIssue, type Timeline, type InsertTimeline, type AuditLog, type InsertAuditLog } from "@shared/schema";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseUrl, getSupabaseServiceRoleKey } from "../lib/supabase-config";

// Initialize Supabase client with service role key for server-side operations
const supabaseUrl = getSupabaseUrl();
const supabaseServiceKey = getSupabaseServiceRoleKey();

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn("Supabase credentials not configured. Using fallback.");
}

const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;

  // Issues
  getIssue(id: string): Promise<Issue | undefined>;
  getIssues(filters?: { status?: string; category?: string; reportedBy?: string }): Promise<Issue[]>;
  createIssue(issue: InsertIssue): Promise<Issue>;
  updateIssue(id: string, issue: Partial<Issue>): Promise<Issue | undefined>;
  deleteIssue(id: string): Promise<boolean>;

  // Timeline
  getTimelineByIssueId(issueId: string): Promise<Timeline[]>;
  createTimelineEntry(entry: InsertTimeline): Promise<Timeline>;

  // Audit Log
  getAuditLogs(filters?: { issueId?: string; userId?: string }): Promise<AuditLog[]>;
  createAuditLog(entry: InsertAuditLog): Promise<AuditLog>;

  // Workers
  getWorker(id: string): Promise<any | undefined>;
  getWorkerByEmail(email: string): Promise<any | undefined>;
  getWorkers(): Promise<any[]>;
  authenticateWorker(email: string, password: string): Promise<any | undefined>;

  // Work Assignments
  getWorkAssignment(id: string): Promise<any | undefined>;
  getWorkAssignmentsByWorker(workerId: string): Promise<any[]>;
  getWorkAssignmentsByIssue(issueId: string): Promise<any[]>;
  createWorkAssignment(assignment: any): Promise<any>;
  updateWorkAssignment(id: string, assignment: any): Promise<any | undefined>;
}

export class SupabaseStorage implements IStorage {
  // Helper to convert DB issue (snake_case) to application issue (camelCase)
  private fromDbIssue(dbIssue: any): Issue {
    return {
      ...dbIssue,
      reportedBy: dbIssue.reported_by,
      reportedDate: dbIssue.reported_date ? new Date(dbIssue.reported_date) : null,
      acknowledgedBy: dbIssue.acknowledged_by,
      acknowledgedDate: dbIssue.acknowledged_date ? new Date(dbIssue.acknowledged_date) : null,
      assignedTo: dbIssue.assigned_to,
      assignedDate: dbIssue.assigned_date ? new Date(dbIssue.assigned_date) : null,
      resolvedDate: dbIssue.resolved_date ? new Date(dbIssue.resolved_date) : null,
      createdAt: dbIssue.created_at ? new Date(dbIssue.created_at) : null,
      updatedAt: dbIssue.updated_at ? new Date(dbIssue.updated_at) : null,
      // Remove snake_case keys if desired, but keeping them doesn't hurt as long as camelCase is present
    } as Issue;
  }

  // Helper to convert application issue (camelCase) to DB issue (snake_case)
  private toDbIssue(issue: InsertIssue): any {
    const dbIssue: any = { ...issue };

    // Configurable mapping
    if (issue.reportedBy) dbIssue.reported_by = issue.reportedBy;

    // Remove camelCase keys that don't exist in DB to avoid errors if strict
    delete dbIssue.reportedBy;

    return dbIssue;
  }

  async getUser(id: string): Promise<User | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      return undefined;
    }

    return data as User;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .single();

    if (error || !data) {
      return undefined;
    }

    return data as User;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("username", username)
      .single();

    if (error || !data) {
      return undefined;
    }

    return data as User;
  }

  async createUser(user: InsertUser & { id?: string }): Promise<User> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    // If id is provided (from Supabase Auth), use it; otherwise let database generate
    const userData: any = {
      ...user,
      email: user.email?.toLowerCase(),
    };

    if (user.id) {
      userData.id = user.id;
    }

    const { data, error } = await supabase
      .from("users")
      .insert(userData)
      .select()
      .single();

    if (error) {
      // If user already exists (from trigger), try to fetch it
      if (error.code === '23505' && userData.id) {
        const existingUser = await this.getUser(userData.id);
        if (existingUser) {
          return existingUser;
        }
      }
      throw new Error(`Failed to create user: ${error.message}`);
    }

    return data as User;
  }

  async updateUser(id: string, user: Partial<User>): Promise<User | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("users")
      .update({
        ...user,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !data) {
      return undefined;
    }

    return data as User;
  }

  async getIssue(id: string): Promise<Issue | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("issues")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      return undefined;
    }

    return this.fromDbIssue(data);
  }

  async getIssues(filters?: { status?: string; category?: string; reportedBy?: string }): Promise<Issue[]> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    let query = supabase.from("issues").select("*");

    if (filters?.status) {
      query = query.eq("status", filters.status);
    }
    if (filters?.category) {
      query = query.eq("category", filters.category);
    }
    if (filters?.reportedBy) {
      // Use snake_case column for filtering
      query = query.eq("reported_by", filters.reportedBy);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to get issues: ${error.message}`);
    }

    return (data || []).map(item => this.fromDbIssue(item));
  }

  async createIssue(issue: InsertIssue): Promise<Issue> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const dbIssueData = this.toDbIssue(issue);

    const { data, error } = await supabase
      .from("issues")
      .insert(dbIssueData)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create issue: ${error.message}`);
    }

    return this.fromDbIssue(data);
  }

  async updateIssue(id: string, issue: Partial<Issue>): Promise<Issue | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    // Partial update mapping
    const updates: any = { ...issue };
    if (issue.reportedBy) {
      updates.reported_by = issue.reportedBy;
      delete updates.reportedBy;
    }
    // Remove other camelCase keys if they exist in partial update

    const { data, error } = await supabase
      .from("issues")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !data) {
      return undefined;
    }

    return this.fromDbIssue(data);
  }

  async deleteIssue(id: string): Promise<boolean> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { error } = await supabase
      .from("issues")
      .delete()
      .eq("id", id);

    return !error;
  }

  async getTimelineByIssueId(issueId: string): Promise<Timeline[]> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("timeline")
      .select("*")
      .eq("issue_id", issueId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Failed to get timeline: ${error.message}`);
    }

    return (data || []) as Timeline[];
  }

  async createTimelineEntry(entry: InsertTimeline): Promise<Timeline> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const dbEntry: any = { ...entry };
    if (entry.issueId) {
      dbEntry.issue_id = entry.issueId;
      delete dbEntry.issueId;
    }
    if (entry.createdBy) {
      dbEntry.created_by = entry.createdBy;
      delete dbEntry.createdBy;
    }

    const { data, error } = await supabase
      .from("timeline")
      .insert(dbEntry)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create timeline entry: ${error.message}`);
    }

    return data as Timeline;
  }

  async getAuditLogs(filters?: { issueId?: string; userId?: string }): Promise<AuditLog[]> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    let query = supabase.from("audit_log").select("*");

    if (filters?.issueId) {
      query = query.eq("issue_id", filters.issueId);
    }
    if (filters?.userId) {
      query = query.eq("user_id", filters.userId);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to get audit logs: ${error.message}`);
    }

    return (data || []) as AuditLog[];
  }

  async createAuditLog(entry: InsertAuditLog): Promise<AuditLog> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const dbEntry: any = { ...entry };
    if (entry.issueId) {
      dbEntry.issue_id = entry.issueId;
      delete dbEntry.issueId;
    }
    if (entry.userId) {
      dbEntry.user_id = entry.userId;
      delete dbEntry.userId;
    }

    const { data, error } = await supabase
      .from("audit_log")
      .insert(dbEntry)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create audit log: ${error.message}`);
    }

    return data as AuditLog;
  }

  // Worker methods
  async getWorker(id: string): Promise<any | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("workers")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      return undefined;
    }

    return data;
  }

  async getWorkerByEmail(email: string): Promise<any | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("workers")
      .select("*")
      .eq("email", email.toLowerCase())
      .single();

    if (error || !data) {
      return undefined;
    }

    return data;
  }

  async getWorkers(): Promise<any[]> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("workers")
      .select("*")
      .eq("status", "active")
      .order("name");

    if (error) {
      throw new Error(`Failed to get workers: ${error.message}`);
    }

    return data || [];
  }

  async authenticateWorker(email: string, password: string): Promise<any | undefined> {
    // For predefined workers, password is always "12345678"
    // In production, use proper password hashing (bcrypt)
    if (password !== "12345678") {
      return undefined;
    }

    return await this.getWorkerByEmail(email);
  }

  // Work Assignment methods
  async getWorkAssignment(id: string): Promise<any | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("work_assignments")
      .select(`
        *,
        issue:issues(*),
        worker:workers(id, name, email)
      `)
      .eq("id", id)
      .single();

    if (error || !data) {
      return undefined;
    }

    return data;
  }

  async getWorkAssignmentsByWorker(workerId: string): Promise<any[]> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("work_assignments")
      .select(`
        *,
        issue:issues(*)
      `)
      .eq("worker_id", workerId)
      .order("assigned_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to get work assignments: ${error.message}`);
    }

    return data || [];
  }

  async getWorkAssignmentsByIssue(issueId: string): Promise<any[]> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const { data, error } = await supabase
      .from("work_assignments")
      .select(`
        *,
        worker:workers(id, name, email)
      `)
      .eq("issue_id", issueId)
      .order("assigned_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to get work assignments: ${error.message}`);
    }

    return data || [];
  }

  async createWorkAssignment(assignment: any): Promise<any> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const dbData = {
      issue_id: assignment.issueId,
      worker_id: assignment.workerId,
      assigned_by: assignment.assignedBy || null,
      status: 'assigned',
      assigned_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("work_assignments")
      .insert(dbData)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create work assignment: ${error.message}`);
    }

    return data;
  }

  async updateWorkAssignment(id: string, assignment: any): Promise<any | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }

    const updates: any = { updated_at: new Date().toISOString() };

    if (assignment.status) {
      updates.status = assignment.status;

      // Update timestamps based on status
      if (assignment.status === 'accepted') {
        updates.accepted_at = new Date().toISOString();
      } else if (assignment.status === 'in-progress') {
        updates.started_at = new Date().toISOString();
      } else if (assignment.status === 'completed') {
        updates.completed_at = new Date().toISOString();
        updates.completion_notes = assignment.completion_notes || null;
      }
    }

    if (assignment.completion_notes !== undefined) {
      updates.completion_notes = assignment.completion_notes;
    }

    const { data, error } = await supabase
      .from("work_assignments")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error || !data) {
      return undefined;
    }

    return data;
  }
}

export const storage = new SupabaseStorage();
