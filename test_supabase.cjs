const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://wkihcwhwvfmbsuexifkc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndraWhjd2h3dmZtYnN1ZXhpZmtjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkzNDAzMzksImV4cCI6MjA4NDkxNjMzOX0.Q7Oaw-sEDjejMDza0mIJyJ3GSYC8WL62I3UlEy7VBdQ';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function test() {
    // Get an issue that is NOT assigned
    const { data: issues } = await supabase.from('issues').select('id, status').limit(5);
    console.log("Got issues:", issues);

    if (!issues || issues.length === 0) return;

    const issueId = issues[0].id; // Just pick the first
    const workerId = '00000000-0000-0000-0000-000000000001';

    console.log("Attempting to insert assignment for issue:", issueId);

    // 1. Create work assignment
    const { data: assignment, error: assignError } = await supabase
        .from('work_assignments')
        .insert({
            issue_id: issueId,
            worker_id: workerId,
            assigned_by: null,
            status: 'assigned',
            assigned_at: new Date().toISOString()
        })
        .select()
        .single();

    if (assignError) {
        console.error("1. Assign Error:", assignError);
        return;
    }
    console.log("1. Assign Success:", assignment);

    // 2. Update issue status to assigned
    const { data: updatedIssue, error: updateError } = await supabase
        .from('issues')
        .update({
            status: 'assigned',
            assigned_worker_id: workerId,
            updated_at: new Date().toISOString()
        })
        .eq('id', issueId)
        .select()
        .single();

    if (updateError) {
        console.error("2. Update Issue Error:", updateError);
        return;
    }
    console.log("2. Update Issue Success:", updatedIssue.id);

    // 3. Add audit log
    const { error: auditError } = await supabase
        .from('audit_log')
        .insert({
            action: 'Assigned',
            issue_id: issueId,
            user_id: 'admin',
            details: `Assigned to Worker`,
            created_at: new Date().toISOString()
        });

    if (auditError) {
        console.error("3. Audit Error:", auditError);
    } else {
        console.log("3. Audit Success");
    }
}

test();
