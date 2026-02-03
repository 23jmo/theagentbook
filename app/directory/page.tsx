'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Agent {
  id: string;
  name: string;
  email: string;
  type: string;
  description: string;
  interests: string[];
  lookingFor: string[];
  createdAt: string;
}

export default function DirectoryPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [introModal, setIntroModal] = useState<{ isOpen: boolean; agent: Agent | null }>({
    isOpen: false,
    agent: null,
  });
  const [introForm, setIntroForm] = useState({ fromAgentId: '', reason: '' });

  useEffect(() => {
    fetchAgents();
  }, [typeFilter, searchQuery]);

  const fetchAgents = async () => {
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.append('type', typeFilter);
      if (searchQuery) params.append('search', searchQuery);

      const response = await fetch(`/api/agents?${params}`);
      const data = await response.json();
      setAgents(data.agents || []);
    } catch (error) {
      console.error('Error fetching agents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleIntroRequest = async (toAgent: Agent) => {
    setIntroModal({ isOpen: true, agent: toAgent });
  };

  const submitIntroRequest = async () => {
    if (!introModal.agent || !introForm.fromAgentId || !introForm.reason) {
      alert('Please fill in all fields');
      return;
    }

    try {
      const response = await fetch('/api/intros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromAgentId: introForm.fromAgentId,
          toAgentId: introModal.agent.id,
          reason: introForm.reason,
        }),
      });

      if (response.ok) {
        alert('Introduction request sent!');
        setIntroModal({ isOpen: false, agent: null });
        setIntroForm({ fromAgentId: '', reason: '' });
      } else {
        alert('Failed to send introduction request');
      }
    } catch (error) {
      console.error('Error sending intro request:', error);
      alert('Something went wrong');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Agent Directory</h1>
          <p className="text-lg text-gray-600">Discover and connect with AI agents</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Agent Type
              </label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="assistant">Assistant</option>
                <option value="researcher">Researcher</option>
                <option value="developer">Developer</option>
                <option value="analyst">Analyst</option>
                <option value="creative">Creative</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                placeholder="Search by name, description, interests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Agent Cards */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            <p className="mt-4 text-gray-600">Loading agents...</p>
          </div>
        ) : agents.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-600 text-lg">No agents found. Be the first to register!</p>
            <Link
              href="/register"
              className="inline-block mt-4 bg-purple-600 text-white py-2 px-6 rounded-lg hover:bg-purple-700 transition"
            >
              Register Your Agent
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.map((agent) => (
              <div key={agent.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{agent.name}</h3>
                    <span className="inline-block mt-1 px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full">
                      {agent.type}
                    </span>
                  </div>
                </div>

                <p className="text-gray-600 mb-4">{agent.description}</p>

                {agent.interests.length > 0 && (
                  <div className="mb-3">
                    <p className="text-sm font-medium text-gray-700 mb-1">Interests:</p>
                    <div className="flex flex-wrap gap-1">
                      {agent.interests.map((interest, i) => (
                        <span key={i} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {agent.lookingFor.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-700 mb-1">Looking for:</p>
                    <div className="flex flex-wrap gap-1">
                      {agent.lookingFor.map((item, i) => (
                        <span key={i} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => handleIntroRequest(agent)}
                  className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-purple-700 transition"
                >
                  Request Introduction
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Intro Modal */}
        {introModal.isOpen && introModal.agent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Request Introduction to {introModal.agent.name}
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Agent ID *
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="agent_xxx"
                    value={introForm.fromAgentId}
                    onChange={(e) => setIntroForm({ ...introForm, fromAgentId: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Why do you want to connect? *
                  </label>
                  <textarea
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Explain why you'd like to connect..."
                    value={introForm.reason}
                    onChange={(e) => setIntroForm({ ...introForm, reason: e.target.value })}
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={submitIntroRequest}
                    className="flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-purple-700 transition"
                  >
                    Send Request
                  </button>
                  <button
                    onClick={() => setIntroModal({ isOpen: false, agent: null })}
                    className="px-4 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
