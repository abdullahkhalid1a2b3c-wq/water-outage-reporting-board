import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBoard } from '../context/BoardContext';
import { useToast } from '../components/Toast';
import FormField from '../components/FormField';
import DuplicateDialog from '../components/DuplicateDialog';
import { AREAS, ISSUE_TYPES, MIN_DESCRIPTION_LENGTH, MAX_DESCRIPTION_LENGTH } from '../constants';

function getLocalDatetimeNow() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function ReportForm() {
  const { getAuthHeader } = useAuth();
  const { createReport, updateReport, fetchReports, fetchSummary } = useBoard();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState({
    area: '',
    issue_type: '',
    description: '',
    contact: '',
    time_noticed: getLocalDatetimeNow(),
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [duplicateInfo, setDuplicateInfo] = useState(null);

  useEffect(() => {
    if (!isEditing) return;
    fetch(`/api/reports/${id}`, { headers: getAuthHeader() })
      .then((r) => r.json())
      .then((data) => {
        if (data && data.area) {
          const dt = new Date(data.time_noticed);
          const localVal = Number.isNaN(dt.getTime())
            ? getLocalDatetimeNow()
            : new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
          setFormData({
            area: data.area,
            issue_type: data.issue_type,
            description: data.description,
            contact: data.contact || '',
            time_noticed: localVal,
          });
        }
      })
      .catch(() => {});
  }, [isEditing, id, getAuthHeader]);

  const buildPayload = (extra = {}) => ({
    area: formData.area,
    issue_type: formData.issue_type,
    description: formData.description.trim(),
    contact: formData.contact.trim(),
    time_noticed: formData.time_noticed ? new Date(formData.time_noticed).toISOString() : '',
    ...extra,
  });

  const submitPayload = async (extra = {}) => {
    setSaving(true);
    setErrors({});
    try {
      const payload = buildPayload(extra);
      if (isEditing) {
        await updateReport(id, payload, getAuthHeader());
        showToast('Report updated successfully.', 'success');
      } else {
        const res = await createReport(payload, getAuthHeader());
        showToast(res.merged ? 'Merged with existing report.' : 'Outage report submitted.', 'success');
      }
      setDuplicateInfo(null);
      fetchReports();
      fetchSummary();
      navigate('/');
    } catch (err) {
      if (err.status === 409 && err.duplicate) {
        setDuplicateInfo(err.duplicate);
      } else if (err.status === 422 && err.fields) {
        const mapped = {};
        Object.entries(err.fields).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v[0] : v;
        });
        setErrors(mapped);
        showToast('Please fix the highlighted errors.', 'error');
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitPayload();
  };

  return (
    <section className="panel" style={{ maxWidth: '640px', margin: '0 auto' }} aria-labelledby="report-form-heading">
      <h2 id="report-form-heading">{isEditing ? 'Edit Outage Report' : 'Report a Water Outage'}</h2>

      <form onSubmit={handleSubmit} className="form-stack" noValidate>
        <FormField id="input-area" label="Area" required error={errors.area}>
          <select
            id="input-area"
            className={`form-control ${errors.area ? 'has-error' : ''}`}
            value={formData.area}
            onChange={(e) => setFormData((p) => ({ ...p, area: e.target.value }))}
          >
            <option value="">-- Select area --</option>
            {AREAS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </FormField>

        <FormField id="input-type" label="Issue Type" required error={errors.issue_type}>
          <select
            id="input-type"
            className={`form-control ${errors.issue_type ? 'has-error' : ''}`}
            value={formData.issue_type}
            onChange={(e) => setFormData((p) => ({ ...p, issue_type: e.target.value }))}
          >
            <option value="">-- Select issue type --</option>
            {Object.entries(ISSUE_TYPES).map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
        </FormField>

        <FormField
          id="input-desc"
          label="Description"
          required
          error={errors.description}
          hint={`${formData.description.length} / ${MAX_DESCRIPTION_LENGTH} characters (minimum ${MIN_DESCRIPTION_LENGTH})`}
        >
          <textarea
            id="input-desc"
            rows={4}
            className={`form-control ${errors.description ? 'has-error' : ''}`}
            value={formData.description}
            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe the outage in your area (15-300 characters)"
          />
        </FormField>

        <FormField id="input-contact" label="Contact Number (optional)" error={errors.contact}>
          <input
            id="input-contact"
            type="tel"
            className={`form-control ${errors.contact ? 'has-error' : ''}`}
            value={formData.contact}
            onChange={(e) => setFormData((p) => ({ ...p, contact: e.target.value }))}
            placeholder="03001234567"
          />
        </FormField>

        <FormField id="input-time" label="Time Noticed" required error={errors.time_noticed}>
          <input
            id="input-time"
            type="datetime-local"
            className={`form-control ${errors.time_noticed ? 'has-error' : ''}`}
            value={formData.time_noticed}
            onChange={(e) => setFormData((p) => ({ ...p, time_noticed: e.target.value }))}
          />
        </FormField>

        <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
          <Link to="/" className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Submit Report'}
          </button>
        </div>
      </form>

      <DuplicateDialog
        duplicate={duplicateInfo}
        busy={saving}
        onMerge={() => submitPayload({ onDuplicate: 'merge' })}
        onSubmitNew={() => submitPayload({ onDuplicate: 'new' })}
        onCancel={() => setDuplicateInfo(null)}
      />
    </section>
  );
}
