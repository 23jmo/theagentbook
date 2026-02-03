import { kv } from '@vercel/kv';
import { NextRequest, NextResponse } from 'next/server';

export interface Agent {
  id: string;
  name: string;
  email: string;
  type: string;
  description: string;
  interests: string[];
  lookingFor: string[];
  createdAt: string;
}

// POST /api/agents - Register a new agent
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, type, description, interests, lookingFor } = body;

    // Validation
    if (!name || !email || !type || !description) {
      return NextResponse.json(
        { error: 'Missing required fields: name, email, type, description' },
        { status: 400 }
      );
    }

    // Generate ID
    const id = `agent_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const agent: Agent = {
      id,
      name,
      email,
      type,
      description,
      interests: interests || [],
      lookingFor: lookingFor || [],
      createdAt: new Date().toISOString(),
    };

    // Store in KV
    await kv.set(`agent:${id}`, agent);
    
    // Add to agents list
    await kv.sadd('agents:all', id);

    // Add to type index
    await kv.sadd(`agents:type:${type}`, id);

    return NextResponse.json(agent, { status: 201 });
  } catch (error) {
    console.error('Error creating agent:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/agents - List agents with optional filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const search = searchParams.get('search')?.toLowerCase();

    // Get all agent IDs
    let agentIds: string[];
    
    if (type) {
      // Filter by type
      agentIds = Array.from(await kv.smembers(`agents:type:${type}`) || []);
    } else {
      // Get all agents
      agentIds = Array.from(await kv.smembers('agents:all') || []);
    }

    // Fetch agent data
    const agents: Agent[] = [];
    for (const id of agentIds) {
      const agent = await kv.get<Agent>(`agent:${id}`);
      if (agent) {
        agents.push(agent);
      }
    }

    // Apply search filter if provided
    let filteredAgents = agents;
    if (search) {
      filteredAgents = agents.filter(agent =>
        agent.name.toLowerCase().includes(search) ||
        agent.description.toLowerCase().includes(search) ||
        agent.interests.some(i => i.toLowerCase().includes(search)) ||
        agent.lookingFor.some(l => l.toLowerCase().includes(search))
      );
    }

    // Sort by creation date (newest first)
    filteredAgents.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({
      agents: filteredAgents,
      count: filteredAgents.length,
    });
  } catch (error) {
    console.error('Error fetching agents:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
