import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  INTERVIEW_FORMATS,
  INTERVIEW_OUTCOMES,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  formatSalaryRange,
  isFollowUpOverdue,
} from '../utils/format.js';
import { PriorityBadge } from './StatusBadge.jsx';

export function ApplicationDrawer({
  application,
  onClose,
  onEdit,
  onDeleteRequest,
  onStatusChange,
  onAddInterview,
  onUpdateInterview,
  onRemoveInterview,
  onAddNote,
}) {
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [interviewForm, setInterviewForm] = useState({
    roundName: '',
    scheduledAt: '',
    interviewer: '',
    format: 'Video',
    notes: '',
  });
  const [interviewError, setInterviewError] = useState('');
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(false);

  if (!application) return null;

  const overdue = isFollowUpOverdue(application.followUpDate, application.status);

  async function handleInterviewSubmit(e) {
    e.preventDefault();
    setInterviewError('');
    if (!interviewForm.roundName.trim() || !interviewForm.scheduledAt) {
      setInterviewError('Round name and scheduled date/time are required.');
      return;
    }
    setBusy(true);
    try {
      await onAddInterview(application.id, {
        ...interviewForm,
        roundName: interviewForm.roundName.trim(),
        interviewer: interviewForm.interviewer.trim(),
        notes: interviewForm.notes.trim(),
        scheduledAt: new Date(interviewForm.scheduledAt).toISOString(),
      });
      setInterviewForm({
        roundName: '',
        scheduledAt: '',
        interviewer: '',
        format: 'Video',
        notes: '',
      });
      setShowInterviewForm(false);
    } catch (err) {
      setInterviewError(err.message || 'Could not add interview round.');
    } finally {
      setBusy(false);
    }
  }

  async function handleNoteSubmit(e) {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      await onAddNote(application.id, trimmed);
      setNoteText('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 19, fontWeight: 700 }}>{application.company}</h2>
              <PriorityBadge priority={application.priority} />
              {overdue && (
                <span className="overdue-chip">
                  <AlertTriangle size={11} />
                  Follow-up overdue
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 3 }}>
              {application.role}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <select
                className="select"
                style={{ width: 'auto', padding: '5px 9px', fontSize: 12.5 }}
                value={application.status}
                onChange={(e) => onStatusChange(application.id, e.target.value)}
                aria-label="Application status"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onEdit(application)}
              >
                <Pencil size={13} />
                Edit
              </button>
              {application.jobUrl && (
                <a
                  href={application.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={13} />
                  Posting
                </a>
              )}
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={() => onDeleteRequest(application)}
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close details"
          >
            <X size={19} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="meta-grid">
            <div>
              <div className="meta-label">Compensation</div>
              <div className="meta-value tabular">
                {formatSalaryRange(application.salaryMin, application.salaryMax, application.currency)}
              </div>
            </div>
            <div>
              <div className="meta-label">Work Mode & Location</div>
              <div className="meta-value">
                {application.workMode}
                {application.location ? ` · ${application.location}` : ''}
              </div>
            </div>
            <div>
              <div className="meta-label">Applied Date</div>
              <div className="meta-value tabular">{formatDate(application.appliedDate)}</div>
            </div>
            <div>
              <div className="meta-label">Next Follow-up</div>
              <div
                className="meta-value tabular"
                style={{ color: overdue ? 'var(--danger)' : undefined }}
              >
                {formatDate(application.followUpDate)}
              </div>
            </div>
            <div>
              <div className="meta-label">Source</div>
              <div className="meta-value">{application.source || '—'}</div>
            </div>
            <div>
              <div className="meta-label">Contact</div>
              <div className="meta-value">
                {application.contactName || application.contactEmail ? (
                  <span>
                    {application.contactName || 'Recruiter'}
                    {application.contactEmail && (
                      <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)' }}>
                        {application.contactEmail}
                      </span>
                    )}
                  </span>
                ) : (
                  '—'
                )}
              </div>
            </div>
          </div>

          {application.tags?.length > 0 && (
            <div>
              <div className="drawer-section-title">Tags</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {application.tags.map((tag) => (
                  <span key={tag} className="tag-chip">{tag}</span>
                ))}
              </div>
            </div>
          )}

          {application.notes && (
            <div>
              <div className="drawer-section-title">Notes</div>
              <p
                style={{
                  fontSize: 13.5,
                  color: 'var(--text-secondary)',
                  whiteSpace: 'pre-wrap',
                  background: 'var(--surface-hover)',
                  padding: '11px 13px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                }}
              >
                {application.notes}
              </p>
            </div>
          )}

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div className="drawer-section-title" style={{ marginBottom: 0 }}>
                Interview Rounds ({application.interviews?.length || 0})
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowInterviewForm((v) => !v)}
              >
                <Plus size={13} />
                {showInterviewForm ? 'Cancel' : 'Add round'}
              </button>
            </div>

            {showInterviewForm && (
              <form
                onSubmit={handleInterviewSubmit}
                className="interview-card"
                style={{ marginBottom: 10, background: 'var(--surface-hover)' }}
              >
                {interviewError && <div className="field-error">{interviewError}</div>}
                <div className="form-grid">
                  <div className="field">
                    <label>Round Name *</label>
                    <input
                      className="input"
                      value={interviewForm.roundName}
                      onChange={(e) =>
                        setInterviewForm((p) => ({ ...p, roundName: e.target.value }))
                      }
                      placeholder="e.g. Technical Screen"
                    />
                  </div>
                  <div className="field">
                    <label>Scheduled Date & Time *</label>
                    <input
                      type="datetime-local"
                      className="input"
                      value={interviewForm.scheduledAt}
                      onChange={(e) =>
                        setInterviewForm((p) => ({ ...p, scheduledAt: e.target.value }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label>Format</label>
                    <select
                      className="select"
                      value={interviewForm.format}
                      onChange={(e) =>
                        setInterviewForm((p) => ({ ...p, format: e.target.value }))
                      }
                    >
                      {INTERVIEW_FORMATS.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Interviewer</label>
                    <input
                      className="input"
                      value={interviewForm.interviewer}
                      onChange={(e) =>
                        setInterviewForm((p) => ({ ...p, interviewer: e.target.value }))
                      }
                      placeholder="Name / panel"
                    />
                  </div>
                  <div className="field span-2">
                    <label>Notes</label>
                    <input
                      className="input"
                      value={interviewForm.notes}
                      onChange={(e) =>
                        setInterviewForm((p) => ({ ...p, notes: e.target.value }))
                      }
                      placeholder="Topics to prepare..."
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    Save round
                  </button>
                </div>
              </form>
            )}

            {application.interviews?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {application.interviews.map((round) => (
                  <div key={round.id} className="interview-card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div>
                        <strong style={{ fontSize: 13.5 }}>{round.roundName}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 8, marginTop: 2, alignItems: 'center' }}>
                          <Calendar size={12} />
                          {formatDateTime(round.scheduledAt)} · {round.format}
                          {round.interviewer ? ` · ${round.interviewer}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <select
                          className="inline-select"
                          value={round.outcome}
                          onChange={(e) =>
                            onUpdateInterview(application.id, round.id, { outcome: e.target.value })
                          }
                          aria-label={`Outcome for ${round.roundName}`}
                        >
                          {INTERVIEW_OUTCOMES.map((o) => (
                            <option key={o} value={o}>{o}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => onRemoveInterview(application.id, round.id)}
                          aria-label={`Remove ${round.roundName}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    {round.notes && (
                      <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{round.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                No interview rounds scheduled yet.
              </p>
            )}
          </div>

          <div>
            <div className="drawer-section-title">Activity Timeline</div>
            <form
              onSubmit={handleNoteSubmit}
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
            >
              <input
                className="input"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log a follow-up email, feedback, or quick note..."
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={busy || !noteText.trim()}
              >
                <Send size={13} />
                Add
              </button>
            </form>

            <div className="timeline">
              {(application.timeline || []).map((event) => (
                <div key={event.id || `${event.at}-${event.message}`} className="timeline-item">
                  <div className="timeline-msg">{event.message}</div>
                  <div className="timeline-time">{formatRelativeTime(event.at)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
