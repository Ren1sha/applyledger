import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { StatusBreakdownChart, WeeklyTrendChart } from '../components/StatsCharts.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { formatDate } from '../utils/format.js';

export function DashboardPage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(user?.weeklyGoal || 5));

  const loadStats = useCallback(async () => {
    setError('');
    try {
      const data = await api.applications.stats();
      setStats(data);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  async function handleCreate(payload) {
    await api.applications.create(payload);
    showToast('Application added to your pipeline.', 'success');
    loadStats();
  }

  async function handleSaveGoal(e) {
    e.preventDefault();
    const num = Number(goalDraft);
    if (!Number.isInteger(num) || num < 1 || num > 100) {
      showToast('Weekly goal must be a whole number between 1 and 100.', 'error');
      return;
    }
    try {
      await updateProfile({ weeklyGoal: num });
      setEditingGoal(false);
      showToast('Weekly application goal updated.', 'success');
      loadStats();
    } catch (err) {
      showToast(err.message || 'Could not update goal.', 'error');
    }
  }

  if (loading) {
    return (
      <div className="center-loader">
        <div className="spinner" />
        <span>Loading pipeline overview…</span>
      </div>
    );
  }

  const summary = stats?.summary || {
    total: 0,
    activePipeline: 0,
    submitted: 0,
    offers: 0,
    overdueFollowUps: 0,
    appliedThisWeek: 0,
    weeklyGoal: user?.weeklyGoal || 5,
    interviewRate: 0,
    offerRate: 0,
  };

  const goalPct = Math.min(100, Math.round((summary.appliedThisWeek / Math.max(1, summary.weeklyGoal)) * 100));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="page-subtitle">
            {user?.targetRole ? `Targeting ${user.targetRole} · ` : ''}
            Live summary of your job search pipeline.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/applications" className="btn btn-secondary">
            Open pipeline
            <ArrowRight size={15} />
          </Link>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} />
            New application
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span>Active Pipeline</span>
            <Briefcase size={16} color="#4338ca" />
          </div>
          <div className="kpi-value tabular">{summary.activePipeline}</div>
          <div className="kpi-meta tabular">
            {summary.total} total tracked · {summary.submitted} submitted
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span>Interview Rate</span>
            <TrendingUp size={16} color="#d97706" />
          </div>
          <div className="kpi-value tabular">{summary.interviewRate}%</div>
          <div className="kpi-meta">Share of submitted roles reaching interviews</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span>Offers Received</span>
            <Award size={16} color="#059669" />
          </div>
          <div className="kpi-value tabular">{summary.offers}</div>
          <div className="kpi-meta tabular">{summary.offerRate}% offer conversion rate</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span>Overdue Follow-ups</span>
            <CalendarClock
              size={16}
              color={summary.overdueFollowUps > 0 ? '#dc2626' : '#6b7280'}
            />
          </div>
          <div
            className="kpi-value tabular"
            style={{ color: summary.overdueFollowUps > 0 ? 'var(--danger)' : undefined }}
          >
            {summary.overdueFollowUps}
          </div>
          <div className="kpi-meta">
            {summary.overdueFollowUps > 0 ? (
              <Link to="/applications?overdue=true">Review overdue roles →</Link>
            ) : (
              'All follow-ups are up to date'
            )}
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h2 className="card-title">Pipeline Breakdown</h2>
              <p className="card-subtitle">Current count of applications by stage</p>
            </div>
          </div>
          <StatusBreakdownChart data={stats?.byStatus || []} />
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekly Activity</h2>
              <p className="card-subtitle">Applications submitted over the last 6 weeks</p>
            </div>
          </div>
          <WeeklyTrendChart data={stats?.weeklyTrend || []} />
        </div>
      </div>

      <div className="dashboard-bottom">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h2 className="card-title">Upcoming & Overdue Follow-ups</h2>
              <p className="card-subtitle">Due within the next 7 days</p>
            </div>
            <Link to="/applications" style={{ fontSize: 12.5, fontWeight: 500 }}>
              View all
            </Link>
          </div>

          {stats?.upcomingFollowUps?.length > 0 ? (
            <div className="followup-list">
              {stats.upcomingFollowUps.map((item) => (
                <div
                  key={item.id}
                  className="followup-row"
                  onClick={() => navigate(`/applications?selected=${item.id}`)}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="followup-company">{item.company}</div>
                    <div className="followup-role">{item.role}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <StatusBadge status={item.status} />
                    {item.isOverdue ? (
                      <span className="overdue-chip">
                        <AlertTriangle size={11} />
                        {formatDate(item.followUpDate)}
                      </span>
                    ) : (
                      <span className="tabular" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {formatDate(item.followUpDate)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5, padding: '18px 0' }}>
              No follow-ups due in the next 7 days. Add a follow-up date on any application to stay
              on top of outreach.
            </p>
          )}
        </div>

        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Weekly Goal</h2>
              <p className="card-subtitle">Keep steady momentum each week</p>
            </div>
            {!editingGoal && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setGoalDraft(String(summary.weeklyGoal));
                  setEditingGoal(true);
                }}
              >
                Edit goal
              </button>
            )}
          </div>

          {editingGoal ? (
            <form onSubmit={handleSaveGoal} style={{ display: 'flex', gap: 8 }}>
              <input
                type="number"
                min="1"
                max="100"
                className="input"
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                aria-label="Weekly application goal"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Save
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditingGoal(false)}
              >
                Cancel
              </button>
            </form>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <span className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>
                  {summary.appliedThisWeek}{' '}
                  <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-muted)' }}>
                    / {summary.weeklyGoal} applications
                  </span>
                </span>
                <span className="tabular" style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>
                  {goalPct}%
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${goalPct}%` }} />
              </div>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <div className="drawer-section-title" style={{ marginBottom: 8 }}>
              Work Mode Distribution
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(stats?.byWorkMode || []).map((entry) => {
                const pct = summary.total > 0 ? Math.round((entry.count / summary.total) * 100) : 0;
                return (
                  <div key={entry.workMode} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 62, fontSize: 13, color: 'var(--text-secondary)' }}>
                      {entry.workMode}
                    </span>
                    <div className="progress-track" style={{ flex: 1, marginTop: 0 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, background: '#6366f1' }}
                      />
                    </div>
                    <span className="tabular" style={{ width: 42, textAlign: 'right', fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {entry.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleCreate}
      />
    </div>
  );
}
