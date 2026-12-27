// Canonical notification -> destination mapping. Backend rows historically
// overloaded reference_id; newer rows may carry explicit entity/comment ids.
export function notificationTarget(n) {
  if (!n) return null;
  const type = String(n.type || '').toLowerCase();
  const data = n.data || n.metadata || {};
  const entityType = String(n.entity_type || n.content_type || data.content_type || '').toLowerCase();
  const entityId = n.entity_id || n.content_id || n.post_id || data.content_id || data.target_id || n.reference_id;
  const commentId = n.comment_id || data.comment_id || null;
  const parentId = n.parent_comment_id || n.parent_id || data.parent_id || null;
  const username = n.from_username || n.actor?.username;
  const enc = encodeURIComponent;
  if (['comment','reply','mention','comment_like'].includes(type) || commentId) {
    if (!entityId) return null;
    const base = entityType === 'video' || entityType === 'long' ? `/videos/${enc(entityId)}`
      : entityType === 'article' ? `/articles/${enc(entityId)}`
      : entityType === 'note' || entityType === 'material' ? `/notes/resource/${enc(entityId)}`
      : entityType === 'short' || entityType === 'quick_bite' ? `/shorts/${enc(entityId)}`
      : `/posts/${enc(entityId)}`;
    const q = new URLSearchParams();
    if (commentId) q.set('comment', commentId);
    if (parentId) q.set('parent', parentId);
    q.set('reply', '1');
    return `${base}?${q.toString()}`;
  }
  if (type === 'video_published' && entityId) return `/videos/${enc(entityId)}`;
  if (['article','article_published'].includes(type)) return entityId ? `/articles/${enc(entityId)}` : '/explore';
  if (['follow','follow_suggestion','new_follower','follow_request','follow_request_accepted'].includes(type) && username) return `/u/${enc(username)}`;
  if (['message','dm','message_request'].includes(type)) return '/network';
  if (['notes','note'].includes(type)) return entityId ? `/notes/resource/${enc(entityId)}` : '/notes';
  if (['like','save','post','post_like'].includes(type) && entityId) return `/posts/${enc(entityId)}`;
  return null; // never blind-route unknown types to a post (false "removed")
}
