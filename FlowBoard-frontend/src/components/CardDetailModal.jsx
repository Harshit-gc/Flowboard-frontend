import { useEffect, useState } from 'react';
import { cardApi } from '../api/cardApi';
import { commentApi } from '../api/commentApi';
import { labelApi } from '../api/labelApi';
import { authApi } from '../api/authApi';
import { useSelector } from 'react-redux';
import { useAuth } from '../hooks/useAuth';
import { PRIORITY_COLORS, STATUS_COLORS, PRIORITY, STATUS } from '../utils/constants';
import { formatDate, formatDateTime, timeAgo } from '../utils/dateUtils';
import { useDispatch } from 'react-redux';
import { removeCard, updateCard } from '../store/boardSlice';

const formatActivity = (action, oldValue, newValue) => {
  switch (action) {
    case 'CREATED': return `created this card`;
    case 'TITLE_CHANGED': return `renamed card from "${oldValue}" to "${newValue}"`;
    case 'PRIORITY_CHANGED': return `changed priority from ${oldValue} to ${newValue}`;
    case 'STATUS_CHANGED': return `changed status from ${oldValue?.replace('_', ' ')} to ${newValue?.replace('_', ' ')}`;
    case 'DUE_DATE_CHANGED': return `changed due date from ${oldValue} to ${newValue}`;
    case 'START_DATE_CHANGED': return `changed start date from ${oldValue} to ${newValue}`;
    case 'ASSIGNEE_CHANGED': return `changed assignee`;
    case 'MOVED': return `moved this card to a different list`;
    case 'ARCHIVED': return `archived this card`;
    case 'UNARCHIVED': return `restored this card`;
    default: return action?.toLowerCase().replace('_', ' ') || 'made a change';
  }
};

const PRIORITY_DOT = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#ef4444',
  CRITICAL: '#7c3aed',
};

const CardDetailModal = ({ card: initialCard, onClose, onUpdate }) => {
  const { userId } = useAuth();
  const { labels: boardLabels } = useSelector((s) => s.board);
  const [card, setCard] = useState(initialCard);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [cardLabels, setCardLabels] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [editingComment, setEditingComment] = useState(null);
  const [editText, setEditText] = useState('');
  const [replies, setReplies] = useState({});
  const [editDesc, setEditDesc] = useState(false);
  const [desc, setDesc] = useState(initialCard.description || '');
  const [editTitle, setEditTitle] = useState(false);
  const [title, setTitle] = useState(initialCard.title);
  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const dispatch = useDispatch();
  const [archiving, setArchiving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [showAddChecklist, setShowAddChecklist] = useState(false);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [creatingChecklist, setCreatingChecklist] = useState(false);
  const [newItemText, setNewItemText] = useState({});
  const [addingItem, setAddingItem] = useState({});
  const [deletingChecklist, setDeletingChecklist] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [newItemDueDate, setNewItemDueDate] = useState({});
  const [newItemAssigneeSearch, setNewItemAssigneeSearch] = useState({});
  const [newItemAssignee, setNewItemAssignee] = useState({});
  const [newItemAssigneeResults, setNewItemAssigneeResults] = useState({});
  const [showLabelPanel, setShowLabelPanel] = useState(false);
  const [canArchive, setCanArchive] = useState(false);

  useEffect(() => { fetchDetails(); }, [card.cardId]);

  useEffect(() => {
    const checkRole = async () => {
      try {
        const { boardApi } = await import('../api/boardApi');
        const res = await boardApi.getMembers(card.boardId);
        const me = res.data.find((m) => Number(m.userId) === Number(userId));
        setCanArchive(me?.role === 'ADMIN');
      } catch {
        setCanArchive(false);
      }
    };
    checkRole();
  }, [card.boardId, userId]);

  const fetchDetails = async () => {
    try {
      const [cardRes, commentsRes, activityRes, checklistsRes, labelsRes, attachRes] = await Promise.all([
        cardApi.getById(card.cardId),
        commentApi.getByCard(card.cardId),
        cardApi.getActivity(card.cardId),
        labelApi.getChecklists(card.cardId),
        labelApi.getCardLabels(card.cardId),
        commentApi.getAttachments(card.cardId),
      ]);
      let assigneeName = null;
      if (cardRes.data.assigneeId) {
        try {
          const profileRes = await authApi.getProfile(cardRes.data.assigneeId);
          assigneeName = profileRes.data.fullName;
        } catch { assigneeName = null; }
      }
      setCard({ ...cardRes.data, assigneeName });
      const commentsWithNames = await Promise.all(
        (Array.isArray(commentsRes.data) ? commentsRes.data : []).map(async (comment) => {
          try {
            const profileRes = await authApi.getProfile(comment.authorId);
            return { ...comment, authorName: profileRes.data.fullName };
          } catch {
            return { ...comment, authorName: 'Unknown' };
          }
        })
      );
      setComments(commentsWithNames);
      const activityWithNames = await Promise.all(
        (Array.isArray(activityRes.data) ? activityRes.data : []).map(async (act) => {
          try {
            const profileRes = await authApi.getProfile(act.actorId);
            return { ...act, actorName: profileRes.data.fullName };
          } catch { return { ...act, actorName: 'Unknown' }; }
        })
      );
      setActivity(activityWithNames);
      const rawChecklists = Array.isArray(checklistsRes.data) ? checklistsRes.data : [];
      const checklistsWithItems = await Promise.all(
        rawChecklists.map(async (cl) => {
          try {
            const itemsRes = await labelApi.getChecklistItems(cl.checklistId);
            const items = Array.isArray(itemsRes.data) ? itemsRes.data : [];
            const itemsWithNames = await Promise.all(
              items.map(async (item) => {
                if (!item.assigneeId) return item;
                try {
                  const profileRes = await authApi.getProfile(item.assigneeId);
                  return { ...item, assigneeName: profileRes.data.fullName };
                } catch { return { ...item, assigneeName: null }; }
              })
            );
            return { ...cl, items: itemsWithNames };
          } catch { return { ...cl, items: [] }; }
        })
      );
      setChecklists(checklistsWithItems);
      setCardLabels(Array.isArray(labelsRes.data) ? labelsRes.data : []);
      setAttachments(Array.isArray(attachRes.data) ? attachRes.data : []);
    } catch (err) {
      console.error('Failed to load card details:', err.response?.data);
    }
  };

  const handleUpdateCard = async (updates) => {
    try {
      const payload = {
        listId: card.listId,
        boardId: card.boardId,
        coverColor: card.coverColor,
        ...updates, // ← only send what actually changed
      };
      const res = await cardApi.update(card.cardId, payload);
      setCard(res.data);
      onUpdate();
    } catch (err) {
      console.error('Failed to update card:', err.response?.data);
      alert(err.response?.data?.message || 'Failed to update card.');
    }
  };

  const handlePriority = async (priority) => {
    try { await cardApi.setPriority(card.cardId, { priority }); setCard({ ...card, priority }); onUpdate(); } catch {}
  };

  const handleStatus = async (status) => {
    try { await cardApi.setStatus(card.cardId, { status }); setCard({ ...card, status }); onUpdate(); } catch {}
  };

  const handleFetchReplies = async (commentId) => {
    if (replies[commentId]) {
      setReplies((prev) => { const updated = { ...prev }; delete updated[commentId]; return updated; });
      return;
    }
    try {
      const res = await commentApi.getReplies(commentId);
      const repliesWithNames = await Promise.all(
        (Array.isArray(res.data) ? res.data : []).map(async (reply) => {
          try {
            const profileRes = await authApi.getProfile(reply.authorId);
            return { ...reply, authorName: profileRes.data.fullName };
          } catch {
            return { ...reply, authorName: 'Unknown' };
          }
        })
      );
      setReplies((prev) => ({ ...prev, [commentId]: repliesWithNames }));
    } catch (err) { console.error('Failed to load replies:', err); }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await commentApi.add({ cardId: card.cardId, content: newComment.trim() });
      if (res.data) {
        setComments((prev) => [...prev, res.data]);
        setNewComment('');
        try {
          const countRes = await commentApi.getCommentCount(card.cardId);
          dispatch(updateCard({ cardId: card.cardId, commentCount: countRes.data }));
        } catch {}
      }
    } catch (err) {
      console.error('Failed to post comment:', err.response?.data);
      alert(err.response?.data?.message || 'Failed to post comment. Please try again.');
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !replyingTo) return;
    try {
      const res = await commentApi.add({ cardId: card.cardId, content: replyText, parentCommentId: replyingTo.commentId });
      setReplies((prev) => ({ ...prev, [replyingTo.commentId]: [...(prev[replyingTo.commentId] || []), res.data] }));
      setReplyText(''); setReplyingTo(null);
    } catch (err) { alert(err.response?.data?.message || 'Failed to post reply.'); }
  };

  const handleEditComment = async (commentId) => {
    if (!editText.trim()) return;
    try {
      const res = await commentApi.update(commentId, { content: editText });
      setComments((prev) => prev.map((c) => c.commentId === commentId ? { ...c, content: res.data.content } : c));
      setEditingComment(null); setEditText('');
    } catch (err) { alert(err.response?.data?.message || 'Failed to edit comment.'); }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment? This cannot be undone.')) return;
    try {
      await commentApi.delete(commentId);
      setComments((prev) => prev.map((c) => c.commentId === commentId ? { ...c, content: '[deleted]', isDeleted: true } : c));
      try {
        const countRes = await commentApi.getCommentCount(card.cardId);
        dispatch(updateCard({ cardId: card.cardId, commentCount: countRes.data }));
      } catch {}
    } catch (err) { alert(err.response?.data?.message || 'Failed to delete comment.'); }
  };

  const handleTitleSave = async () => {
    if (!title.trim()) return;
    await handleUpdateCard({ title });
    setEditTitle(false);
  };

  const handleDescSave = async () => {
    await handleUpdateCard({ description: desc });
    setEditDesc(false);
  };

  const handleToggleLabel = async (label) => {
    const has = cardLabels.find((l) => l.labelId === label.labelId);
    try {
      if (has) { await labelApi.removeFromCard(card.cardId, label.labelId); setCardLabels(cardLabels.filter((l) => l.labelId !== label.labelId)); }
      else { await labelApi.addToCard(card.cardId, label.labelId); setCardLabels([...cardLabels, label]); }
    } catch (err) { alert(err.response?.data?.message || 'Failed to update label.'); }
  };

  const searchUsers = async (name) => {
    setUserSearch(name);
    if (!name.trim()) { setSearchResults([]); return; }
    try { const res = await authApi.searchUsers(name); setSearchResults(res.data); } catch {}
  };

  const handleAttachment = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const fileUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      await commentApi.addAttachment({ cardId: card.cardId, fileName: file.name, fileUrl, fileType: file.type, sizeKb: Math.round(file.size / 1024) });
      await fetchDetails();
    } catch (err) { alert(err.response?.data?.message || 'Failed to upload attachment.'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    if (!window.confirm('Delete this attachment?')) return;
    try { await commentApi.deleteAttachment(attachmentId); setAttachments((prev) => prev.filter((a) => a.attachmentId !== attachmentId)); }
    catch (err) { alert(err.response?.data?.message || 'Failed to delete attachment.'); }
  };

  const handlePreview = async (attachmentId) => {
    setLoadingPreview(true);
    try { const res = await commentApi.getAttachmentById(attachmentId); setPreviewAttachment(res.data); }
    catch (err) { alert(err.response?.data?.message || 'Failed to load attachment.'); }
    finally { setLoadingPreview(false); }
  };

  const handleAssign = async (assigneeId) => {
    setAssigning(true);
    try {
      const res = await cardApi.setAssignee(card.cardId, { assigneeId });
      let assigneeName = null;
      try { const profileRes = await authApi.getProfile(assigneeId); assigneeName = profileRes.data.fullName; } catch {}
      setCard({ ...res.data, assigneeName }); setSearchResults([]); setUserSearch(''); onUpdate();
    } catch (err) { alert(err.response?.data?.message || 'Failed to assign member.'); }
    finally { setAssigning(false); }
  };

  const handleUnassign = async () => {
    if (!window.confirm('Remove assignee from this card?')) return;
    setAssigning(true);
    try { const res = await cardApi.setAssignee(card.cardId, { assigneeId: null }); setCard({ ...res.data, assigneeName: null }); onUpdate(); }
    catch (err) { alert(err.response?.data?.message || 'Failed to remove assignee.'); }
    finally { setAssigning(false); }
  };

  const handleCreateChecklist = async (e) => {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;
    setCreatingChecklist(true);
    try {
      const res = await labelApi.createChecklist({ cardId: card.cardId, title: newChecklistTitle.trim() });
      setChecklists((prev) => [...prev, { ...res.data, items: [] }]);
      setNewChecklistTitle(''); setShowAddChecklist(false);
    } catch (err) { alert(err.response?.data?.message || 'Failed to create checklist.'); }
    finally { setCreatingChecklist(false); }
  };

  const handleDeleteChecklist = async (checklistId) => {
    if (!window.confirm('Delete this checklist and all its items?')) return;
    setDeletingChecklist(checklistId);
    try { await labelApi.deleteChecklist(checklistId); setChecklists((prev) => prev.filter((cl) => cl.checklistId !== checklistId)); }
    catch (err) { alert(err.response?.data?.message || 'Failed to delete checklist.'); }
    finally { setDeletingChecklist(null); }
  };

  const handleAddChecklistItem = async (e, checklistId) => {
    e.preventDefault();
    const text = newItemText[checklistId]?.trim();
    if (!text) return;
    setAddingItem((prev) => ({ ...prev, [checklistId]: true }));
    try {
      const res = await labelApi.addChecklistItem({ checklistId, text, assigneeId: newItemAssignee[checklistId]?.userId || null, dueDate: newItemDueDate[checklistId] || null });
      const newItem = { ...res.data, assigneeName: newItemAssignee[checklistId]?.fullName || null };
      setChecklists((prev) => prev.map((cl) => cl.checklistId === checklistId ? { ...cl, items: [...(cl.items || []), newItem] } : cl));
      setNewItemText((prev) => ({ ...prev, [checklistId]: '' }));
      setNewItemDueDate((prev) => ({ ...prev, [checklistId]: '' }));
      setNewItemAssignee((prev) => ({ ...prev, [checklistId]: null }));
      setNewItemAssigneeSearch((prev) => ({ ...prev, [checklistId]: '' }));
      setNewItemAssigneeResults((prev) => ({ ...prev, [checklistId]: [] }));
    } catch (err) { alert(err.response?.data?.message || 'Failed to add item.'); }
    finally { setAddingItem((prev) => ({ ...prev, [checklistId]: false })); }
  };

  const handleItemAssigneeSearch = async (checklistId, name) => {
    setNewItemAssigneeSearch((prev) => ({ ...prev, [checklistId]: name }));
    if (!name.trim()) { setNewItemAssigneeResults((prev) => ({ ...prev, [checklistId]: [] })); return; }
    try {
      const res = await authApi.searchUsers(name);
      setNewItemAssigneeResults((prev) => ({ ...prev, [checklistId]: Array.isArray(res.data) ? res.data : [] }));
    } catch { setNewItemAssigneeResults((prev) => ({ ...prev, [checklistId]: [] })); }
  };

  const handleDeleteChecklistItem = async (checklistId, itemId) => {
    setDeletingItem(itemId);
    try {
      await labelApi.deleteChecklistItem(itemId);
      setChecklists((prev) => prev.map((cl) => cl.checklistId === checklistId ? { ...cl, items: cl.items.filter((i) => i.itemId !== itemId) } : cl));
    } catch (err) { alert(err.response?.data?.message || 'Failed to delete item.'); }
    finally { setDeletingItem(null); }
  };

  const handleToggleItem = async (checklistId, itemId) => {
    try {
      const res = await labelApi.toggleChecklistItem(itemId);
      setChecklists((prev) => prev.map((cl) => cl.checklistId === checklistId ? { ...cl, items: cl.items.map((i) => i.itemId === itemId ? { ...i, completed: res.data.completed } : i) } : cl));
    } catch (err) { alert(err.response?.data?.message || 'Failed to toggle item.'); }
  };

  const totalItems = checklists.reduce((sum, cl) => sum + (cl.items?.length || 0), 0);
  const completedItems = checklists.reduce((sum, cl) => sum + (cl.items?.filter((i) => i.completed || i.isCompleted).length || 0), 0);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full shadow-2xl flex flex-col" style={{ maxWidth: '900px', maxHeight: '90vh' }}>

        {/* ── Header ── */}
        <div className="flex items-start gap-3 px-6 pt-5 pb-4 border-b border-gray-100 shrink-0">
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:text-gray-600 hover:border-gray-300 transition shrink-0 mt-0.5"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="flex-1 min-w-0">
            {editTitle ? (
              <div className="flex gap-2 items-center">
                <input
                  autoFocus value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
                  className="flex-1 text-lg font-bold text-gray-800 border border-indigo-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <button onClick={handleTitleSave} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg font-medium">Save</button>
                <button onClick={() => setEditTitle(false)} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
              </div>
            ) : (
              <h2 className="text-lg font-bold text-gray-800 leading-tight truncate">{card.title}</h2>
            )}
            <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-400">
              {card.status && (
                <>
                  <span className="text-indigo-500 font-medium">{card.status.replace(/_/g, ' ')}</span>
                </>
              )}  
            </div>
          </div>
          <button
            onClick={() => setEditTitle(true)}
            className="text-gray-300 hover:text-gray-500 transition shrink-0 mt-1 p-1"
            title="Edit title"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9.5 2L12 4.5 4.5 12H2v-2.5L9.5 2z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        {/* ── 3-Column Body ── */}
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* ── Column 1: Description, Status, Priority, Dates, Assignee, Labels, Checklist ── */}
          <div className="w-64 shrink-0 border-r border-gray-100 overflow-y-auto p-5 space-y-5">

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-700">Description</span>
                {!editDesc && (
                  <button onClick={() => setEditDesc(true)} className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">Edit</button>
                )}
              </div>
              {editDesc ? (
                <div>
                  <textarea
                    autoFocus value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    rows={4}
                    className="w-full text-xs border border-indigo-300 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none text-gray-600"
                    placeholder="Add a description..."
                  />
                  <div className="flex gap-2 mt-1.5">
                    <button onClick={handleDescSave} className="text-xs bg-indigo-600 text-white px-3 py-1 rounded-lg font-medium">Save</button>
                    <button onClick={() => setEditDesc(false)} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
                  </div>
                </div>
              ) : (
                <p onClick={() => setEditDesc(true)} className="text-xs text-gray-500 cursor-pointer hover:text-gray-700 leading-relaxed min-h-[36px]">
                  {card.description || <span className="text-gray-300 italic">Add a description...</span>}
                </p>
              )}
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Status</label>
              <div className="relative">
                <select
                  value={card.status || 'TO_DO'}
                  onChange={(e) => handleStatus(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white appearance-none pr-7 text-gray-700"
                >
                  {Object.values(STATUS).map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
                <svg className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Priority</label>
              <div className="relative">
                <select
                  value={card.priority || ''}
                  onChange={(e) => handlePriority(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg pl-7 pr-7 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white appearance-none text-gray-700"
                >
                  <option value="">No Priority</option>
                  {Object.values(PRIORITY).map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <span
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full pointer-events-none"
                  style={{ backgroundColor: card.priority ? PRIORITY_DOT[card.priority] : '#d1d5db' }}
                />
                <svg className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Start Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={card.startDate ? card.startDate.split('T')[0] : ''}
                  onChange={(e) => handleUpdateCard({ startDate: e.target.value })}
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-indigo-200 text-gray-700"
                />
                <svg className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <rect x="1" y="2" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M1 5h11M4 1v2M9 1v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Due Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={card.dueDate ? card.dueDate.split('T')[0] : ''}
                  onChange={(e) => handleUpdateCard({ dueDate: e.target.value })}
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-indigo-200 text-gray-700"
                />
                <svg className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <rect x="1" y="2" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M1 5h11M4 1v2M9 1v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
              </div>
            </div>

            {/* Assignee */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Assignee</label>
              {card.assigneeName && (
                <div className="flex items-center justify-between mb-2 px-2 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {card.assigneeName.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-xs text-gray-700 truncate">{card.assigneeName}</span>
                  </div>
                  <button onClick={handleUnassign} disabled={assigning} className="text-gray-300 hover:text-red-400 transition text-xs ml-1 shrink-0">✕</button>
                </div>
              )}
              <input
                value={userSearch}
                onChange={(e) => searchUsers(e.target.value)}
                disabled={assigning}
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-50"
                placeholder={card.assigneeName ? 'Reassign...' : 'Search user...'}
              />
              {searchResults.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg mt-1 shadow-sm max-h-28 overflow-y-auto">
                  {searchResults.map((user) => (
                    <button key={user.userId} onClick={() => handleAssign(user.userId)} disabled={assigning}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 disabled:opacity-50 text-gray-700">
                      {user.fullName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Labels */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-gray-700">Labels</label>
                <button onClick={() => { setShowLabelPanel((p) => !p); setShowCreateLabel(false); }}
                  className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">
                  {showLabelPanel ? 'Done' : 'Edit'}
                </button>
              </div>
              {cardLabels.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {cardLabels.map((label) => (
                    <span key={label.labelId} className="px-2 py-0.5 rounded-full text-xs text-white font-medium" style={{ backgroundColor: label.color }}>
                      {label.name}
                    </span>
                  ))}
                </div>
              )}
              {showLabelPanel && (
                <div className="border border-gray-100 rounded-xl p-2 bg-gray-50 space-y-1">
                  {boardLabels.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-2">
                      No labels yet. Create them from the Labels button on the board.
                    </p>
                  ) : (
                    boardLabels.map((label) => {
                      const active = cardLabels.find((l) => l.labelId === label.labelId);
                      return (
                        <button key={label.labelId} onClick={() => handleToggleLabel(label)}
                          className={`w-full text-left px-2 py-1 rounded-lg text-xs flex items-center gap-2 transition ${active ? 'ring-2 ring-offset-1' : 'hover:opacity-80'}`}
                          style={{ backgroundColor: label.color + '22', color: label.color }}>
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: label.color }} />
                          <span className="truncate flex-1">{label.name}</span>
                          {active && <span className="ml-auto text-xs">✓</span>}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Checklist */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  Checklist
                  {totalItems > 0 && (
                    <span className="text-gray-400 font-normal">{completedItems} / {totalItems}</span>
                  )}
                </span>
                <button onClick={() => { setShowAddChecklist((p) => !p); setNewChecklistTitle(''); }}
                  className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">+ Add</button>
              </div>

              {showAddChecklist && (
                <form onSubmit={handleCreateChecklist} className="mb-3 p-2.5 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                  <input autoFocus value={newChecklistTitle} onChange={(e) => setNewChecklistTitle(e.target.value)} placeholder="Checklist title..."
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={creatingChecklist || !newChecklistTitle.trim()}
                      className="flex-1 text-xs bg-indigo-600 text-white py-1.5 rounded-lg disabled:opacity-50 font-medium">
                      {creatingChecklist ? 'Creating...' : 'Create'}
                    </button>
                    <button type="button" onClick={() => setShowAddChecklist(false)} className="text-xs text-gray-400 hover:text-gray-600 px-2">Cancel</button>
                  </div>
                </form>
              )}

              {checklists.map((cl) => {
                const total = cl.items?.length || 0;
                const completed = cl.items?.filter((i) => i.completed || i.isCompleted).length || 0;
                const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
                return (
                  <div key={cl.checklistId} className="mb-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                        <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                          <rect x="0.5" y="0.5" width="10" height="10" rx="2" stroke="#6366f1" strokeWidth="1"/>
                          <path d="M3 5.5l1.5 1.5 3-3" stroke="#6366f1" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        {cl.title}
                        <span className="text-gray-400 font-normal">{completed}/{total}</span>
                      </span>
                      <button onClick={() => handleDeleteChecklist(cl.checklistId)} disabled={deletingChecklist === cl.checklistId}
                        className="text-xs text-gray-300 hover:text-red-400 disabled:opacity-50 transition" title="Delete checklist">
                        {deletingChecklist === cl.checklistId ? '⏳' : '🗑'}
                      </button>
                    </div>
                    {total > 0 && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-xs text-gray-400 w-6 text-right">{progress}%</span>
                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-300 ${progress === 100 ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    )}
                    {(cl.items || []).map((item) => (
                      <div key={item.itemId} className="py-1 group">
                        <div className="flex items-center gap-2">
                          <input type="checkbox" checked={item.completed ?? item.isCompleted ?? false}
                            onChange={() => handleToggleItem(cl.checklistId, item.itemId)}
                            className="w-3.5 h-3.5 accent-indigo-600 shrink-0 rounded" />
                          <span className={`flex-1 text-xs ${item.completed ?? item.isCompleted ? 'line-through text-gray-400' : 'text-gray-700'}`}>{item.text}</span>
                          <button onClick={() => handleDeleteChecklistItem(cl.checklistId, item.itemId)} disabled={deletingItem === item.itemId}
                            className="text-xs text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 disabled:opacity-50 transition shrink-0">
                            {deletingItem === item.itemId ? '⏳' : '✕'}
                          </button>
                        </div>
                        {(item.assigneeId || item.dueDate) && (
                          <div className="flex items-center gap-1.5 mt-0.5 ml-5">
                            {item.assigneeId && <span className="text-xs bg-indigo-50 text-indigo-500 px-1.5 py-0.5 rounded-full">👤 {item.assigneeName || `User #${item.assigneeId}`}</span>}
                            {item.dueDate && <span className={`text-xs px-1.5 py-0.5 rounded-full ${new Date(item.dueDate) < new Date() ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-500'}`}>🗓 {item.dueDate}</span>}
                          </div>
                        )}
                      </div>
                    ))}
                    <form onSubmit={(e) => handleAddChecklistItem(e, cl.checklistId)} className="mt-1.5 space-y-1.5">
                      <input value={newItemText[cl.checklistId] || ''} onChange={(e) => setNewItemText((prev) => ({ ...prev, [cl.checklistId]: e.target.value }))}
                        placeholder="+ Add item..."
                        className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                      <div className="flex items-center gap-1.5">
                        <input type="date" value={newItemDueDate[cl.checklistId] || ''} onChange={(e) => setNewItemDueDate((prev) => ({ ...prev, [cl.checklistId]: e.target.value }))}
                          className="flex-1 px-2 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                        {newItemDueDate[cl.checklistId] && (
                          <button type="button" onClick={() => setNewItemDueDate((prev) => ({ ...prev, [cl.checklistId]: '' }))} className="text-xs text-gray-400 hover:text-gray-600">✕</button>
                        )}
                      </div>
                      <div className="relative">
                        {newItemAssignee[cl.checklistId] ? (
                          <div className="flex items-center gap-2 px-2 py-1 bg-indigo-50 border border-indigo-100 rounded-lg">
                            <div className="w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                              {newItemAssignee[cl.checklistId].fullName?.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs text-gray-700 flex-1 truncate">{newItemAssignee[cl.checklistId].fullName}</span>
                            <button type="button" onClick={() => { setNewItemAssignee((prev) => ({ ...prev, [cl.checklistId]: null })); setNewItemAssigneeSearch((prev) => ({ ...prev, [cl.checklistId]: '' })); }}
                              className="text-xs text-gray-400 hover:text-gray-600">✕</button>
                          </div>
                        ) : (
                          <input value={newItemAssigneeSearch[cl.checklistId] || ''} onChange={(e) => handleItemAssigneeSearch(cl.checklistId, e.target.value)}
                            placeholder="Assignee..."
                            className="w-full px-2.5 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                        )}
                        {(newItemAssigneeResults[cl.checklistId] || []).length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-24 overflow-y-auto">
                            {newItemAssigneeResults[cl.checklistId].map((user) => (
                              <button key={user.userId} type="button"
                                onClick={() => { setNewItemAssignee((prev) => ({ ...prev, [cl.checklistId]: user })); setNewItemAssigneeSearch((prev) => ({ ...prev, [cl.checklistId]: '' })); setNewItemAssigneeResults((prev) => ({ ...prev, [cl.checklistId]: [] })); }}
                                className="w-full text-left px-2.5 py-1.5 text-xs hover:bg-indigo-50 flex items-center gap-2">
                                <div className="w-4 h-4 bg-indigo-400 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">{user.fullName?.charAt(0).toUpperCase()}</div>
                                <span className="text-gray-800 font-medium truncate">{user.fullName}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {newItemText[cl.checklistId]?.trim() && (
                        <button type="submit" disabled={addingItem[cl.checklistId]}
                          className="w-full text-xs bg-indigo-600 text-white py-1.5 rounded-lg font-medium disabled:opacity-50 transition">
                          {addingItem[cl.checklistId] ? 'Adding...' : 'Add Item'}
                        </button>
                      )}
                    </form>
                  </div>
                );
              })}
            </div>

            {/* Archive */}
            <div className="pt-3 border-t border-gray-100 flex gap-2">
              {canArchive ? (
                <button
                  onClick={async () => {
                    if (!window.confirm('Archive this card? It can be restored from Archived Cards.')) return;
                    setArchiving(true);
                    try { await cardApi.archive(card.cardId); dispatch(removeCard(card.cardId)); onUpdate(); onClose(); }
                    catch (err) { alert(err.response?.data?.message || 'Failed to archive card.'); }
                    finally { setArchiving(false); }
                  }}
                  disabled={archiving}
                  className="flex-1 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-100 px-3 py-2 rounded-lg text-left disabled:opacity-50 transition font-medium border border-gray-200"
                >
                  {archiving ? '⏳ Archiving...' : 'Archive Card'}
                </button>
              ) : (
                <div className="flex-1 px-3 py-2 rounded-lg border border-gray-100 bg-gray-50 text-xs text-gray-400 italic">
                  Only board Admins can archive cards.
                </div>
              )}
            </div>
          </div>

          {/* ── Column 2: Attachments + Comments ── */}
          <div className="flex-1 min-w-0 overflow-y-auto p-5 border-r border-gray-100 space-y-5">

            {/* Attachments */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-gray-700">Attachments</span>
                <label className={`cursor-pointer text-xs px-2.5 py-1 rounded-lg font-medium transition border ${uploading ? 'border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed' : 'border-indigo-200 text-indigo-600 bg-indigo-50 hover:bg-indigo-100'}`}>
                  {uploading ? 'Uploading...' : '+ Add'}
                  <input type="file" className="hidden" disabled={uploading} onChange={handleAttachment} accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" />
                </label>
              </div>
              {attachments.length === 0 ? (
                <p className="text-xs text-gray-400 py-2">No attachments yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {attachments.map((att) => (
                    <div key={att.attachmentId} className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-100 hover:border-gray-200 group transition">
                      <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center shrink-0">
                        {att.fileType?.startsWith('image/') ? (
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <rect x="1" y="1" width="14" height="14" rx="2" stroke="#ef4444" strokeWidth="1.2"/>
                            <circle cx="5.5" cy="5.5" r="1.5" stroke="#ef4444" strokeWidth="1"/>
                            <path d="M1 11l4-4 3 3 2-2 5 5" stroke="#ef4444" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        ) : (
                          <svg width="14" height="16" viewBox="0 0 14 16" fill="none">
                            <path d="M2 1h7l3 3v11H2V1z" stroke="#ef4444" strokeWidth="1.2" strokeLinejoin="round"/>
                            <path d="M9 1v3h3" stroke="#ef4444" strokeWidth="1.2" strokeLinejoin="round"/>
                            <path d="M4 7h6M4 9.5h6M4 12h4" stroke="#ef4444" strokeWidth="1" strokeLinecap="round"/>
                          </svg>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <a href={att.fileUrl} download={att.fileName} className="text-xs font-medium text-gray-700 hover:text-indigo-600 truncate" title={`Download ${att.fileName}`}>
                            {att.fileName}
                          </a>
                          <button onClick={() => handlePreview(att.attachmentId)} className="text-gray-300 hover:text-indigo-500 transition shrink-0" title="Preview">
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                              <path d="M1 6s2-4 5-4 5 4 5 4-2 4-5 4-5-4-5-4z" stroke="currentColor" strokeWidth="1.1"/>
                              <circle cx="6" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.1"/>
                            </svg>
                          </button>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">{att.sizeKb} KB · {formatDate(att.uploadedAt)}</p>
                      </div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition shrink-0">
                        <a href={att.fileUrl} download={att.fileName} className="text-gray-300 hover:text-indigo-500 transition" title="Download">
                          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                            <path d="M6.5 1v8M4 7l2.5 2.5L9 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M1 11h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                          </svg>
                        </a>
                        <button onClick={() => handleDeleteAttachment(att.attachmentId)} className="text-gray-300 hover:text-red-400 transition" title="Delete">
                          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                            <path d="M2 3.5h9M5 3.5V2.5h3v1M5.5 5.5v4M7.5 5.5v4M3 3.5l.5 7h6l.5-7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comments */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-semibold text-gray-700">Comments</span>
                {comments.filter((c) => !c.isDeleted).length > 0 && (
                  <span className="bg-gray-100 text-gray-500 text-xs px-1.5 py-0.5 rounded-full font-medium">
                    {comments.filter((c) => !c.isDeleted).length}
                  </span>
                )}
              </div>

              <div className="space-y-4 mb-4">
                {comments.map((comment) => (
                  <div key={comment.commentId} className="flex gap-2.5">
                    <div className="w-7 h-7 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {comment.authorName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-0.5">
                        <span className="text-xs font-semibold text-gray-800">{comment.authorName}</span>
                        <span className="text-xs text-gray-400">{timeAgo(comment.createdAt)}</span>
                      </div>
                      {editingComment === comment.commentId && !comment.isDeleted ? (
                        <div>
                          <input autoFocus value={editText} onChange={(e) => setEditText(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-indigo-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                          <div className="flex gap-2 mt-1.5">
                            <button onClick={() => handleEditComment(comment.commentId)} className="text-xs bg-indigo-600 text-white px-2.5 py-1 rounded-lg font-medium">Save</button>
                            <button onClick={() => { setEditingComment(null); setEditText(''); }} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <p className={`text-xs leading-relaxed ${comment.isDeleted ? 'text-gray-400 italic' : 'text-gray-600'}`}>{comment.content}</p>
                      )}
                      <div className="flex items-center gap-3 mt-1">
                        <button onClick={() => { setReplyingTo({ commentId: comment.commentId, authorName: comment.authorName }); setReplyText(''); }}
                          className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">Reply</button>
                        {Number(comment.authorId) === Number(userId) && !comment.isDeleted && (
                          <>
                            <button onClick={() => { setEditingComment(comment.commentId); setEditText(comment.content); }} className="text-xs text-gray-400 hover:text-gray-600">Edit</button>
                            <button onClick={() => handleDeleteComment(comment.commentId)} className="text-xs text-red-400 hover:text-red-600">Delete</button>
                          </>
                        )}
                        <button onClick={() => handleFetchReplies(comment.commentId)} className="text-xs text-gray-400 hover:text-gray-600">
                          {replies[comment.commentId] ? '▲ Hide replies' : '▼ View replies'}
                        </button>
                      </div>
                      {replyingTo?.commentId === comment.commentId && (
                        <form onSubmit={handleReply} className="flex gap-2 mt-2">
                          <input autoFocus value={replyText} onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Reply to ${replyingTo.authorName}...`}
                            className="flex-1 px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                          <button type="submit" className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg font-medium">Reply</button>
                          <button type="button" onClick={() => { setReplyingTo(null); setReplyText(''); }} className="text-xs text-gray-400 hover:text-gray-600">✕</button>
                        </form>
                      )}
                      {replies[comment.commentId]?.length > 0 && (
                        <div className="mt-2 ml-3 space-y-2.5 border-l-2 border-indigo-100 pl-3">
                          {replies[comment.commentId].map((reply) => (
                            <div key={reply.commentId} className="flex gap-2">
                              <div className="w-5 h-5 bg-indigo-300 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                                {reply.authorName?.charAt(0).toUpperCase() || 'U'}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-baseline gap-2">
                                  <span className="text-xs font-semibold text-gray-800">{reply.authorName}</span>
                                  <span className="text-xs text-gray-400">{timeAgo(reply.createdAt)}</span>
                                </div>
                                {editingComment === reply.commentId ? (
                                  <div>
                                    <input autoFocus value={editText} onChange={(e) => setEditText(e.target.value)}
                                      className="w-full px-2 py-1 border border-indigo-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                                    <div className="flex gap-2 mt-1">
                                      <button onClick={async () => {
                                        if (!editText.trim()) return;
                                        try {
                                          const res = await commentApi.update(reply.commentId, { content: editText });
                                          setReplies((prev) => ({ ...prev, [comment.commentId]: prev[comment.commentId].map((r) => r.commentId === reply.commentId ? { ...r, content: res.data.content } : r) }));
                                          setEditingComment(null); setEditText('');
                                        } catch (err) { alert(err.response?.data?.message || 'Failed to edit reply.'); }
                                      }} className="text-xs bg-indigo-600 text-white px-2 py-1 rounded-lg">Save</button>
                                      <button onClick={() => { setEditingComment(null); setEditText(''); }} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-xs text-gray-600 mt-0.5">{reply.content}</p>
                                )}
                                {Number(reply.authorId) === Number(userId) && editingComment !== reply.commentId && (
                                  <div className="flex items-center gap-2 mt-1">
                                    <button onClick={() => { setEditingComment(reply.commentId); setEditText(reply.content); }} className="text-xs text-gray-400 hover:text-gray-600">Edit</button>
                                    <button onClick={async () => {
                                      if (!window.confirm('Delete this reply?')) return;
                                      try {
                                        await commentApi.delete(reply.commentId);
                                        setReplies((prev) => ({ ...prev, [comment.commentId]: prev[comment.commentId].map((r) => r.commentId === reply.commentId ? { ...r, content: '[deleted]', isDeleted: true } : r) }));
                                      } catch (err) { alert(err.response?.data?.message || 'Failed to delete reply.'); }
                                    }} className="text-xs text-red-400 hover:text-red-600">Delete</button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {replies[comment.commentId]?.length === 0 && (
                        <p className="text-xs text-gray-400 mt-1.5 ml-3">No replies yet.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Comment input */}
              <form onSubmit={handleComment} className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100 transition">
                <input
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 text-xs text-gray-700 focus:outline-none placeholder-gray-400 bg-transparent"
                  placeholder="Write a comment..."
                />
                <button type="submit" className="w-7 h-7 bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center justify-center transition shrink-0">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M1 6h10M6 1l5 5-5 5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </form>
            </div>
          </div>

          {/* ── Column 3: Activity ── */}
          <div className="w-56 shrink-0 overflow-y-auto p-5">
            <span className="text-xs font-semibold text-gray-700 block mb-3">Activity</span>
            {activity.length === 0 ? (
              <p className="text-xs text-gray-400">No activity yet.</p>
            ) : (
              <div className="space-y-4">
                {activity.map((act, i) => (
                  <div key={i} className="flex gap-2.5 items-start">
                    <div className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 text-xs font-semibold shrink-0">
                      {act.actorName?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-700 leading-relaxed">
                        <span className="font-semibold text-gray-800">{act.actorName || 'Unknown'}</span>
                        {' '}{formatActivity(act.action, act.oldValue, act.newValue)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{timeAgo(act.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Attachment Preview Modal ── */}
      {previewAttachment && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">{previewAttachment.fileName}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{previewAttachment.fileType} · {previewAttachment.sizeKb} KB</p>
              </div>
              <div className="flex items-center gap-2">
                <a href={previewAttachment.fileUrl} download={previewAttachment.fileName} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition">⬇ Download</a>
                <button onClick={() => setPreviewAttachment(null)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden bg-gray-50 border border-gray-100 flex items-center justify-center" style={{ minHeight: '300px' }}>
              {previewAttachment.fileType?.startsWith('image/') ? (
                <img src={previewAttachment.fileUrl} alt={previewAttachment.fileName} className="max-w-full max-h-96 object-contain" />
              ) : previewAttachment.fileType === 'application/pdf' ? (
                <iframe src={previewAttachment.fileUrl} title={previewAttachment.fileName} className="w-full" style={{ height: '400px' }} />
              ) : (
                <div className="text-center py-12">
                  <div className="text-5xl mb-3">📄</div>
                  <p className="text-sm text-gray-500 mb-3">Preview not available for this file type.</p>
                  <a href={previewAttachment.fileUrl} download={previewAttachment.fileName} className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition">⬇ Download to view</a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CardDetailModal;