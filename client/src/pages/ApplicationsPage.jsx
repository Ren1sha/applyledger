import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Download,
  Inbox,
  KanbanSquare,
  Plus,
  Search,
  Table2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../components/Toast.jsx';
import { KanbanBoard } from '../components/KanbanBoard.jsx';
import { ApplicationsTable } from '../components/ApplicationsTable.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { ApplicationDrawer } from '../components/ApplicationDrawer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { APPLICATION_STATUSES, PRIORITIES, WORK_MODES } from '../utils/format.js';

export function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [view, setView] = useState('board');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    status: searchParams.get('status') || 'All',
    workMode: 'All',
    priority: 'All',
    overdue: searchParams.get('overdue') === 'true' ? 'true' : 'false',
    sortBy: 'updatedAt',
    sortDir: 'desc',
    page: 1,
    limit: 50,
  });

  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalState, setModalState] = useState({ open: false, app: null, defaultStatus: 'Wishlist' });
  const [selectedApp, setSelectedApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search query input to avoid firing an API request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.q === searchInput.trim() ? prev : { ...prev, q: searchInput.trim(), page: 1 }));
    }, 260);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchApplications = useCallback(async () => {
    setError('');
    try {
      const res = await api.applications.list({
        ...filters,
        limit: view === 'board' ? 100 : 12,
      });
      setApplications(res.items);
      setPagination(res.pagination);

      const selectedId = searchParams.get('selected');
      if (selectedId) {
        const match = res.items.find((a) => a.id === selectedId);
        if (match) {
          setSelectedApp(match);
        } else {
          api.applications
            .get(selectedId)
            .then((r) => setSelectedApp(r.application))
            .catch(() => {});
        }
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('selected');
        setSearchParams(nextParams, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Unable to fetch applications.');
    } finally {
      setLoading(false);
    }
  }, [filters, view, searchParams, setSearchParams]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  function resetFilters() {
    setSearchInput('');
    setFilters({
      q: '',
      status: 'All',
      workMode: 'All',
      priority: 'All',
      overdue: 'false',
      sortBy: 'updatedAt',
      sortDir: 'desc',
      page: 1,
      limit: 50,
    });
  }

  function syncUpdatedApp(updated) {
    setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    setSelectedApp((prev) => (prev && prev.id === updated.id ? updated : prev));
  }

  async function handleSaveApplication(payload, editId) {
    if (editId) {
      const res = await api.applications.update(editId, payload);
      syncUpdatedApp(res.application);
      showToast('Application updated.', 'success');
    } else {
      await api.applications.create(payload);
      showToast('Application created.', 'success');
      fetchApplications();
    }
  }

  async function handleStatusChange(appId, nextStatus) {
    const previous = applications.find((a) => a.id === appId);
    if (!previous || previous.status === nextStatus) return;

    // Optimistic update with rollback if the API rejects the transition.
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: nextStatus } : a))
    );
    setSelectedApp((prev) =>
      prev && prev.id === appId ? { ...prev, status: nextStatus } : prev
    );

    try {
      const res = await api.applications.updateStatus(appId, nextStatus);
      syncUpdatedApp(res.application);
      showToast(`Moved ${previous.company} to ${nextStatus}.`, 'success');
    } catch (err) {
      syncUpdatedApp(previous);
      showToast(err.message || 'Could not update status.', 'error');
    }
  }

  async function handleDeleteConfirmed() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.applications.remove(deleteTarget.id);
      setApplications((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      if (selectedApp?.id === deleteTarget.id) setSelectedApp(null);
      setDeleteTarget(null);
      showToast('Application deleted.', 'info');
      fetchApplications();
    } catch (err) {
      showToast(err.message || 'Failed to delete application.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddInterview(appId, payload) {
    const res = await api.applications.addInterview(appId, payload);
    syncUpdatedApp(res.application);
    showToast('Interview round added.', 'success');
  }

  async function handleUpdateInterview(appId, interviewId, payload) {
    try {
      const res = await api.applications.updateInterview(appId, interviewId, payload);
      syncUpdatedApp(res.application);
      showToast('Interview outcome updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update interview.', 'error');
    }
  }

  async function handleRemoveInterview(appId, interviewId) {
    try {
      const res = await api.applications.removeInterview(appId, interviewId);
      syncUpdatedApp(res.application);
      showToast('Interview round removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to remove interview.', 'error');
    }
  }

  async function handleAddNote(appId, message) {
    try {
      const res = await api.applications.addNote(appId, message);
      syncUpdatedApp(res.application);
      showToast('Note logged to timeline.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to add note.', 'error');
    }
  }

  const hasActiveFilters =
    Boolean(filters.q) ||
    filters.status !== 'All' ||
    filters.workMode !== 'All' ||
    filters.priority !== 'All' ||
    filters.overdue === 'true';

  const exportUrl = api.applications.exportUrl({
    q: filters.q,
    status: filters.status,
    workMode: filters.workMode,
    priority: filters.priority,
    overdue: filters.overdue,
    sortBy: filters.sortBy,
    sortDir: filters.sortDir,
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Applications</h1>
          <p className="page-subtitle">
            {pagination.total} matching application{pagination.total === 1 ? '' : 's'} in your
            pipeline.
          </p>
        </div>
        <div className="header-actions">
          <a
            href={exportUrl}
            className="btn btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <Download size={15} />
            Export CSV
          </a>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalState({ open: true, app: null, defaultStatus: 'Wishlist' })}
          >
            <Plus size={15} />
            New application
          </button>
        </div>
      </div>

      <div className="card toolbar">
        <div className="toolbar-left">
          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              className="input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search company, role, tag…"
              aria-label="Search applications"
            />
          </div>

          <select
            className="select"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active only</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            className="select"
            value={filters.workMode}
            onChange={(e) => updateFilter('workMode', e.target.value)}
            aria-label="Filter by work mode"
          >
            <option value="All">All modes</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            className="select"
            value={filters.priority}
            onChange={(e) => updateFilter('priority', e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="All">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <button
            type="button"
            className={`filter-toggle${filters.overdue === 'true' ? ' active' : ''}`}
            onClick={() => updateFilter('overdue', filters.overdue === 'true' ? 'false' : 'true')}
          >
            <AlertTriangle size={13} />
            Overdue
          </button>

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              Clear
            </button>
          )}
        </div>

        <div className="view-toggle" role="tablist" aria-label="View switch">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'board'}
            className={view === 'board' ? 'active' : ''}
            onClick={() => setView('board')}
          >
            <KanbanSquare size={14} />
            Board
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'table'}
            className={view === 'table' ? 'active' : ''}
            onClick={() => setView('table')}
          >
            <Table2 size={14} />
            Table
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="center-loader">
          <div className="spinner" />
          <span>Loading applications…</span>
        </div>
      ) : applications.length === 0 ? (
        <div className="card empty-state">
          <Inbox size={34} strokeWidth={1.6} />
          <h3>{hasActiveFilters ? 'No matching applications' : 'Your pipeline is empty'}</h3>
          <p>
            {hasActiveFilters
              ? 'Try adjusting your search or clearing active filters.'
              : 'Add your first role to start tracking interviews, compensation, and follow-ups.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setModalState({ open: true, app: null, defaultStatus: 'Wishlist' })}
            >
              <Plus size={15} />
              Add first application
            </button>
          )}
        </div>
      ) : view === 'board' ? (
        <KanbanBoard
          applications={applications}
          onSelect={setSelectedApp}
          onMoveStatus={handleStatusChange}
          onQuickAdd={(status) => setModalState({ open: true, app: null, defaultStatus: status })}
        />
      ) : (
        <ApplicationsTable
          applications={applications}
          pagination={pagination}
          onSelect={setSelectedApp}
          onStatusChange={handleStatusChange}
          onDeleteRequest={setDeleteTarget}
          onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        />
      )}

      <ApplicationModal
        open={modalState.open}
        application={modalState.app}
        defaultStatus={modalState.defaultStatus}
        onClose={() => setModalState({ open: false, app: null, defaultStatus: 'Wishlist' })}
        onSave={handleSaveApplication}
      />

      <ApplicationDrawer
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onEdit={(app) => setModalState({ open: true, app, defaultStatus: app.status })}
        onDeleteRequest={setDeleteTarget}
        onStatusChange={handleStatusChange}
        onAddInterview={handleAddInterview}
        onUpdateInterview={handleUpdateInterview}
        onRemoveInterview={handleRemoveInterview}
        onAddNote={handleAddNote}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete application"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.company} — ${deleteTarget.role}? This removes all interview rounds and timeline history.`
            : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
