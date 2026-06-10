import { useState, useEffect } from 'react';
import { listApi } from '../../../api/listApi';
import { formatDate } from '../../../utils/dateUtils';

const ArchivedListsModal = ({ boardId, onClose, onUnarchive }) => {
  const [archivedLists, setArchivedLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unarchiving, setUnarchiving] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await listApi.getArchivedByBoard(boardId);
        setArchivedLists(Array.isArray(res.data) ? res.data : []);
      } catch {
        setError('Failed to load archived lists.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [boardId]);

  const handleUnarchive = async (listId) => {
    setUnarchiving(listId);
    try {
      await listApi.unarchive(listId);
      setArchivedLists((prev) => prev.filter((l) => l.listId !== listId));
      onUnarchive();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to unarchive list.');
    } finally {
      setUnarchiving(null);
    }
  };

  const handleDelete = async (listId) => {
    if (!window.confirm('Permanently delete this list? All its cards will also be deleted. This cannot be undone.')) return;
    try {
      await listApi.delete(listId);
      setArchivedLists((prev) => prev.filter((l) => l.listId !== listId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete list.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            Archived Lists
            {!loading && <span className="ml-2 text-sm font-normal text-gray-400">({archivedLists.length})</span>}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="flex gap-2">
                  <div className="h-7 bg-gray-200 rounded w-20" />
                  <div className="h-7 bg-gray-200 rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">⚠️ {error}</div>
        ) : archivedLists.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📦</div>
            <p className="text-sm text-gray-500">No archived lists on this board.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {archivedLists.map((list) => (
              <div key={list.listId} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-700 truncate">{list.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Archived · {list.updatedAt ? formatDate(list.updatedAt) : '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <button
                    onClick={() => handleUnarchive(list.listId)}
                    disabled={unarchiving === list.listId}
                    className="text-xs bg-indigo-100 text-indigo-600 hover:bg-indigo-200 px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition"
                  >
                    {unarchiving === list.listId ? 'Restoring...' : '↩ Restore'}
                  </button>
                  <button
                    onClick={() => handleDelete(list.listId)}
                    className="text-xs bg-red-100 text-red-600 hover:bg-red-200 px-3 py-1.5 rounded-lg font-medium transition"
                  >
                    🗑 Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button onClick={onClose} className="w-full mt-5 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
          Close
        </button>
      </div>
    </div>
  );
};

export default ArchivedListsModal;