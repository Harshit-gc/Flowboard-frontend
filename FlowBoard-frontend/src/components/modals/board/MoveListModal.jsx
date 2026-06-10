import { useState, useEffect } from 'react';
import { boardApi } from '../../../api/boardApi';
import { listApi } from '../../../api/listApi';

const MoveListModal = ({ list, currentBoardId, workspaceId, onClose, onMove }) => {
  const [boards, setBoards] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [loading, setLoading] = useState(true);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workspaceId) return;
    const fetchBoards = async () => {
      try {
        const res = await boardApi.getByWorkspace(workspaceId);
        // exclude the current board from the target options
        const others = res.data.filter(
          (b) => b.boardId !== parseInt(currentBoardId)
        );
        setBoards(others);
        if (others.length > 0) setSelectedBoardId(String(others[0].boardId));
      } catch {
        setError('Failed to load boards in this workspace.');
      } finally {
        setLoading(false);
      }
    };
    fetchBoards();
  }, [workspaceId, currentBoardId]);

  const handleMove = async () => {
    if (!selectedBoardId) return;
    setMoving(true);
    setError('');
    try {
      await listApi.move(list.listId, {
        targetBoardId: parseInt(selectedBoardId),
      });
      onMove(list.listId);   // dispatch removeList from parent
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to move list.');
    } finally {
      setMoving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Move List</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Moving <span className="font-medium text-gray-700">"{list.name}"</span> to another board in this workspace.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse h-10 bg-gray-100 rounded-lg" />
            ))}
          </div>
        ) : boards.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-2">📋</div>
            <p className="text-sm text-gray-500">
              No other boards available in this workspace.
            </p>
          </div>
        ) : (
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Target Board
            </label>
            <select
              value={selectedBoardId}
              onChange={(e) => setSelectedBoardId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            >
              {boards.map((board) => (
                <option key={board.boardId} value={board.boardId}>
                  {board.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleMove}
            disabled={moving || loading || boards.length === 0}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {moving ? 'Moving...' : '↗️ Move List'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MoveListModal;