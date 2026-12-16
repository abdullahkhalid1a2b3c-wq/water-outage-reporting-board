import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useBoard } from '../context/BoardContext';
import { MIN_TITLE_LENGTH, MAX_TITLE_LENGTH, MIN_MESSAGE_LENGTH, MAX_MESSAGE_LENGTH } from '../constants';

export default function AdminNotices() {
  const { user, getAuthHeader } = useAuth();
  const { notices, fetchNotices, createNotice, updateNotice, deleteNotice } = useBoard();

  const [showForm, setShowForm] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [formData, setFormData] = useState({ title: '', message: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length < MIN_TITLE_LENGTH) {
      newErrors.title = `Title must be at least ${MIN_TITLE_LENGTH} characters`;
    } else if (formData.title.length > MAX_TITLE_LENGTH) {
      newErrors.title = `Title must not exceed ${MAX_TITLE_LENGTH} characters`;
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.length < MIN_MESSAGE_LENGTH) {
      newErrors.message = `Message must be at least ${MIN_MESSAGE_LENGTH} characters`;
    } else if (formData.message.length > MAX_MESSAGE_LENGTH) {
      newErrors.message = `Message must not exceed ${MAX_MESSAGE_LENGTH} characters`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      if (editingNotice) {
        await updateNotice(editingNotice.id, formData, getAuthHeader());
      } else {
        await createNotice(formData, getAuthHeader());
      }
      fetchNotices();
      resetForm();
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (notice) => {
    setEditingNotice(notice);
    setFormData({ title: notice.title, message: notice.message });
    setShowForm(true);
  };

  const handleDelete = async (notice) => {
    if (!confirm('Are you sure you want to delete this notice?')) return;

    setDeleting(notice.id);
    try {
      await deleteNotice(notice.id, getAuthHeader());
      fetchNotices();
    } catch (e) {
      alert(e.message);
    } finally {
      setDeleting(null);
    }
  };

  const resetForm = () => {
    setFormData({ title: '', message: '' });
    setErrors({});
    setEditingNotice(null);
    setShowForm(false);
  };

  const cancelEdit = () => {
    resetForm();
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Notices</h1>
            <p className="mt-1 text-sm text-gray-500">Manage announcements for all users</p>
          </div>

          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700"
          >
            + New Notice
          </button>
        </div>

        {/* Notice Form */}
        {(showForm || editingNotice) && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              {editingNotice ? 'Edit Notice' : 'Create Notice'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  value={formData.title}
                  onChange={handleChange}
                  maxLength={MAX_TITLE_LENGTH}
                  className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                    errors.title ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Notice title"
                />
                <div className="flex justify-between text-sm mt-1">
                  <span className={errors.title ? 'text-red-600' : 'text-gray-500'}>
                    {errors.title || `${formData.title.length}/${MAX_TITLE_LENGTH} characters`}
                  </span>
                  <span className="text-gray-400">Min {MIN_TITLE_LENGTH}</span>
                </div>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  rows={5}
                  maxLength={MAX_MESSAGE_LENGTH}
                  className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                    errors.message ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Notice message..."
                />
                <div className="flex justify-between text-sm mt-1">
                  <span className={errors.message ? 'text-red-600' : 'text-gray-500'}>
                    {errors.message || `${formData.message.length}/${MAX_MESSAGE_LENGTH} characters`}
                  </span>
                  <span className="text-gray-400">Min {MIN_MESSAGE_LENGTH}</span>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : editingNotice ? 'Update Notice' : 'Create Notice'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Notices List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {notices.length === 0 ? (
            <div className="p-12 text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No notices yet</h3>
              <p className="mt-1 text-sm text-gray-500">Create a notice to announce updates to all users.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {notices.map(notice => (
                <div key={notice.id} className="p-6 hover:bg-gray-50">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{notice.title}</h3>
                        <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded">
                          #{notice.id.slice(-8)}
                        </span>
                      </div>

                      <p className="text-gray-600 mb-3">{notice.message}</p>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                        <span>👤 {notice.author_name}</span>
                        <span>📅 {formatDate(notice.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(notice)}
                        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(notice)}
                        disabled={deleting === notice.id}
                        className="px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 disabled:opacity-50"
                      >
                        {deleting === notice.id ? '...' : 'Delete'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}