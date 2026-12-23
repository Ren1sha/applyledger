import { useState } from 'react';
import { AlertTriangle, MessageSquare, Plus } from 'lucide-react';
import {
  ACTIVE_BOARD_STATUSES,
  STATUS_COLORS,
  formatDate,
  formatSalaryRange,
  isFollowUpOverdue,
} from '../utils/format.js';
import { PriorityBadge } from './StatusBadge.jsx';

export function KanbanBoard({ applications, onSelect, onMoveStatus, onQuickAdd }) {
  const [dragOverCol, setDragOverCol] = useState(null);
  const [draggingId, setDraggingId] = useState(null);

  const grouped = ACTIVE_BOARD_STATUSES.reduce((acc, status) => {
    acc[status] = applications.filter((a) => a.status === status);
    return acc;
  }, {});

  const withdrawn = applications.filter((a) => a.status === 'Withdrawn');

  function handleDragStart(e, appId) {
    setDraggingId(appId);
    e.dataTransfer.setData('text/plain', appId);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverCol(null);
  }

  function handleDrop(e, targetStatus) {
    e.preventDefault();
    const appId = e.dataTransfer.getData('text/plain') || draggingId;
    setDragOverCol(null);
    setDraggingId(null);
    if (!appId) return;
    const item = applications.find((a) => a.id === appId);
    if (item && item.status !== targetStatus) {
      onMoveStatus(appId, targetStatus);
    }
  }

  return (
    <div>
      <div className="kanban-grid">
        {ACTIVE_BOARD_STATUSES.map((status) => {
          const items = grouped[status] || [];
          return (
            <div
              key={status}
              className={`kanban-col${dragOverCol === status ? ' drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(status);
              }}
              onDragLeave={() => setDragOverCol((prev) => (prev === status ? null : prev))}
              onDrop={(e) => handleDrop(e, status)}
            >
              <div className="kanban-col-header">
                <div className="kanban-col-title">
                  <span
                    className="badge-dot"
                    style={{ background: STATUS_COLORS[status], width: 8, height: 8 }}
                  />
                  {status}
                  <span className="kanban-count">{items.length}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  style={{ padding: 4 }}
                  onClick={() => onQuickAdd(status)}
                  aria-label={`Add application to ${status}`}
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="kanban-cards">
                {items.map((app) => {
                  const overdue = isFollowUpOverdue(app.followUpDate, app.status);
                  return (
                    <div
                      key={app.id}
                      className="kanban-card"
                      draggable
                      onDragStart={(e) => handleDragStart(e, app.id)}
                      onDragEnd={handleDragEnd}
                      onClick={() => onSelect(app)}
                      style={{ opacity: draggingId === app.id ? 0.5 : 1 }}
                    >
                      <div className="kanban-card-top">
                        <div style={{ minWidth: 0 }}>
                          <div className="kanban-company">{app.company}</div>
                          <div className="kanban-role">{app.role}</div>
                        </div>
                        <PriorityBadge priority={app.priority} />
                      </div>

                      <div className="kanban-meta">
                        <span>{app.workMode}</span>
                        {(app.salaryMin != null || app.salaryMax != null) && (
                          <span className="tabular">
                            · {formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}
                          </span>
                        )}
                      </div>

                      {(overdue || app.followUpDate || app.interviews?.length > 0) && (
                        <div className="kanban-meta" style={{ marginTop: 8 }}>
                          {overdue ? (
                            <span className="overdue-chip">
                              <AlertTriangle size={10} />
                              Overdue {formatDate(app.followUpDate)}
                            </span>
                          ) : (
                            app.followUpDate && (
                              <span>Follow-up {formatDate(app.followUpDate)}</span>
                            )
                          )}
                          {app.interviews?.length > 0 && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, marginLeft: 'auto' }}>
                              <MessageSquare size={11} />
                              {app.interviews.length}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {items.length === 0 && (
                  <div className="kanban-empty">Drop a card here</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {withdrawn.length > 0 && (
        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8 }}>
          {withdrawn.length} withdrawn application{withdrawn.length > 1 ? 's' : ''} hidden from
          active board — switch to Table view to inspect all records.
        </p>
      )}
    </div>
  );
}
