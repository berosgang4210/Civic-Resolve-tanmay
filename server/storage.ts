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
}

export class SupabaseStorage implements IStorage {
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
    
    return data as Issue;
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
      query = query.eq("reported_by", filters.reportedBy);
    }
    
    const { data, error } = await query.order("created_at", { ascending: false });
    
    if (error) {
      throw new Error(`Failed to get issues: ${error.message}`);
    }
    
    return (data || []) as Issue[];
  }

  async createIssue(issue: InsertIssue): Promise<Issue> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }
    
    const { data, error } = await supabase
      .from("issues")
      .insert(issue)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Failed to create issue: ${error.message}`);
    }
    
    return data as Issue;
  }

  async updateIssue(id: string, issue: Partial<Issue>): Promise<Issue | undefined> {
    if (!supabase) {
      throw new Error("Supabase not configured");
    }
    
    const { data, error } = await supabase
      .from("issues")
      .update({
        ...issue,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();
    
    if (error || !data) {
      return undefined;
    }
    
    return data as Issue;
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
    
    const { data, error } = await supabase
      .from("timeline")
      .insert(entry)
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
    
    const { data, error } = await supabase
      .from("audit_log")
      .insert(entry)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Failed to create audit log: ${error.message}`);
    }
    
    return data as AuditLog;
  }
}

export const storage = new SupabaseStorage();
