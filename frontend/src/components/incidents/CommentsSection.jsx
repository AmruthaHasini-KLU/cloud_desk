import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { formatDateTime } from '../../utils/constants';
import { RoleBadge } from '../common/Badge';

export const CommentsSection = ({ comments = [], onAddComment, submitting = false }) => {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!message.trim()) {
      setError('Please enter a comment before posting.');
      return;
    }
    setError('');
    const ok = await onAddComment(message.trim());
    if (ok) {
      setMessage('');
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
        <MessageSquare className="h-4 w-4 text-slate-500" />
        <h3 className="text-sm font-semibold text-slate-900">
          Discussion ({comments.length})
        </h3>
      </div>

      <div className="divide-y divide-slate-100 px-5">
        {comments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No comments yet. Share investigation updates below.
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment._id} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {comment.userId?.name || 'Unknown User'}
                  </span>
                  {comment.userId?.role && <RoleBadge role={comment.userId.role} />}
                </div>
                <span className="text-xs text-slate-400">{formatDateTime(comment.createdAt)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{comment.message}</p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-slate-50/60 p-5">
        <label htmlFor="new-comment" className="sr-only">
          Add comment
        </label>
        <textarea
          id="new-comment"
          rows={3}
          maxLength={2000}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'new-comment-error' : undefined}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (error) setError('');
          }}
          placeholder="Add investigation notes, mitigation steps, or status updates..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        {error && (
          <p id="new-comment-error" role="alert" className="mt-1 text-xs text-red-600">
            {error}
          </p>
        )}
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </div>
      </form>
    </div>
  );
};
