import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  CURRENCIES,
  PRIORITIES,
  WORK_MODES,
  toInputDate,
} from '../utils/format.js';

function initialForm(application, defaultStatus = 'Wishlist') {
  if (!application) {
    return {
      company: '',
      role: '',
      location: '',
      workMode: 'Remote',
      status: defaultStatus,
      priority: 'Medium',
      salaryMin: '',
      salaryMax: '',
      currency: 'USD',
      jobUrl: '',
      source: '',
      contactName: '',
      contactEmail: '',
      appliedDate: defaultStatus !== 'Wishlist' ? new Date().toISOString().slice(0, 10) : '',
      followUpDate: '',
      tags: '',
      notes: '',
    };
  }
  return {
    company: application.company || '',
    role: application.role || '',
    location: application.location || '',
    workMode: application.workMode || 'Remote',
    status: application.status || 'Wishlist',
    priority: application.priority || 'Medium',
    salaryMin: application.salaryMin ?? '',
    salaryMax: application.salaryMax ?? '',
    currency: application.currency || 'USD',
    jobUrl: application.jobUrl || '',
    source: application.source || '',
    contactName: application.contactName || '',
    contactEmail: application.contactEmail || '',
    appliedDate: toInputDate(application.appliedDate),
    followUpDate: toInputDate(application.followUpDate),
    tags: Array.isArray(application.tags) ? application.tags.join(', ') : '',
    notes: application.notes || '',
  };
}

export function ApplicationModal({ open, application, defaultStatus, onClose, onSave }) {
  const [form, setForm] = useState(() => initialForm(application, defaultStatus));
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initialForm(application, defaultStatus));
      setFieldErrors({});
      setFormError('');
    }
  }, [open, application, defaultStatus]);

  if (!open) return null;

  const isEdit = Boolean(application?.id);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function validateClient() {
    const errors = {};
    if (!form.company.trim()) errors.company = 'Company name is required.';
    if (!form.role.trim()) errors.role = 'Role title is required.';

    const min = form.salaryMin !== '' ? Number(form.salaryMin) : null;
    const max = form.salaryMax !== '' ? Number(form.salaryMax) : null;
    if (min !== null && (Number.isNaN(min) || min < 0)) errors.salaryMin = 'Enter a valid number.';
    if (max !== null && (Number.isNaN(max) || max < 0)) errors.salaryMax = 'Enter a valid number.';
    if (min !== null && max !== null && min > max) {
      errors.salaryMax = 'Maximum salary must be >= minimum salary.';
    }

    if (form.jobUrl.trim() && !/^https?:\/\//i.test(form.jobUrl.trim())) {
      errors.jobUrl = 'URL must start with http:// or https://';
    }
    if (form.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
      errors.contactEmail = 'Enter a valid email address.';
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      location: form.location.trim(),
      workMode: form.workMode,
      status: form.status,
      priority: form.priority,
      salaryMin: form.salaryMin === '' ? null : Number(form.salaryMin),
      salaryMax: form.salaryMax === '' ? null : Number(form.salaryMax),
      currency: form.currency,
      jobUrl: form.jobUrl.trim(),
      source: form.source.trim(),
      contactName: form.contactName.trim(),
      contactEmail: form.contactEmail.trim(),
      appliedDate: form.appliedDate || null,
      followUpDate: form.followUpDate || null,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: form.notes.trim(),
    };

    setSubmitting(true);
    try {
      await onSave(payload, application?.id);
      onClose();
    } catch (err) {
      setFormError(err.message || 'Unable to save application.');
      if (Array.isArray(err.details) && err.details.length) {
        const map = {};
        err.details.forEach((d) => {
          if (d.field) map[d.field] = d.message;
        });
        setFieldErrors(map);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <form className="modal" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} noValidate>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{isEdit ? 'Edit Application' : 'New Application'}</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {formError && (
            <div className="alert alert-error">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{formError}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <label htmlFor="app-company">Company *</label>
              <input
                id="app-company"
                className={`input${fieldErrors.company ? ' has-error' : ''}`}
                value={form.company}
                onChange={(e) => setField('company', e.target.value)}
                placeholder="e.g. Stripe"
                autoFocus
              />
              {fieldErrors.company && <span className="field-error">{fieldErrors.company}</span>}
            </div>

            <div className="field">
              <label htmlFor="app-role">Role Title *</label>
              <input
                id="app-role"
                className={`input${fieldErrors.role ? ' has-error' : ''}`}
                value={form.role}
                onChange={(e) => setField('role', e.target.value)}
                placeholder="e.g. Full-Stack Engineer"
              />
              {fieldErrors.role && <span className="field-error">{fieldErrors.role}</span>}
            </div>

            <div className="field">
              <label htmlFor="app-status">Status</label>
              <select
                id="app-status"
                className="select"
                value={form.status}
                onChange={(e) => setField('status', e.target.value)}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="app-priority">Priority</label>
              <select
                id="app-priority"
                className="select"
                value={form.priority}
                onChange={(e) => setField('priority', e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="app-workmode">Work Mode</label>
              <select
                id="app-workmode"
                className="select"
                value={form.workMode}
                onChange={(e) => setField('workMode', e.target.value)}
              >
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="app-location">Location</label>
              <input
                id="app-location"
                className="input"
                value={form.location}
                onChange={(e) => setField('location', e.target.value)}
                placeholder="e.g. Bengaluru, IN or Remote"
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="app-salmin">Salary Min</label>
              <input
                id="app-salmin"
                type="number"
                min="0"
                className={`input${fieldErrors.salaryMin ? ' has-error' : ''}`}
                value={form.salaryMin}
                onChange={(e) => setField('salaryMin', e.target.value)}
                placeholder="100000"
              />
              {fieldErrors.salaryMin && <span className="field-error">{fieldErrors.salaryMin}</span>}
            </div>
            <div className="field">
              <label htmlFor="app-salmax">Salary Max</label>
              <input
                id="app-salmax"
                type="number"
                min="0"
                className={`input${fieldErrors.salaryMax ? ' has-error' : ''}`}
                value={form.salaryMax}
                onChange={(e) => setField('salaryMax', e.target.value)}
                placeholder="140000"
              />
              {fieldErrors.salaryMax && <span className="field-error">{fieldErrors.salaryMax}</span>}
            </div>
            <div className="field">
              <label htmlFor="app-currency">Currency</label>
              <select
                id="app-currency"
                className="select"
                value={form.currency}
                onChange={(e) => setField('currency', e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="app-applied">Applied Date</label>
              <input
                id="app-applied"
                type="date"
                className="input"
                value={form.appliedDate}
                onChange={(e) => setField('appliedDate', e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="app-followup">Next Follow-up</label>
              <input
                id="app-followup"
                type="date"
                className="input"
                value={form.followUpDate}
                onChange={(e) => setField('followUpDate', e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="app-url">Job Posting URL</label>
              <input
                id="app-url"
                className={`input${fieldErrors.jobUrl ? ' has-error' : ''}`}
                value={form.jobUrl}
                onChange={(e) => setField('jobUrl', e.target.value)}
                placeholder="https://company.com/jobs/..."
              />
              {fieldErrors.jobUrl && <span className="field-error">{fieldErrors.jobUrl}</span>}
            </div>
            <div className="field">
              <label htmlFor="app-source">Source</label>
              <input
                id="app-source"
                className="input"
                value={form.source}
                onChange={(e) => setField('source', e.target.value)}
                placeholder="LinkedIn, Referral, Company Site..."
              />
            </div>
            <div className="field">
              <label htmlFor="app-contact-name">Contact / Recruiter</label>
              <input
                id="app-contact-name"
                className="input"
                value={form.contactName}
                onChange={(e) => setField('contactName', e.target.value)}
                placeholder="Recruiter name"
              />
            </div>
            <div className="field">
              <label htmlFor="app-contact-email">Contact Email</label>
              <input
                id="app-contact-email"
                type="email"
                className={`input${fieldErrors.contactEmail ? ' has-error' : ''}`}
                value={form.contactEmail}
                onChange={(e) => setField('contactEmail', e.target.value)}
                placeholder="recruiter@company.com"
              />
              {fieldErrors.contactEmail && (
                <span className="field-error">{fieldErrors.contactEmail}</span>
              )}
            </div>
            <div className="field span-2">
              <label htmlFor="app-tags">Tags</label>
              <input
                id="app-tags"
                className="input"
                value={form.tags}
                onChange={(e) => setField('tags', e.target.value)}
                placeholder="React, Node.js, FinTech (comma-separated)"
              />
            </div>
            <div className="field span-2">
              <label htmlFor="app-notes">Notes</label>
              <textarea
                id="app-notes"
                className="textarea"
                value={form.notes}
                onChange={(e) => setField('notes', e.target.value)}
                placeholder="Role highlights, resume version, prep checklist..."
              />
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create application'}
          </button>
        </div>
      </form>
    </div>
  );
}
