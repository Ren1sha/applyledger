import { AlertTriangle, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  formatDate,
  formatSalaryRange,
  isFollowUpOverdue,
} from '../utils/format.js';
import { PriorityBadge } from './StatusBadge.jsx';

export function ApplicationsTable({
  applications,
  pagination,
  onSelect,
  onStatusChange,
  onDeleteRequest,
  onPageChange,
}) {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Company & Role</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Mode</th>
              <th>Salary Range</th>
              <th>Applied</th>
              <th>Follow-up</th>
              <th style={{ width: 64 }}></th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => {
              const overdue = isFollowUpOverdue(app.followUpDate, app.status);
              return (
                <tr key={app.id} onClick={() => onSelect(app)}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{app.company}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{app.role}</div>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select
                      className="inline-select"
                      value={app.status}
                      onChange={(e) => onStatusChange(app.id, e.target.value)}
                      aria-label={`Status for ${app.company}`}
                    >
                      {APPLICATION_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <PriorityBadge priority={app.priority} />
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{app.workMode}</td>
                  <td className="tabular" style={{ color: 'var(--text-secondary)' }}>
                    {formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}
                  </td>
                  <td className="tabular" style={{ color: 'var(--text-muted)' }}>
                    {formatDate(app.appliedDate)}
                  </td>
                  <td className="tabular">
                    {overdue ? (
                      <span className="overdue-chip">
                        <AlertTriangle size={11} />
                        {formatDate(app.followUpDate)}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>
                        {formatDate(app.followUpDate)}
                      </span>
                    )}
                  </td>
                  <td onClick={(e) => e.stopPropagation()} style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-icon"
                      onClick={() => onDeleteRequest(app)}
                      aria-label={`Delete ${app.company}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination && pagination.total > 0 && (
        <div className="pagination">
          <span>
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              <ChevronLeft size={14} />
              Prev
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
