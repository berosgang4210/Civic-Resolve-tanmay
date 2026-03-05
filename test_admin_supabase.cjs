const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://wkihcwhwvfmbsuexifkc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndraWhjd2h3dmZtYnN1ZXhpZmtjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkzNDAzMzksImV4cCI6MjA4NDkxNjMzOX0.Q7Oaw-sEDjejMDza0mIJyJ3GSYC8WL62I3UlEy7VBdQ';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testAdminAssignment() {
    // Log in as admin
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: 'admin@civicresolve.com',
        password: 'adminpassword'
    });

    if (authError) {
        console.error("Failed to log in as admin:", authError);
        return;
    }
    console.log("Logged in successfully. User ID:", authData.user.id);

    // Get first pending issue
    const { data: issues } = await supabase.from('issues').select('id, status').limit(1);
    if (!issues || issues.length === 0) {
        console.error("No issues found");
        return;
    }
    const issueId = issues[0].id;

    // Get first active worker
    const { data: workers } = await supabase.from('workers').select('id').eq('status', 'active').limit(1);
    if (!workers || workers.length === 0) {
        console.error("No active workers found");
        return;
    }
    const workerId = workers[0].id;

    console.log(`Assigning issue ${issueId} to worker ${workerId}...`);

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
    console.log("1. Assign Success.");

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
    console.log("2. Update Issue Success.");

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
        console.log("3. Audit Success.");
    }
}

testAdminAssignment();
