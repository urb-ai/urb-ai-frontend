import { getSupabase } from '../lib/supabase';
import { isPreview } from '../lib/apiBase';
import { previewConversations as local } from './previewConversations';

// Get all conversations for current user, ordered by most recent
export async function getConversations() {
  if (isPreview) return local.list();
  try {
    const supabase = getSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('conversations')
      .select('id, title, created_at, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('[Conversation Service] Error fetching conversations:', error.message);
    return [];
  }
}

// Create new conversation with title
export async function createConversation(title) {
  if (isPreview) return local.create(title);
  try {
    const supabase = getSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('conversations')
      .insert([
        {
          user_id: user.id,
          title: title || 'New Chat'
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('[Conversation Service] Error creating conversation:', error.message);
    return null;
  }
}

// Update conversation title
export async function updateConversationTitle(conversationId, newTitle) {
  if (isPreview) return local.rename(conversationId, newTitle);
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('conversations')
      .update({ title: newTitle, updated_at: new Date().toISOString() })
      .eq('id', conversationId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('[Conversation Service] Error updating conversation title:', error.message);
    return null;
  }
}

// Delete conversation (cascades to messages)
export async function deleteConversation(conversationId) {
  if (isPreview) return local.remove(conversationId);
  try {
    const supabase = getSupabase();
    const { error } = await supabase
      .from('conversations')
      .delete()
      .eq('id', conversationId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('[Conversation Service] Error deleting conversation:', error.message);
    return false;
  }
}

// Get all messages for a conversation
export async function getMessages(conversationId) {
  try {
    // metadata (creditele și durata răspunsului) există după migrarea 011; fără ea se citește ca înainte
    const citeste = (coloane) => isPreview ? { data: local.messages(conversationId) } : getSupabase()
      .from('messages')
      .select(coloane)
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    let { data, error } = await citeste('id, role, content, created_at, metadata');
    if (error && error.code === '42703') ({ data, error } = await citeste('id, role, content, created_at'));

    if (error) throw error;

    // Parse document messages from JSON back to objects
    const messages = (data || []).map(raw => {
      const { metadata, ...msg } = raw;
      // Rândul „−X credite · Y s” sub răspunsurile din chat
      if (metadata && (metadata.credits_used != null || metadata.durata_s != null)) {
        msg.credits_used = metadata.credits_used ?? null;
        msg.durata_s = metadata.durata_s ?? null;
      }
      if (msg.content && msg.content.startsWith('{"type":"document"')) {
        try {
          const parsed = JSON.parse(msg.content);
          if (parsed.type === 'document') {
            return {
              ...msg,
              type: 'document',
              content: parsed.message,
              documentType: parsed.documentType,
              downloadUrl: parsed.downloadUrl,
              filename: parsed.filename,
              files: parsed.files || null,
              title: parsed.title || null,
            documentText: parsed.documentText || null,
              credits_used: parsed.credits_used ?? null,
              durata_s: parsed.durata_s ?? null
            };
          }
        } catch (e) {
          // If parse fails, return as-is
          return msg;
        }
      }
      return msg;
    });

    return messages;
  } catch (error) {
    console.error('[Conversation Service] Error fetching messages:', error.message);
    return [];
  }
}

// Save message to conversation
// `info` (opțional): { credits_used, durata_s } pentru răspunsurile AI, salvate în messages.metadata
export async function saveMessage(conversationId, role, content, metadata = null, info = null) {
  try {
    // If metadata exists, save as document type with metadata
    let messageContent = content;
    if (metadata) {
      messageContent = JSON.stringify({
        type: 'document',
        message: content,
        documentType: metadata.documentType,
        downloadUrl: metadata.downloadUrl,
        filename: metadata.filename,
        files: metadata.files || null,
        title: metadata.title || null,
        documentText: metadata.documentText || null,
        credits_used: metadata.credits_used ?? null,
        durata_s: metadata.durata_s ?? null
      });
    }

    const rand = { conversation_id: conversationId, role: role, content: messageContent };
    const cuInfo = info && (info.credits_used != null || info.durata_s != null)
      ? { ...rand, metadata: { credits_used: info.credits_used ?? null, durata_s: info.durata_s ?? null } }
      : rand;
    if (isPreview) return local.add(conversationId, cuInfo);
    const supabase = getSupabase();
    const insereaza = (r) => supabase.from('messages').insert([r]).select().single();

    let { data, error } = await insereaza(cuInfo);
    // Fără migrarea 011 (coloana metadata lipsește) mesajul se salvează oricum, fără metadate
    if (error && cuInfo !== rand && (error.code === '42703' || error.code === 'PGRST204')) {
      ({ data, error } = await insereaza(rand));
    }

    if (error) throw error;

    // Update conversation updated_at timestamp
    await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return data;
  } catch (error) {
    console.error('[Conversation Service] Error saving message:', error.message);
    return null;
  }
}

// Helper: Extract first 40 characters for title from message
export function generateTitleFromMessage(message) {
  return message.substring(0, 40).trim();
}

// Helper: Group conversations by date
export function groupConversationsByDate(conversations) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const groups = {
    today: [],
    yesterday: [],
    thisWeek: [],
    older: []
  };

  conversations.forEach(conv => {
    const convDate = new Date(conv.created_at);
    const convDateOnly = new Date(convDate.getFullYear(), convDate.getMonth(), convDate.getDate());

    if (convDateOnly.getTime() === today.getTime()) {
      groups.today.push(conv);
    } else if (convDateOnly.getTime() === yesterday.getTime()) {
      groups.yesterday.push(conv);
    } else if (convDateOnly.getTime() > weekAgo.getTime()) {
      groups.thisWeek.push(conv);
    } else {
      groups.older.push(conv);
    }
  });

  return groups;
}
