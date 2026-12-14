import { useState } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import Modal from './Modal.jsx';
import { profileApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { REPORT_REASONS } from '../utils/constants.js';

export default function ReportModal({ profile, open, onClose }) {
  const toast = useToast();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await profileApi.report(profile.id, { reason, description });
      toast.success(data.message || 'Report submitted.');
      setDescription('');
      onClose?.();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Report this profile" description="Our moderators review every report.">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
          <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            Reports are confidential. Sexual solicitations, harassment, fake profiles and anyone under 18 are removed
            from the platform.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="report-reason">
            Reason
          </label>
          <select id="report-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="input">
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="report-details">
            What happened?
          </label>
          <textarea
            id="report-details"
            rows={4}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add any details that would help our team review this."
            className="input resize-y"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-outline">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-danger">
            {submitting ? 'Submitting…' : 'Submit report'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
