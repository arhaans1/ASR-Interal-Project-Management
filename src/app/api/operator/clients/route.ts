import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getSession } from '@/lib/auth';
import { fetchCategories, toPortalClient } from '@/lib/portalData';

// GET: the operator workspace — the client projects assigned to the signed-in operator.
export async function GET() {
    try {
        const session = await getSession();
        if (!session || session.role !== 'operator') {
            return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
        }

        // Projects where this operator is the main or the second operator
        const run = (shared: boolean) => {
            const query = supabase.from('clients').select('*').in('status', ['Active', 'Launched']);
            return (shared
                ? query.or(`operator_id.eq.${session.userId},second_operator_id.eq.${session.userId}`)
                : query.eq('operator_id', session.userId)
            ).order('created_at', { ascending: false });
        };

        let { data: rows, error } = await run(true);
        // The second-operator column may not exist yet (database step not run): fall back to the main operator only.
        if (error && (error.code === '42703' || /second_operator_id/.test(error.message || ''))) {
            ({ data: rows, error } = await run(false));
        }

        if (error) throw error;

        const clients = (rows || []).map(toPortalClient);
        const categories = await fetchCategories(clients.map((c) => c.id));

        return NextResponse.json({
            viewer: { role: session.role, userId: session.userId, username: session.username },
            clients: clients.map((client) => ({
                client,
                categories: categories.filter((c) => c.client_id === client.id),
            })),
        });
    } catch (error) {
        console.error('Operator workspace error:', error);
        return NextResponse.json({ error: 'Unable to load clients' }, { status: 500 });
    }
}
