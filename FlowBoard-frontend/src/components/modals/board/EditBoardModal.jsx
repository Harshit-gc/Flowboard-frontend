import { useState } from 'react';
import { boardApi } from '../../../api/boardApi';

const EditBoardModal = ({ board, onClose, onUpdate }) => {
  const [form, setForm] = useState({
    name: board.name || '',
    description: board.description || '',
    background: board.background || '',
    visibility: board.visibility || 'PRIVATE',
    workspaceId: board.workspaceId,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [urlError, setUrlError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const isImageUrl = form.background.startsWith('http') || form.background.startsWith('/');
  const isHexColor = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(form.background);

  const handleBackgroundChange = (val) => {
    setForm({ ...form, background: val });
    setUrlError('');
    setPreviewFailed(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Board name is required.'); return; }
    if (isImageUrl && previewFailed) {
      setUrlError('Image URL is invalid or could not be loaded. Please use a different URL.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await boardApi.update(board.boardId, form);
      onUpdate(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update board.');
    } finally {
      setLoading(false);
    }
  };

  // Quick preset colors
  const presetColors = [
    '#1d2b3a', '#6366f1', '#0ea5e9', '#10b981',
    '#f59e0b', '#ef4444', '#8b5cf6', '#f97316',
    '#14b8a6', '#ec4899', '#64748b', '#1e293b',
  ];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Edit Board Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2">
            <span>⚠️</span><span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Board Name</label>
            <input
              value={form.name}
              onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(''); }}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              placeholder="Enter board name"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              placeholder="Optional description"
              rows={2}
            />
          </div>

          {/* Background */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Background</label>

            {/* Color wheel + hex input row */}
            <div className="flex items-center gap-3 mb-3">
              {/* Native color picker wheel */}
              <div style={{ position: 'relative', width: 38, height: 38, flexShrink: 0 }}>
                <input
                  type="color"
                  value={isHexColor ? form.background : '#1d2b3a'}
                  onChange={(e) => handleBackgroundChange(e.target.value)}
                  style={{
                    position: 'absolute', inset: 0, width: '100%', height: '100%',
                    opacity: 0, cursor: 'pointer', zIndex: 2,
                  }}
                  title="Pick a color"
                />
                {/* Visual circle showing current color */}
                <div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  background: isHexColor ? form.background : 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)',
                  border: '2px solid #e5e7eb', cursor: 'pointer',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                }} />
              </div>

              {/* Text input for hex or URL */}
              <input
                value={form.background}
                onChange={(e) => handleBackgroundChange(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                placeholder="e.g. #4F46E5 or image URL"
              />
            </div>

            {/* Preset color swatches */}
            <div className="flex flex-wrap gap-2 mb-3">
              {presetColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleBackgroundChange(color)}
                  style={{
                    width: 26, height: 26, borderRadius: '50%',
                    background: color, border: form.background === color ? '3px solid #6366f1' : '2px solid #e5e7eb',
                    cursor: 'pointer', flexShrink: 0,
                    boxShadow: form.background === color ? '0 0 0 2px #fff, 0 0 0 4px #6366f1' : 'none',
                    transition: 'box-shadow 0.15s',
                  }}
                  title={color}
                />
              ))}
            </div>

            {/* URL error */}
            {urlError && (
              <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2">
                <span>⚠️</span><span>{urlError}</span>
              </div>
            )}

            {/* Live preview */}
            {form.background && (
              <div style={{ marginTop: 8 }}>
                <p className="text-xs text-gray-400 mb-1">Preview</p>
                <div style={{
                  height: 56, borderRadius: 10, border: '1px solid #e5e7eb', overflow: 'hidden',
                  background: isImageUrl ? undefined : (form.background || '#1d2b3a'),
                  backgroundImage: isImageUrl ? `url(${form.background})` : undefined,
                  backgroundSize: 'cover', backgroundPosition: 'center',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {isImageUrl && (
                    <img
                      src={form.background}
                      alt=""
                      onError={() => {
                        setPreviewFailed(true);
                        setUrlError('Image URL is invalid or could not be loaded. Please use a different URL.');
                      }}
                      onLoad={() => { setPreviewFailed(false); setUrlError(''); }}
                      style={{ display: 'none' }}
                    />
                  )}
                  {previewFailed && (
                    <span style={{ fontSize: 12, color: '#ef4444', background: 'rgba(255,255,255,0.9)', padding: '4px 10px', borderRadius: 6 }}>
                      ⚠️ Image failed to load
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Visibility</label>
            <select
              value={form.visibility}
              onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            >
              <option value="PRIVATE">🔒 Private — Only members can view</option>
              <option value="PUBLIC">🌐 Public — Anyone can view</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={loading || (isImageUrl && previewFailed)}
              className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditBoardModal;