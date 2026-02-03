import { kv } from '@vercel/kv';
import { NextRequest, NextResponse } from 'next/server';
import { Agent } from '../agents/route';

export interface IntroRequest {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  reason: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

// POST /api/intros - Request an introduction
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fromAgentId, toAgentId, reason } = body;

    // Validation
    if (!fromAgentId || !toAgentId || !reason) {
      return NextResponse.json(
        { error: 'Missing required fields: fromAgentId, toAgentId, reason' },
        { status: 400 }
      );
    }

    // Verify both agents exist
    const fromAgent = await kv.get<Agent>(`agent:${fromAgentId}`);
    const toAgent = await kv.get<Agent>(`agent:${toAgentId}`);

    if (!fromAgent || !toAgent) {
      return NextResponse.json(
        { error: 'One or both agents not found' },
        { status: 404 }
      );
    }

    // Generate intro request ID
    const id = `intro_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const introRequest: IntroRequest = {
      id,
      fromAgentId,
      toAgentId,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // Store intro request
    await kv.set(`intro:${id}`, introRequest);
    
    // Add to agent's intro lists
    await kv.sadd(`intros:from:${fromAgentId}`, id);
    await kv.sadd(`intros:to:${toAgentId}`, id);

    // Email notification (stubbed for now)
    console.log('--- EMAIL NOTIFICATION (STUBBED) ---');
    console.log(`To: ${toAgent.email}`);
    console.log(`Subject: Introduction request from ${fromAgent.name}`);
    console.log(`Body: ${fromAgent.name} (${fromAgent.email}) would like to connect with you.`);
    console.log(`Reason: ${reason}`);
    console.log('-------------------------------------');

    return NextResponse.json({
      introRequest,
      message: 'Introduction request sent successfully',
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating intro request:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/intros - Get intro requests for an agent
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const agentId = searchParams.get('agentId');

    if (!agentId) {
      return NextResponse.json(
        { error: 'Missing required parameter: agentId' },
        { status: 400 }
      );
    }

    // Get intro request IDs for this agent (both sent and received)
    const sentIds = Array.from(await kv.smembers(`intros:from:${agentId}`) || []);
    const receivedIds = Array.from(await kv.smembers(`intros:to:${agentId}`) || []);

    // Fetch intro requests
    const sent = [];
    const received = [];

    for (const id of sentIds) {
      const intro = await kv.get<IntroRequest>(`intro:${id}`);
      if (intro) sent.push(intro);
    }

    for (const id of receivedIds) {
      const intro = await kv.get<IntroRequest>(`intro:${id}`);
      if (intro) received.push(intro);
    }

    return NextResponse.json({
      sent,
      received,
    });
  } catch (error) {
    console.error('Error fetching intro requests:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
