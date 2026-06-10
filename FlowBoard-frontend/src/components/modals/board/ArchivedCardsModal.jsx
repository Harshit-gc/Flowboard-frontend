import { useState, useEffect } from 'react';
import { boardApi } from '../../../api/boardApi';
import { cardApi } from '../../../api/cardApi';

const ArchivedCardsModal = ({ boardId, currentUserId, onClose, onUnarchive }) => {
  const [archivedCards, setArchivedCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unarchiving, setUnarchiving] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [cardsRes, membersRes] = await Promise.all([
          cardApi.getArchivedByBoard(boardId),
          boardApi.getMembers(boardId),
        ]);
        setArchivedCards(Array.isArray(cardsRes.data) ? cardsRes.data : []);
        const me = membersRes.data.find(
          (m) => Number(m.userId) === Number(currentUserId)
        );
        setIsAdmin(me?.role === 'ADMIN');
      } catch {
        setError('Failed to load archived cards.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [boardId, currentUserId]);

  const handleUnarchive = async (cardId) => {
    setUnarchiving(cardId);
    try {
      await cardApi.unarchive(cardId);
      setArchivedCards((prev) => prev.filter((c) => c.cardId !== cardId));
      onUnarchive();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to restore card.');
    } finally {
      setUnarchiving(null);
    }
  };

  const handleDelete = async (cardId) => {
    if (!window.confirm('Permanently delete this card? This cannot be undone.')) return;
    try {
      await cardApi.delete(cardId);
      setArchivedCards((prev) => prev.filter((c) => c.cardId !== cardId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete card.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            Archived Cards
            {!loading && (
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({archivedCards.length})
              </span>
            )}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {!loading && !isAdmin && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm flex items-center gap-2">
            <span>⚠️</span>
            <span>Only board Admins can restore or delete archived cards.</span>
          </div>
        )}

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
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            ⚠️ {error}
          </div>
        ) : archivedCards.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📦</div>
            <p className="text-sm text-gray-500">No archived cards on this board.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {archivedCards.map((card) => (
              <div
                key={card.cardId}
                className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-700 truncate">{card.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {card.priority && (
                      <span className="mr-2">🔴 {card.priority}</span>
                    )}
                    {card.dueDate && (
                      <span>🗓 {card.dueDate.split('T')[0]}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  {isAdmin ? (
                    <>
                      <button
                        onClick={() => handleUnarchive(card.cardId)}
                        disabled={unarchiving === card.cardId}
                        className="text-xs bg-indigo-100 text-indigo-600 hover:bg-indigo-200 px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition"
                      >
                        {unarchiving === card.cardId ? 'Restoring...' : '↩ Restore'}
                      </button>
                      <button
                        onClick={() => handleDelete(card.cardId)}
                        className="text-xs bg-red-100 text-red-600 hover:bg-red-200 px-3 py-1.5 rounded-lg font-medium transition"
                      >
                        🗑 Delete
                      </button>
                    </>
                  ) : (
                    <span style={{ fontSize: 12, color: '#9ca3af', fontStyle: 'italic' }}>
                      View only
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full mt-5 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default ArchivedCardsModal;