"use client";

import React, { useState, useEffect } from 'react';

export default function Home() {
  const [stats, setStats] = useState({ totalProcessed: 0, activeWorkers: 0, queueDepth: 0, errorRate: 0 });
  const [jobs, setJobs] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const statsRes = await fetch('http://localhost:8081/api/jobs/stats');
        if (statsRes.ok) setStats(await statsRes.json());
        
        const jobsRes = await fetch('http://localhost:8081/api/jobs/recent');
        if (jobsRes.ok) setJobs(await jobsRes.json());
      } catch (e) {
        console.error("Failed to fetch", e);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const types = ['video_encoding', 'email_blast', 'data_sync', 'image_processing'];
    const randomType = types[Math.floor(Math.random() * types.length)];
    
    try {
      await fetch('http://localhost:8081/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: randomType, payload: '{"test":"true"}' })
      });
    } catch (e) {
      console.error(e);
    }
    setIsSubmitting(false);
  };

  return (
    <main className="min-h-screen bg-neutral-950 text-white font-sans selection:bg-indigo-500/30">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-neutral-950 to-neutral-950 -z-10" />
      
      <div className="max-w-7xl mx-auto px-6 py-12">
        <header className="mb-12 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 mb-2">
              Distributed Job Queue
            </h1>
            <p className="text-neutral-400">Real-time async workload monitor</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={handleSubmit} 
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 transition-colors font-medium text-sm shadow-[0_0_15px_rgba(79,70,229,0.3)] cursor-pointer">
              {isSubmitting ? 'Submitting...' : '+ Submit Job'}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard title="Total Processed" value={stats.totalProcessed.toLocaleString()} isPositive={true} />
          <StatCard title="Active Workers" value={stats.activeWorkers.toString()} isPositive={true} />
          <StatCard title="Queue Depth" value={stats.queueDepth.toLocaleString()} isPositive={stats.queueDepth < 100} />
          <StatCard title="Error Rate" value={stats.errorRate.toFixed(2) + '%'} isPositive={stats.errorRate < 5} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-6">
            <h2 className="text-lg font-semibold mb-6 flex items-center">
              <span className="w-2 h-2 rounded-full bg-green-400 mr-3 animate-pulse"></span>
              Live Job Stream
            </h2>
            <div className="space-y-4">
              {jobs.length === 0 ? (
                 <p className="text-neutral-500 text-center py-10">No recent jobs. Submit one!</p>
              ) : (
                jobs.map((job: any) => (
                  <JobRow key={job.id} id={job.id} type={job.type} status={job.status} time={new Date(job.createdAt).toLocaleTimeString()} />
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-6">
            <h2 className="text-lg font-semibold mb-6">System Health</h2>
            <div className="space-y-6">
              <HealthBar label="Kafka Cluster" status="Online" color="bg-green-400" />
              <HealthBar label="PostgreSQL DB" status="Online" color="bg-green-400" />
              <HealthBar label="API Service" status="Online" color="bg-green-400" />
              <HealthBar label="Worker Nodes" status={stats.activeWorkers > 0 ? "Active" : "Idle"} color={stats.activeWorkers > 0 ? "bg-indigo-400" : "bg-neutral-600"} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function StatCard({ title, value, isPositive }: { title: string, value: string, isPositive: boolean }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6 relative overflow-hidden group hover:border-indigo-500/50 transition-colors">
      <h3 className="text-neutral-400 text-sm font-medium mb-1">{title}</h3>
      <p className={`text-3xl font-bold mb-2 ${isPositive ? 'text-white' : 'text-red-400'}`}>{value}</p>
    </div>
  );
}

function JobRow({ id, type, status, time }: { id: string, type: string, status: string, time: string }) {
  const getStatusColor = (s: string) => {
    switch(s) {
      case 'COMPLETED': return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'PROCESSING': return 'text-indigo-400 bg-indigo-400/10 border-indigo-400/20';
      case 'FAILED': return 'text-red-400 bg-red-400/10 border-red-400/20';
      case 'QUEUED': return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      default: return 'text-neutral-400 bg-neutral-400/10 border-neutral-400/20';
    }
  };

  return (
    <div className="flex items-center justify-between p-4 rounded-lg bg-black/20 border border-white/5 hover:bg-black/40 transition-colors">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-xs font-mono text-neutral-400 border border-white/10">
          {id.substring(0, 4)}
        </div>
        <div>
          <div className="font-mono text-sm text-neutral-200">{id}</div>
          <div className="text-xs text-neutral-500">{type}</div>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs text-neutral-500">{time}</span>
        <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border tracking-wide w-24 text-center ${getStatusColor(status)}`}>
          {status}
        </span>
      </div>
    </div>
  );
}

function HealthBar({ label, status, color }: { label: string, status: string, color: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-2">
        <span className="text-neutral-300">{label}</span>
        <span className={color.replace('bg-', 'text-')}>{status}</span>
      </div>
      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: '100%' }}></div>
      </div>
    </div>
  );
}
